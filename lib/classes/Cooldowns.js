"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Cooldowns = exports.MemoryCooldownStore = exports.Bucket = void 0;
const discord_js_1 = require("discord.js");
var Bucket;
(function (Bucket) {
    Bucket["Member"] = "MEMBER";
    Bucket["User"] = "USER";
    Bucket["Guild"] = "GUILD";
    Bucket["Channel"] = "CHANNEL";
})(Bucket || (exports.Bucket = Bucket = {}));
/**
 * Default in-memory store. Entries are lost on restart and are not shared between shards/processes.
 */
class MemoryCooldownStore {
    track = new discord_js_1.Collection();
    get size() {
        return this.track.size;
    }
    get(key) {
        return this.track.get(key);
    }
    set(key, entry) {
        this.track.set(key, entry);
    }
    delete(key) {
        this.track.delete(key);
    }
    sweep(now = Date.now()) {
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
exports.MemoryCooldownStore = MemoryCooldownStore;
class Cooldowns {
    bot;
    store;
    sweepThreshold;
    #nextSweepSize = 0;
    #nextSweepTime = 0;
    #pending = new Map();
    #memoryTrack = null;
    constructor(bot, options = {}) {
        this.bot = bot;
        this.store = options?.store ?? new MemoryCooldownStore();
        this.sweepThreshold = typeof options?.sweepThreshold === "number" ? options.sweepThreshold : 500;
    }
    /**
     * Live in-memory collection when using the default store (kept for backwards compatibility).
     */
    get track() {
        if (this.store instanceof MemoryCooldownStore)
            return this.store.track;
        if (!this.#memoryTrack)
            this.#memoryTrack = new discord_js_1.Collection();
        return this.#memoryTrack;
    }
    #key(command, id, bucket) {
        return `${command}#${bucket}#${id}`;
    }
    static resolveKey(command, group = null) {
        const commandName = typeof command === "string"
            ? command
            : command?.data?.name || command?.name || "unknown";
        const groupName = typeof group === "string"
            ? group
            : group?.data?.name || group?.name || "";
        return groupName ? `${groupName}:${commandName}` : commandName;
    }
    // Resuelve el identificador origen del cooldown según el bucket configurado.
    static resolveSource(ctx, bucket) {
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
    sweep(now = Date.now()) {
        const result = this.store.sweep?.(now);
        if (typeof result === "number")
            return result;
        if (result && typeof result.then === "function") {
            result.catch(() => undefined);
        }
        return 0;
    }
    async getCooldownSource(command, id, bucket) {
        const key = this.#key(command, id, bucket);
        const tracked = await this.store.get(key);
        if (!tracked)
            return undefined;
        if (Date.now() >= tracked.expiresAt) {
            await this.store.delete(key);
            return undefined;
        }
        return tracked.startedAt;
    }
    async setCooldownSource(command, id, bucket, time) {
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
    async acquire(command, id, time, bucket) {
        const key = this.#key(command, id, bucket);
        const reserve = async () => {
            const active = await this.check(command, id, time, bucket);
            if (active)
                return active.left;
            await this.setCooldownSource(command, id, bucket, time);
            return 0;
        };
        const previous = this.#pending.get(key);
        const current = previous ? previous.then(reserve, reserve) : reserve();
        this.#pending.set(key, current);
        try {
            return await current;
        }
        finally {
            if (this.#pending.get(key) === current)
                this.#pending.delete(key);
        }
    }
    async check(command, id, cooldown, bucket) {
        const key = this.#key(command, id, bucket);
        const tracked = await this.store.get(key);
        if (!tracked)
            return null;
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
exports.Cooldowns = Cooldowns;
//# sourceMappingURL=Cooldowns.js.map