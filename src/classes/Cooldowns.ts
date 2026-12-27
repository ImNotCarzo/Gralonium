import { Gralonium } from "./Client.js";
import { Collection } from "discord.js";
import * as discord_js_1 from "discord.js";
export enum Bucket {
  Member = "MEMBER",
  User = "USER",
  Guild = "GUILD",
  Channel = "CHANNEL",
}
class Cooldowns {
  bot: Gralonium;
  track: Collection<string, { startedAt: number; expiresAt: number; }> = new discord_js_1.Collection();

  constructor(bot: Gralonium) {
    this.bot = bot;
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

  async getCooldownSource(command: string, id: string, bucket: Bucket): Promise<number | undefined> {
    const key = this.#key(command, id, bucket);
    const tracked = this.track.get(key);
    if (!tracked) return undefined;

    if (Date.now() >= tracked.expiresAt) {
      this.track.delete(key);
      return undefined;
    }

    return tracked.startedAt;
  }

  async setCooldownSource(command: string, id: string, bucket: Bucket, time: number): Promise<void> {
    const now = Date.now();
    if (this.track.size >= 500) {
      this.sweep(now);
    }

    this.track.set(this.#key(command, id, bucket), {
      startedAt: now,
      expiresAt: now + time,
    });
  }

  async check(command: string, id: string, cooldown: number, bucket: Bucket): Promise<{ command: string; id: string; time: number; bucket: Bucket; left: number; } | null> {
    const key = this.#key(command, id, bucket);
    const tracked = this.track.get(key);
    if (!tracked) return null;

    const now = Date.now();
    if (now >= tracked.expiresAt) {
      this.track.delete(key);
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
