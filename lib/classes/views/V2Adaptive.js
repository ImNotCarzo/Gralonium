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
exports.V2Adaptive = exports.OverflowMenuInteraction = exports.OVERFLOW_SOURCE_SYMBOL = void 0;
exports.unwrapOverflowFallbackInteraction = unwrapOverflowFallbackInteraction;
exports.ensureOverflowInteractionBridge = ensureOverflowInteractionBridge;
const discord_js_1 = __importStar(require("discord.js"));
const overflow_js_1 = __importStar(require("../builders/components/overflow.js"));
const OVERFLOW_SOURCE_SYMBOL = Symbol.for("gralonium.v2.overflowSource");
exports.OVERFLOW_SOURCE_SYMBOL = OVERFLOW_SOURCE_SYMBOL;
const DEFAULT_ADAPTIVE_TTL_MS = 6 * 60 * 60 * 1000;
const BRIDGED_CLIENTS = new WeakSet();
const CLIENT_SEEN_INTERACTIONS = new WeakMap();
const adaptiveState = {
    ttlMs: DEFAULT_ADAPTIVE_TTL_MS,
    overflowAvailable: true,
    disabledUntil: 0,
    forceMode: null,
    fallbackCount: 0,
};
function rememberInteractionId(client, id) {
    if (!client || !id)
        return;
    let seen = CLIENT_SEEN_INTERACTIONS.get(client);
    if (!seen) {
        seen = new Set();
        CLIENT_SEEN_INTERACTIONS.set(client, seen);
    }
    seen.add(String(id));
    if (seen.size > 64) {
        const oldest = seen.values().next().value;
        if (oldest !== undefined)
            seen.delete(oldest);
    }
}
function hasSeenInteractionId(client, id) {
    if (!client || !id)
        return false;
    return Boolean(CLIENT_SEEN_INTERACTIONS.get(client)?.has(String(id)));
}
/**
 * Unwraps a synthetic `__ovf_sel:` fallback StringSelect interaction so its `customId`
 * directly resolves to the chosen MenuActionItem's `custom_id` while preserving methods
 * and `replied` / `deferred` state on the underlying Discord interaction.
 */
function unwrapOverflowFallbackInteraction(interaction) {
    if (!interaction || typeof interaction !== "object")
        return interaction;
    const rawInteraction = interaction;
    const rawCustomId = rawInteraction.customId;
    if (typeof rawCustomId === "string" &&
        rawCustomId.startsWith(overflow_js_1.OVERFLOW_FALLBACK_SELECT_PREFIX) &&
        Array.isArray(rawInteraction.values) &&
        rawInteraction.values.length > 0) {
        return new Proxy(interaction, {
            get(target, prop) {
                if (prop === "customId")
                    return target.values[0];
                if (prop === "overflowMenuCustomId")
                    return target.customId;
                if (prop === "rawInteraction")
                    return target;
                if (prop === "isOverflowMenu")
                    return () => true;
                if (prop === "isMenuActionItem")
                    return () => true;
                const value = Reflect.get(target, prop, target);
                return typeof value === "function" ? value.bind(target) : value;
            },
            set(target, prop, value) {
                return Reflect.set(target, prop, value, target);
            },
        });
    }
    return interaction;
}
function resolveOverflowCustomIdAndValues(dataPayload) {
    const values = Array.isArray(dataPayload?.values) ? dataPayload.values.map(String) : [];
    const rawCustomId = dataPayload?.custom_id !== undefined ? String(dataPayload.custom_id) : "";
    if (values.length > 0) {
        return { customId: values[0], parentCustomId: rawCustomId || null, values };
    }
    return {
        customId: rawCustomId,
        parentCustomId: null,
        values: rawCustomId ? [rawCustomId] : [],
    };
}
/**
 * Synthesized interaction wrapper for Discord OverflowMenu (`component_type: 25 | 26`)
 * gateway packets before `discord.js` natively maps the component enum.
 */
