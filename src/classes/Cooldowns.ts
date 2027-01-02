import type { Gralonium } from "./Client.js";
import { Collection } from "discord.js";

export enum Bucket {
  Member = "MEMBER",
  User = "USER",
  Guild = "GUILD",
  Channel = "CHANNEL",
}
export interface CooldownEntry {
  startedAt: number;
  expiresAt: number;
}
/**
 * Storage backend for cooldown entries. Methods may be synchronous or return a Promise,
 * so a Redis/DB backend can be plugged in without changing Cooldowns.
 */
export interface CooldownStore {
  get(key: string): CooldownEntry | undefined | null | Promise<CooldownEntry | undefined | null>;
  set(key: string, entry: CooldownEntry): void | Promise<void>;
  delete(key: string): void | Promise<void>;
  sweep?(now: number): number | void | Promise<number | void>;
  readonly size?: number;
}
export interface CooldownsOptions {
  store?: CooldownStore;
  sweepThreshold?: number;
}
/**
 * Default in-memory store. Entries are lost on restart and are not shared between shards/processes.
 */
export class MemoryCooldownStore implements CooldownStore {
  track: Collection<string, CooldownEntry> = new Collection();

  get size(): number {
    return this.track.size;
  }

  get(key: string): CooldownEntry | undefined {
    return this.track.get(key);
  }

  set(key: string, entry: CooldownEntry): void {
    this.track.set(key, entry);
  }

  delete(key: string): void {
    this.track.delete(key);
  }

  sweep(now: number = Date.now()): number {
    let cleared = 0;
    for (const [key, entry] of this.track.entries()) {
      if (!entry || now >= entry.expiresAt) {
        this.track.delete(key);
        cleared += 1;
      }
    }
    return cleared;
  }
}

class Cooldowns {
  bot: Gralonium;
  store: CooldownStore;
  sweepThreshold: number;
  #nextSweepSize = 0;
  #nextSweepTime = 0;
  #pending = new Map<string, Promise<number>>();
  #memoryTrack: Collection<string, CooldownEntry> | null = null;

  constructor(bot: Gralonium, options: CooldownsOptions = {}) {
    this.bot = bot;
    this.store = options?.store ?? new MemoryCooldownStore();
    this.sweepThreshold = typeof options?.sweepThreshold === "number" ? options.sweepThreshold : 500;
  }

  /**
   * Live in-memory collection when using the default store (kept for backwards compatibility).
   */
  get track(): Collection<string, CooldownEntry> {
    if (this.store instanceof MemoryCooldownStore) return this.store.track;
    if (!this.#memoryTrack) this.#memoryTrack = new Collection();
    return this.#memoryTrack;
  }

  #key(command: any, id: any, bucket: any) {
    return `${command}#${bucket}#${id}`;
  }

  static resolveKey(command: any, group: any = null): string {
    const commandName =
      typeof command === "string"
        ? command
        : command?.data?.name || command?.name || "unknown";
    const groupName =
      typeof group === "string"
        ? group
        : group?.data?.name || group?.name || "";
    return groupName ? `${groupName}:${commandName}` : commandName;
  }

  // Resuelve el identificador origen del cooldown según el bucket configurado.
  static resolveSource(ctx: { guild?: { id: string } | null; channel?: { id: string } | null; author: { id: string } }, bucket?: Bucket): string {
    switch (bucket) {
      case Bucket.Guild:
        return ctx.guild?.id || "-1";
      case Bucket.Member:
        return ctx.guild ? `${ctx.guild.id}_${ctx.author.id}` : ctx.author.id;
      case Bucket.Channel:
        return ctx.channel?.id || "-1";
      case Bucket.User:
      default:
        return ctx.author.id;
    }
  }

  /**
   * Removes expired entries. Returns the number of entries cleared synchronously when the store supports it;
   * async-only stores sweep in the background.
   */
  sweep(now: number = Date.now()): number {
    const result = this.store.sweep?.(now);
    if (typeof result === "number") return result;
    if (result && typeof (result as Promise<unknown>).then === "function") {
      (result as Promise<unknown>).catch(() => undefined);
    }
    return 0;
  }

  async getCooldownSource(command: string, id: string, bucket: Bucket): Promise<number | undefined> {
    const key = this.#key(command, id, bucket);
    const tracked = await this.store.get(key);
    if (!tracked) return undefined;

    if (Date.now() >= tracked.expiresAt) {
      await this.store.delete(key);
      return undefined;
    }

    return tracked.startedAt;
  }

  async setCooldownSource(command: string, id: string, bucket: Bucket, time: number): Promise<void> {
    const now = Date.now();
    const size = this.store.size ?? 0;
    // Back off full scans as the live set grows. A quiet store is swept on
    // the next write after one second; reads always enforce exact expiration.
    if (size >= this.sweepThreshold && (size >= this.#nextSweepSize || now >= this.#nextSweepTime)) {
      const cleared = this.sweep(now);
      const remaining = Math.max(0, size - cleared);
      this.#nextSweepSize = remaining + Math.max(1, Math.ceil(remaining / 2));
      this.#nextSweepTime = now + 1000;
    }

    await this.store.set(this.#key(command, id, bucket), {
      startedAt: now,
      expiresAt: now + time,
    });
  }

  /** Check and reserve one bucket within this instance. Independent keys never wait on each other. */
  async acquire(command: string, id: string, time: number, bucket: Bucket): Promise<number> {
    const key = this.#key(command, id, bucket);
    const reserve = async () => {
      const active = await this.check(command, id, time, bucket);
      if (active) return active.left;
      await this.setCooldownSource(command, id, bucket, time);
      return 0;
    };
    const previous = this.#pending.get(key);
    const current = previous ? previous.then(reserve, reserve) : reserve();
    this.#pending.set(key, current);
    try {
      return await current;
    } finally {
      if (this.#pending.get(key) === current) this.#pending.delete(key);
    }
  }

  async check(command: string, id: string, cooldown: number, bucket: Bucket): Promise<{ command: string; id: string; time: number; bucket: Bucket; left: number; } | null> {
    const key = this.#key(command, id, bucket);
    const tracked = await this.store.get(key);
    if (!tracked) return null;

    const now = Date.now();
    if (now >= tracked.expiresAt) {
      await this.store.delete(key);
      return null;
    }

    return {
      command,
      id,
      time: cooldown,
      bucket,
      left: tracked.expiresAt - now,
    };
  }
}

export { Cooldowns };
