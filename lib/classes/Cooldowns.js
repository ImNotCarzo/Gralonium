"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.Cooldowns = exports.MemoryCooldownStore = exports.Bucket = void 0;
const discord_js_1 = __importStar(require("discord.js"));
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
        const size = typeof this.store.size === "number" ? this.store.size : 0;
        if (size >= this.sweepThreshold) {
            this.sweep(now);
        }
        await this.store.set(this.#key(command, id, bucket), {
            startedAt: now,
            expiresAt: now + time,
        });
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