class OverflowMenuInteraction {
    constructor(client, rawPacketData) {
        const dataPayload = rawPacketData?.data || {};
        const { customId, parentCustomId, values } = resolveOverflowCustomIdAndValues(dataPayload);
        this.client = client;
        this.id = rawPacketData.id;
        this.applicationId = rawPacketData.application_id ?? client?.user?.id ?? null;
        this.type = rawPacketData.type ?? 3;
        this.token = rawPacketData.token ?? null;
        this.version = rawPacketData.version ?? 1;
        this.componentType = dataPayload.component_type ?? overflow_js_1.OVERFLOW_MENU_TYPE;
        this.customId = customId;
        this.overflowMenuCustomId = parentCustomId;
        this.values = values;
        this.channelId = rawPacketData.channel_id ?? rawPacketData.channel?.id ?? null;
        this.guildId = rawPacketData.guild_id ?? null;
        this.guild = (this.guildId && client?.guilds?.cache?.get?.(this.guildId)) || null;
        this.channel = (this.channelId && client?.channels?.cache?.get?.(this.channelId)) || rawPacketData.channel || null;
        this.user = rawPacketData.user ?? rawPacketData.member?.user ?? null;
        this.member = rawPacketData.member ?? null;
        this.message = rawPacketData.message ?? null;
        this.locale = rawPacketData.locale ?? null;
        this.guildLocale = rawPacketData.guild_locale ?? null;
        this.deferred = false;
        this.replied = false;
        this.ephemeral = null;
        this.rawData = rawPacketData;
    }
    isOverflowMenu() {
        return true;
    }
    isMenuActionItem() {
        return true;
    }
    isMessageComponent() {
        return true;
    }
    isChatInputCommand() {
        return false;
    }
    isAutocomplete() {
        return false;
    }
    isButton() {
        return false;
    }
    isModalSubmit() {
        return false;
    }
    isMessageContextMenuCommand() {
        return false;
    }
    isUserContextMenuCommand() {
        return false;
    }
    isChannelSelectMenu() {
        return false;
    }
    isMentionableSelectMenu() {
        return false;
    }
    isRoleSelectMenu() {
        return false;
    }
    isStringSelectMenu() {
        return false;
    }
    isUserSelectMenu() {
        return false;
    }
    async #sendCallback(type, bodyData = {}) {
        if (!this.client?.rest || !this.id || !this.token) {
            throw new Error("[OverflowMenuInteraction] Client REST instance and interaction token are required.");
        }
        const route = discord_js_1.Routes.interactionCallback(this.id, this.token);
        return this.client.rest.post(route, { body: { type, data: bodyData } });
    }
    async reply(payload) {
        const body = typeof payload === "string" ? { content: payload } : { ...(payload || {}) };
        this.replied = true;
        this.ephemeral = Boolean(body.flags && (body.flags & discord_js_1.MessageFlags.Ephemeral));
        return this.#sendCallback(4, body);
    }
    async deferReply(options = {}) {
        this.deferred = true;
        this.ephemeral = Boolean(options.flags && (options.flags & discord_js_1.MessageFlags.Ephemeral));
        return this.#sendCallback(5, options.flags ? { flags: options.flags } : {});
    }
    async deferUpdate() {
        this.deferred = true;
        return this.#sendCallback(6);
    }
    async update(payload) {
        const body = typeof payload === "string" ? { content: payload } : { ...(payload || {}) };
        this.replied = true;
        return this.#sendCallback(7, body);
    }
    async editReply(payload) {
        if (!this.client?.rest || !this.applicationId || !this.token) {
            throw new Error("[OverflowMenuInteraction] Missing REST credentials for editReply.");
        }
        const body = typeof payload === "string" ? { content: payload } : { ...(payload || {}) };
        return this.client.rest.patch(discord_js_1.Routes.webhookMessage(this.applicationId, this.token), { body });
    }
    async followUp(payload) {
        if (!this.client?.rest || !this.applicationId || !this.token) {
            throw new Error("[OverflowMenuInteraction] Missing REST credentials for followUp.");
        }
        const body = typeof payload === "string" ? { content: payload } : { ...(payload || {}) };
        return this.client.rest.post(discord_js_1.Routes.webhook(this.applicationId, this.token), { body });
    }
}
exports.OverflowMenuInteraction = OverflowMenuInteraction;
let DiscordNativeMessageComponentCtor = null;
function getDiscordNativeOverflowCtor() {
    if (DiscordNativeMessageComponentCtor)
        return DiscordNativeMessageComponentCtor;
    if (typeof discord_js_1.MessageComponentInteraction !== "function")
        return null;
    class DiscordOverflowMenuInteraction extends discord_js_1.MessageComponentInteraction {
        constructor(client, rawData) {
            const { customId, parentCustomId, values } = resolveOverflowCustomIdAndValues(rawData.data || {});
            const normalized = {
                ...rawData,
                entitlements: Array.isArray(rawData.entitlements) ? rawData.entitlements : [],
                authorizing_integration_owners: rawData.authorizing_integration_owners || {},
                message: rawData.message || {
                    id: rawData.message?.id || "0",
                    channel_id: rawData.channel_id || rawData.channel?.id || "0",
                    components: [],
                },
                data: {
                    ...(rawData.data || {}),
                    custom_id: customId,
                },
            };
            super(client, normalized);
            // @ts-ignore - extended fields not declared by discord.js 14.29 MessageComponentInteraction
            this.values = values;
            // @ts-ignore - extended fields not declared by discord.js 14.29 MessageComponentInteraction
            this.overflowMenuCustomId = parentCustomId;
            this.componentType = rawData.data?.component_type ?? overflow_js_1.OVERFLOW_MENU_TYPE;
        }
        isOverflowMenu() {
            return true;
        }
        // @ts-ignore - base class declares a differently-shaped guard in discord.js 14.29
        isMenuActionItem() {
            return true;
        }
    }
    DiscordNativeMessageComponentCtor = DiscordOverflowMenuInteraction;
    return DiscordNativeMessageComponentCtor;
}
function buildSynthesizedOverflowInteraction(client, rawData) {
    const canUseDjsClass = Boolean(discord_js_1.MessageComponentInteraction &&
        typeof client?.users?._add === "function" &&
        typeof client?.application?.entitlements?._add === "function");
    if (canUseDjsClass) {
        try {
            const Ctor = getDiscordNativeOverflowCtor();
            if (Ctor)
                return new Ctor(client, rawData);
        }
        catch {
            // Fall back to lightweight OverflowMenuInteraction if partial gateway payload lacks internal DJS fields.
        }
    }
    return new OverflowMenuInteraction(client, rawData);
}
/**
 * Installs an idempotent gateway `raw` listener on `client` so `INTERACTION_CREATE` packets
 * with `component_type` 25 (OverflowMenu) or 26 (MenuActionItem) emit `interactionCreate`
 * on bots running `discord.js` versions without native enum support.
 */
