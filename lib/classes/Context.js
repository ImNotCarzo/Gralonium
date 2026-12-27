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
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.Context = void 0;
const DJS = __importStar(require("discord.js"));
const ComponentsV2Builder_js_1 = __importStar(require("./builders/ComponentsV2Builder.js"));
const helpers_js_1 = __importStar(require("./builders/components/helpers.js"));
const V2Adaptive_js_1 = __importStar(require("./views/V2Adaptive.js"));
class Context {
    bot;
    args;
    data;
    prefix = "";
    isEditedMessage = false;
    command;
    parent = null;
    params;
    #prefixThinkingMessage = null;
    #prefixThinkingIsV2 = false;
    #deferredEphemeral = false;
    #d() {
        return this.data;
    }
    constructor(bot, data) {
        this.bot = bot;
        this.data = data;
        this.command = null;
        this.params = [];
        this.args = this.data instanceof DJS.Message ? [] : null;
    }
    get message() {
        return this.data instanceof DJS.Message ? this.data : null;
    }
    get interaction() {
        return this.data instanceof DJS.Message ? null : this.data;
    }
    get author() {
        return this.data instanceof DJS.Message ? this.data.author : this.data.user;
    }
    get user() {
        return this.author;
    }
    get isPrefix() {
        return this.data instanceof DJS.Message;
    }
    get isInteraction() {
        return !(this.data instanceof DJS.Message);
    }
    get isSlash() {
        return (!(this.data instanceof DJS.Message) &&
            (typeof this.data.isChatInputCommand !== "function" || this.data.isChatInputCommand()));
    }
    get channel() {
        return this.data.channel || null;
    }
    get member() {
        return this.data.member || null;
    }
    get guild() {
        return this.data.guild || null;
    }
    get locale() {
        return this.#d()?.locale ?? null;
    }
    get guildLocale() {
        return this.#d()?.guildLocale ?? this.guild?.preferredLocale ?? null;
    }
    static #isRateLimitError(error) {
        if (!error)
            return false;
        if (error?.code === 429)
            return true;
        if (error?.status === 429)
            return true;
        return false;
    }
    static #extractRetryAfter(error) {
        const retryAfterHeader = Number(error?.rawError?.retry_after ?? error?.retry_after ?? error?.data?.retry_after);
        if (Number.isFinite(retryAfterHeader) && retryAfterHeader > 0) {
            return Math.ceil(retryAfterHeader * 1000);
        }
        const resetAfter = Number(error?.requestBody?.json?.retry_after);
        if (Number.isFinite(resetAfter) && resetAfter > 0) {
            return Math.ceil(resetAfter * 1000);
        }
        return 0;
    }
    async #sendWithOptionalRetry(callable) {
        try {
            return await callable();
        }
        catch (error) {
            if (!this.bot.ops?.retryOnRateLimit || !_a.#isRateLimitError(error)) {
                throw error;
            }
            const retryMs = _a.#extractRetryAfter(error);
            // Bound retries to short windows to avoid hanging command execution paths.
            if (!retryMs || retryMs > 10_000) {
                throw error;
            }
            await new Promise((resolve) => setTimeout(resolve, retryMs));
            return callable();
        }
    }
    static #detectV2Payload(payload) {
        if (!payload || typeof payload !== "object")
            return false;
        const v2Flag = DJS.MessageFlags?.IsComponentsV2;
        if (v2Flag !== undefined) {
            if (typeof payload.flags === "number" && (payload.flags & v2Flag) === v2Flag)
                return true;
            if (typeof payload.flags?.has === "function" && payload.flags.has(v2Flag))
                return true;
        }
        if (Array.isArray(payload.components)) {
            return payload.components.some((c) => helpers_js_1.isV2ComponentType((c?.data ?? c)?.type));
        }
        return false;
    }
    static #assertV2Compatibility(payload) {
        const hasContent = payload.content !== undefined && payload.content !== null && payload.content !== "";
        const hasEmbeds = Array.isArray(payload.embeds) && payload.embeds.length > 0;
        const hasStickers = Array.isArray(payload.stickers) && payload.stickers.length > 0;
        const hasPoll = payload.poll !== undefined && payload.poll !== null;
        if (hasContent || hasEmbeds || hasStickers || hasPoll) {
            throw new Error("[Context] Payloads using MessageFlags.IsComponentsV2 cannot include content, embeds, stickers, or poll.");
        }
    }
    static #hasEphemeralFlag(payload) {
        const eph = DJS.MessageFlags?.Ephemeral;
        if (payload?.ephemeral)
            return true;
        if (eph === undefined)
            return false;
        if (typeof payload?.flags === "number" && (payload.flags & eph) === eph)
            return true;
        if (typeof payload?.flags?.has === "function" && payload.flags.has(eph))
            return true;
        return false;
    }
    static #stripEphemeralForMessage(payload) {
        if (!payload || typeof payload !== "object" || payload instanceof DJS.MessagePayload)
            return;
        if ("ephemeral" in payload) {
            delete payload.ephemeral;
        }
        const eph = DJS.MessageFlags?.Ephemeral;
        if (eph === undefined || payload.flags === undefined || payload.flags === null)
            return;
        if (typeof payload.flags === "number") {
            payload.flags = payload.flags & ~eph;
            if (payload.flags === 0)
                delete payload.flags;
        }
        else if (Array.isArray(payload.flags)) {
            payload.flags = payload.flags.filter((f) => f !== eph && f !== "Ephemeral");
            if (payload.flags.length === 0)
                delete payload.flags;
        }
        else if (typeof payload.flags?.remove === "function") {
            payload.flags = payload.flags.remove(eph);
        }
    }
    #normalizePayload(payload, options = {}) {
        if (payload instanceof DJS.MessagePayload) {
            return { normalized: payload, isV2: _a.#detectV2Payload(payload.options), wantsEphemeral: Boolean(options.ephemeral) };
        }
        let normalized;
        if (ComponentsV2Builder_js_1.ComponentsV2Builder.isBuilder(payload)) {
            normalized = payload.toPayload({
                ephemeral: options.ephemeral,
                suppressNotifications: options.suppressNotifications,
                safeMentions: options.safeMentions,
                allowedMentions: options.allowedMentions,
                files: options.files,
            });
        }
        else if (typeof payload === "string") {
            normalized = { content: payload };
        }
        else if (payload && typeof payload === "object") {
            normalized = { ...payload };
        }
        else {
            normalized = { content: String(payload ?? "") };
        }
        if (options.allowedMentions !== undefined && normalized.allowedMentions === undefined) {
            normalized.allowedMentions = options.allowedMentions;
        }
        if (options.files !== undefined && normalized.files === undefined) {
            normalized.files = options.files;
        }
        if (options.ephemeral === true && DJS.MessageFlags?.Ephemeral !== undefined) {
            if (typeof normalized.flags === "number") {
                normalized.flags |= DJS.MessageFlags.Ephemeral;
            }
            else if (normalized.flags === undefined) {
                normalized.flags = DJS.MessageFlags.Ephemeral;
            }
        }
        const isV2 = _a.#detectV2Payload(normalized);
        if (isV2) {
            if (typeof normalized.flags === "number") {
                normalized.flags |= DJS.MessageFlags.IsComponentsV2;
            }
            else if (normalized.flags === undefined) {
                normalized.flags = DJS.MessageFlags.IsComponentsV2;
            }
            _a.#assertV2Compatibility(normalized);
        }
        const wantsEphemeral = Boolean(options.ephemeral || _a.#hasEphemeralFlag(normalized));
        return { normalized, isV2, wantsEphemeral };
    }
    /**
     * Defers the interaction reply (respecting `ephemeral`) or optionally sends a
     * thinking placeholder in prefix command mode.
     */
    async defer(options = {}) {
        if (this.data instanceof DJS.Message) {
            if (options.thinking) {
                const placeholder = new ComponentsV2Builder_js_1.ComponentsV2Builder({
                    color: options.color ?? null,
                }).addText(options.thinkingText || "⏳ Procesando...");
                const sent = await this.send(placeholder, {
                    reply: options.reply,
                    allowedMentions: options.allowedMentions,
                });
                this.#prefixThinkingMessage = sent || null;
                this.#prefixThinkingIsV2 = true;
                return this.#prefixThinkingMessage;
            }
            if (options.typing !== false) {
                await this.#d().channel?.sendTyping?.().catch(() => null);
            }
            return null;
        }
        if (this.data.isAutocomplete?.()) {
            throw new Error("Autocomplete interactions cannot be deferred.");
        }
        if (this.data.deferred || this.data.replied) {
            return null;
        }
        let flags = typeof options.flags === "number" ? options.flags : 0;
        if (options.ephemeral && DJS.MessageFlags?.Ephemeral !== undefined) {
            flags |= DJS.MessageFlags.Ephemeral;
        }
        this.#deferredEphemeral = Boolean(options.ephemeral || (DJS.MessageFlags?.Ephemeral !== undefined && (flags & DJS.MessageFlags.Ephemeral) !== 0));
        const deferOptions = flags ? { flags } : {};
        return this.#sendWithOptionalRetry(() => this.#d().deferReply(deferOptions));
    }
    async #dispatchAdaptiveSend(payload, options, normalized, executorFn) {
        try {
            return await this.#sendWithOptionalRetry(() => executorFn(normalized));
        }
        catch (error) {
            const source = V2Adaptive_js_1.V2Adaptive.extractOverflowSource(normalized) ||
                V2Adaptive_js_1.V2Adaptive.extractOverflowSource(payload);
            if (!source ||
                !source.usedNativeOverflow ||
                !source.canFallback ||
                !V2Adaptive_js_1.V2Adaptive.isOverflowRejectionError(error)) {
                throw error;
            }
            V2Adaptive_js_1.V2Adaptive.markOverflowUnavailable();
            const rebuilt = source.builder.toPayload({
                ...(source.options || {}),
                ...options,
                forceOverflowFallback: true,
            });
            if (this.data instanceof DJS.Message) {
                _a.#stripEphemeralForMessage(rebuilt);
            }
            return this.#sendWithOptionalRetry(() => executorFn(rebuilt));
        }
    }
    /**
     * Sends a reply in both prefix (`Message`) and slash/interaction modes.
     * Accepts strings, message option objects, or `ComponentsV2Builder` instances.
     */
    async send(payload, options = {}) {
        const { normalized, isV2, wantsEphemeral } = this.#normalizePayload(payload, options);
        if (this.data instanceof DJS.Message) {
            _a.#stripEphemeralForMessage(normalized);
            if (this.#prefixThinkingMessage) {
                const thinkingMsg = this.#prefixThinkingMessage;
                const thinkingWasV2 = this.#prefixThinkingIsV2;
                this.#prefixThinkingMessage = null;
                this.#prefixThinkingIsV2 = false;
                const hasPoll = Boolean(normalized && typeof normalized === "object" && normalized.poll !== undefined);
                const thinking = thinkingMsg;
                if (thinkingWasV2 === isV2 && !hasPoll && typeof thinking.edit === "function") {
                    const prepareEdit = (p) => {
                        const editData = p instanceof DJS.MessagePayload ? p : { ...p };
                        if (editData && typeof editData === "object" && "reply" in editData) {
                            delete editData.reply;
                        }
                        return editData;
                    };
                    try {
                        return await this.#dispatchAdaptiveSend(payload, options, normalized, (p) => thinking.edit(prepareEdit(p)));
                    }
                    catch {
                        // Fall through to sending a fresh message if placeholder can no longer be edited.
                    }
                }
                else if (typeof thinking.delete === "function") {
                    await thinking.delete().catch(() => null);
                }
            }
            const shouldReply = Boolean(options.reply ?? normalized?.reply ?? this.bot?.ops?.replyOnPrefix);
            if (shouldReply && !(normalized instanceof DJS.MessagePayload)) {
                const prepareReply = (p) => {
                    const out = { ...p };
                    if (!out.reply && this.data.id) {
                        out.reply = { messageReference: this.data.id, failIfNotExists: false };
                    }
                    if (out.allowedMentions === undefined) {
                        out.allowedMentions = { parse: [], repliedUser: false };
                    }
                    return out;
                };
                if (typeof this.data.reply === "function" && !options.forceChannelSend) {
                    return this.#dispatchAdaptiveSend(payload, options, normalized, (p) => {
                        const replyObj = prepareReply(p);
                        delete replyObj.reply;
                        return this.data.reply(replyObj);
                    });
                }
                return this.#dispatchAdaptiveSend(payload, options, normalized, (p) => this.#d().channel.send(prepareReply(p)));
            }
            return this.#dispatchAdaptiveSend(payload, options, normalized, (p) => this.#d().channel.send(p));
        }
        if (this.data.isAutocomplete?.()) {
            throw new Error("Autocomplete interactions cannot send message replies. Use interaction.respond() instead.");
        }
        if (this.data.deferred || this.data.replied) {
            const wasPublicDefer = !this.#deferredEphemeral && !this.data.ephemeral;
            if (wantsEphemeral && wasPublicDefer) {
                if (this.data.deferred && !this.data.replied && typeof this.data.deleteReply === "function") {
                    await this.data.deleteReply().catch(() => null);
                }
                return this.#dispatchAdaptiveSend(payload, options, normalized, (p) => this.#d().followUp(p));
            }
            if (options.followUp) {
                return this.#dispatchAdaptiveSend(payload, options, normalized, (p) => this.#d().followUp(p));
            }
            return this.#dispatchAdaptiveSend(payload, options, normalized, (p) => this.#d().editReply(p));
        }
        return this.#dispatchAdaptiveSend(payload, options, normalized, (p) => this.data.reply(p));
    }
    /**
     * Sends a message quoting the invoking message when in prefix mode.
     */
    async reply(payload, options = {}) {
        return this.send(payload, { ...options, reply: true });
    }
    /**
     * Sends an ephemeral message on interactions, automatically stripping the
     * Ephemeral flag when executed from a prefix message command.
     */
    async ephemeral(payload, options = {}) {
        return this.send(payload, { ...options, ephemeral: true });
    }
    async react(...emojis) {
        if (!(this.data instanceof DJS.Message))
            return undefined;
        let lastReaction;
        for (const emoji of emojis) {
            lastReaction = await this.data.react(emoji);
        }
        return lastReaction;
    }
    get(param) {
        const lowered = param.toLowerCase();
        if (this.params?.length) {
            const match = this.params.find((entry) => entry?.name?.toLowerCase() === lowered);
            if (match)
                return match.value ?? null;
        }
        if (this.data instanceof DJS.Message)
            return null;
        const findOption = (entries) => {
            if (!Array.isArray(entries))
                return null;
            for (const entry of entries) {
                if ((entry?.type === 1 || entry?.type === 2) && Array.isArray(entry.options)) {
                    const nested = findOption(entry.options);
                    if (nested)
                        return nested;
                    continue;
                }
                if (typeof entry?.name === "string" && entry.name.toLowerCase() === lowered) {
                    return entry;
                }
            }
            return null;
        };
        const option = findOption(this.#d().options?.data) ?? this.#d().options?.get?.(param) ?? null;
        if (!option)
            return null;
        return option.attachment ?? option.member ?? option.channel ?? option.role ?? option.user ?? option.value ?? null;
    }
}
exports.Context = Context;
_a = Context;
//# sourceMappingURL=Context.js.map