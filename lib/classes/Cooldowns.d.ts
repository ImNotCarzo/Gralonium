import type { Gralonium } from "./Client.js";
import { Collection } from "discord.js";
export declare enum Bucket {
    Member = "MEMBER",
    User = "USER",
    Guild = "GUILD",
    Channel = "CHANNEL"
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
export declare class MemoryCooldownStore implements CooldownStore {
    track: Collection<string, CooldownEntry>;
    get size(): number;
    get(key: string): CooldownEntry | undefined;
    set(key: string, entry: CooldownEntry): void;
    delete(key: string): void;
    sweep(now?: number): number;
}
declare class Cooldowns {
    #private;
    bot: Gralonium;
    store: CooldownStore;
    sweepThreshold: number;
    constructor(bot: Gralonium, options?: CooldownsOptions);
    /**
     * Live in-memory collection when using the default store (kept for backwards compatibility).
     */
    get track(): Collection<string, CooldownEntry>;
    static resolveKey(command: any, group?: any): string;
    static resolveSource(ctx: {
        guild?: {
            id: string;
        } | null;
        channel?: {
            id: string;
        } | null;
        author: {
            id: string;
        };
    }, bucket?: Bucket): string;
    /**
     * Removes expired entries. Returns the number of entries cleared synchronously when the store supports it;
     * async-only stores sweep in the background.
     */
    sweep(now?: number): number;
    getCooldownSource(command: string, id: string, bucket: Bucket): Promise<number | undefined>;
    setCooldownSource(command: string, id: string, bucket: Bucket, time: number): Promise<void>;
    /** Check and reserve one bucket within this instance. Independent keys never wait on each other. */
    acquire(command: string, id: string, time: number, bucket: Bucket): Promise<number>;
    check(command: string, id: string, cooldown: number, bucket: Bucket): Promise<{
        command: string;
        id: string;
        time: number;
        bucket: Bucket;
        left: number;
    } | null>;
}
export { Cooldowns };