function ensureOverflowInteractionBridge(client) {
    if (!client || typeof client.on !== "function" || typeof client.emit !== "function") {
        return false;
    }
    if (BRIDGED_CLIENTS.has(client)) {
        return false;
    }
    BRIDGED_CLIENTS.add(client);
    client.on("interactionCreate", (interaction) => {
        if (interaction?.id) {
            rememberInteractionId(client, interaction.id);
        }
    });
    client.on("raw", (packet) => {
        if (!packet || packet.t !== "INTERACTION_CREATE")
            return;
        const rawData = packet.d;
        if (!rawData || rawData.type !== 3)
            return;
        const compType = rawData.data?.component_type;
        if (compType !== overflow_js_1.OVERFLOW_MENU_TYPE && compType !== overflow_js_1.MENU_ACTION_ITEM_TYPE) {
            return;
        }
        const packetId = rawData.id;
        queueMicrotask(() => {
            if (packetId && hasSeenInteractionId(client, packetId)) {
                return;
            }
            if (packetId) {
                rememberInteractionId(client, packetId);
            }
            const interaction = buildSynthesizedOverflowInteraction(client, rawData);
            client.emit("interactionCreate", interaction);
        });
    });
    return true;
}
/**
 * Adaptive compatibility controller for Discord's OverflowMenu (`type: 25`) rollout.
 * Automatically detects REST `50035` component rejections, caches fallback state for 6h,
 * and retries failed sends immediately using clean `StringSelectMenu` + link-button fallbacks.
 */
class V2Adaptive {
    static configure(options = {}) {
        if (typeof options.ttlMs === "number" && Number.isFinite(options.ttlMs) && options.ttlMs > 0) {
            adaptiveState.ttlMs = options.ttlMs;
        }
        if (options.forceMode === "native" || options.forceMode === "fallback" || options.forceMode === null) {
            adaptiveState.forceMode = options.forceMode;
        }
        return V2Adaptive.getStatus();
    }
    static isOverflowAvailable(now = Date.now()) {
        if (adaptiveState.forceMode === "native")
            return true;
        if (adaptiveState.forceMode === "fallback")
            return false;
        if (!adaptiveState.overflowAvailable && adaptiveState.disabledUntil > 0 && now >= adaptiveState.disabledUntil) {
            adaptiveState.overflowAvailable = true;
            adaptiveState.disabledUntil = 0;
        }
        return adaptiveState.overflowAvailable;
    }
    static markOverflowUnavailable(customTtlMs, now = Date.now()) {
        const ttl = typeof customTtlMs === "number" && Number.isFinite(customTtlMs) && customTtlMs > 0
            ? customTtlMs
            : adaptiveState.ttlMs;
        adaptiveState.overflowAvailable = false;
        adaptiveState.disabledUntil = now + ttl;
        adaptiveState.fallbackCount += 1;
        return V2Adaptive.getStatus(now);
    }
    static markOverflowAvailable() {
        adaptiveState.overflowAvailable = true;
        adaptiveState.disabledUntil = 0;
        return V2Adaptive.getStatus();
    }
    static reset() {
        adaptiveState.ttlMs = DEFAULT_ADAPTIVE_TTL_MS;
        adaptiveState.overflowAvailable = true;
        adaptiveState.disabledUntil = 0;
        adaptiveState.forceMode = null;
        adaptiveState.fallbackCount = 0;
    }
    static getStatus(now = Date.now()) {
        const available = V2Adaptive.isOverflowAvailable(now);
        return {
            overflowAvailable: available,
            disabledUntil: adaptiveState.disabledUntil,
            ttlMs: adaptiveState.ttlMs,
            forceMode: adaptiveState.forceMode,
            fallbackCount: adaptiveState.fallbackCount,
        };
    }
    static isOverflowRejectionError(error) {
        if (!error)
            return false;
        const err = error;
        const code = err.code ?? err.rawError?.code ?? err.data?.code;
        if (code === 50035) {
            const nestedErrors = err.rawError?.errors ?? err.errors;
            if (nestedErrors && typeof nestedErrors === "object" && Object.keys(nestedErrors).length > 0) {
                if ("components" in nestedErrors)
                    return true;
                return /components|accessory|overflow|\b25\b|\b26\b|type/i.test(JSON.stringify(nestedErrors));
            }
            return true;
        }
        return /\b50035\b/i.test(String(err.message || ""));
    }
    static extractOverflowSource(payloadOrBuilder) {
        if (!payloadOrBuilder || typeof payloadOrBuilder !== "object")
            return null;
        const candidate = payloadOrBuilder;
        if (candidate[OVERFLOW_SOURCE_SYMBOL]) {
            return candidate[OVERFLOW_SOURCE_SYMBOL];
        }
        if (typeof candidate.toPayload === "function" && candidate.hasOverflowMenu) {
            return {
                builder: candidate,
                options: {},
                usedNativeOverflow: V2Adaptive.isOverflowAvailable(),
                canFallback: true,
            };
        }
        return null;
    }
    static attachOverflowSource(payload, sourceMeta) {
        if (!payload || typeof payload !== "object")
            return payload;
        Object.defineProperty(payload, OVERFLOW_SOURCE_SYMBOL, {
            value: sourceMeta,
            configurable: true,
            enumerable: false,
            writable: true,
        });
        return payload;
    }
    static async executeWithFallback(payloadOrBuilder, executorFn, payloadOptions = {}) {
        const candidate = payloadOrBuilder;
        const isBuilder = Boolean(candidate && typeof candidate.toPayload === "function");
        const initialPayload = isBuilder ? candidate.toPayload(payloadOptions) : payloadOrBuilder;
        try {
            return await executorFn(initialPayload);
        }
        catch (error) {
            const source = V2Adaptive.extractOverflowSource(initialPayload) || V2Adaptive.extractOverflowSource(payloadOrBuilder);
            if (!source || !source.usedNativeOverflow || !source.canFallback || !V2Adaptive.isOverflowRejectionError(error)) {
                throw error;
            }
            V2Adaptive.markOverflowUnavailable();
            const rebuilt = source.builder.toPayload({
                ...(source.options || {}),
                ...payloadOptions,
                forceOverflowFallback: true,
            });
            if (initialPayload && typeof initialPayload === "object") {
                for (const extraKey of ["withResponse", "reply", "fetchReply"]) {
                    if (extraKey in initialPayload && rebuilt[extraKey] === undefined) {
                        rebuilt[extraKey] = initialPayload[extraKey];
                    }
                }
            }
            return executorFn(rebuilt);
        }
    }
    static async send(target, builderOrPayload, options = {}) {
        if (typeof target === "function") {
            return V2Adaptive.executeWithFallback(builderOrPayload, target, options);
        }
        const t = target;
        if (t && typeof t.reply === "function" && ("deferred" in t || "replied" in t)) {
            return V2Adaptive.executeWithFallback(builderOrPayload, (payload) => {
                if (t.deferred || t.replied) {
                    if (options.followUp && typeof t.followUp === "function") {
                        return t.followUp(payload);
                    }
                    if (typeof t.editReply === "function") {
                        return t.editReply(payload);
                    }
                }
                return t.reply(payload);
            }, options);
        }
        if (t && typeof t.send === "function") {
            return V2Adaptive.executeWithFallback(builderOrPayload, (payload) => t.send(payload, options), options);
        }
        throw new TypeError("[V2Adaptive] send() requires a Context, TextBasedChannel, Interaction, or sender function.");
    }
}
exports.V2Adaptive = V2Adaptive;
//# sourceMappingURL=V2Adaptive.js.map