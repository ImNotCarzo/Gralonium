import { Command, Types } from "../classes/Loader.js";
import * as P from "./builders/ParamsBuilder.js";
import type { ColorResolvable, ComponentsV2Builder, V2BuiltPayload } from "./builders/ComponentsV2Builder.js";
import { Gralonium } from "./Client.js";
import * as DJS from "discord.js";
import * as tslib_1 from "tslib";
import * as ComponentsV2Builder_js_1 from "./builders/ComponentsV2Builder.js";
import * as helpers_js_1 from "./builders/components/helpers.js";
import * as V2Adaptive_js_1 from "./views/V2Adaptive.js";
export type ContextPayload =
  | string
  | ComponentsV2Builder
  | V2BuiltPayload
  | DJS.MessagePayload
  | DJS.MessageCreateOptions
  | DJS.InteractionReplyOptions
  | DJS.InteractionEditReplyOptions;
export interface ContextDeferOptions {
  ephemeral?: boolean;
  thinking?: boolean;
  thinkingText?: string;
  color?: ColorResolvable;
  reply?: boolean;
  typing?: boolean;
  flags?: number;
  allowedMentions?: DJS.MessageMentionOptions;
}
export interface ContextSendOptions {
  ephemeral?: boolean;
  suppressNotifications?: boolean;
  safeMentions?: boolean;
  allowedMentions?: DJS.MessageMentionOptions;
  files?: DJS.BaseMessageOptions["files"];
  reply?: boolean;
  followUp?: boolean;
  forceChannelSend?: boolean;
}
class Context {
  bot: Gralonium;
  args: string[] | null;
  data: DJS.Message | DJS.CommandInteraction;
  prefix: string = "";
  isEditedMessage: boolean = false;
  command: Command<Types.Normal> | null;
  parent: Command<Types.Group> | null = null;
  params: P.BaseParam[] | null;
  #prefixThinkingMessage: any = null;
  #prefixThinkingIsV2 = false;
  #deferredEphemeral = false;

  #d(): any {
    return this.data as any;
  }

  constructor(bot: Gralonium, data: DJS.Message | DJS.CommandInteraction) {
    this.bot = bot;
    this.data = data;
    this.command = null;
    this.params = [];
    this.args = this.data instanceof DJS.Message ? [] : null;
  }

  get message(): DJS.Message | null {
    return this.data instanceof DJS.Message ? this.data : null;
  }

  get interaction(): DJS.CommandInteraction | null {
    return this.data instanceof DJS.Message ? null : this.data;
  }

  get author(): DJS.User {
    return this.data instanceof DJS.Message ? this.data.author : this.data.user;
  }

  get user(): DJS.User {
    return this.author;
  }

  get isPrefix(): boolean {
    return this.data instanceof DJS.Message;
  }

  get isInteraction(): boolean {
    return !(this.data instanceof DJS.Message);
  }

  get isSlash(): boolean {
    return (
      !(this.data instanceof DJS.Message) &&
      (typeof this.data.isChatInputCommand !== "function" || this.data.isChatInputCommand())
    );
  }

  get channel(): DJS.TextBasedChannel | null {
    return this.data.channel || null;
  }

  get member(): DJS.GuildMember | DJS.APIInteractionGuildMember | null {
    return this.data.member || null;
  }

  get guild(): DJS.Guild | null {
    return this.data.guild || null;
  }

  get locale(): DJS.Locale | string | null {
    return this.#d()?.locale ?? null;
  }

  get guildLocale(): DJS.Locale | string | null {
    return this.#d()?.guildLocale ?? this.guild?.preferredLocale ?? null;
  }

  static #isRateLimitError(error: any) {
    if (!error) return false;
    if (error?.code === 429) return true;
    if (error?.status === 429) return true;
    return false;
  }

  static #extractRetryAfter(error: any) {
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

  async #sendWithOptionalRetry(callable: any) {
    try {
      return await callable();
    } catch (error: any) {
      if (!this.bot.ops?.retryOnRateLimit || !Context.#isRateLimitError(error)) {
        throw error;
      }

      const retryMs = Context.#extractRetryAfter(error);
      // Bound retries to short windows to avoid hanging command execution paths.
      if (!retryMs || retryMs > 10_000) {
        throw error;
      }

      await new Promise((resolve: any) => setTimeout(resolve, retryMs));
      return callable();
    }
  }

  static #detectV2Payload(payload: any) {
    if (!payload || typeof payload !== "object") return false;
    const v2Flag = DJS.MessageFlags?.IsComponentsV2;
    if (v2Flag !== undefined) {
      if (typeof payload.flags === "number" && (payload.flags & v2Flag) === v2Flag) return true;
      if (typeof payload.flags?.has === "function" && payload.flags.has(v2Flag)) return true;
    }
    if (Array.isArray(payload.components)) {
      return payload.components.some((c: any) => helpers_js_1.isV2ComponentType((c?.data ?? c)?.type));
    }
    return false;
  }

  static #assertV2Compatibility(payload: any) {
    const hasContent = payload.content !== undefined && payload.content !== null && payload.content !== "";
    const hasEmbeds = Array.isArray(payload.embeds) && payload.embeds.length > 0;
    const hasStickers = Array.isArray(payload.stickers) && payload.stickers.length > 0;
    const hasPoll = payload.poll !== undefined && payload.poll !== null;

    if (hasContent || hasEmbeds || hasStickers || hasPoll) {
      throw new Error(
        "[Context] Payloads using MessageFlags.IsComponentsV2 cannot include content, embeds, stickers, or poll."
      );
    }
  }

  static #hasEphemeralFlag(payload: any) {
    const eph = DJS.MessageFlags?.Ephemeral;
    if (payload?.ephemeral) return true;
    if (eph === undefined) return false;
    if (typeof payload?.flags === "number" && (payload.flags & eph) === eph) return true;
    if (typeof payload?.flags?.has === "function" && payload.flags.has(eph)) return true;
    return false;
  }

  static #stripEphemeralForMessage(payload: any) {
    if (!payload || typeof payload !== "object" || payload instanceof DJS.MessagePayload) return;
    if ("ephemeral" in payload) {
      delete payload.ephemeral;
    }
    const eph = DJS.MessageFlags?.Ephemeral;
    if (eph === undefined || payload.flags === undefined || payload.flags === null) return;

    if (typeof payload.flags === "number") {
      payload.flags = payload.flags & ~eph;
      if (payload.flags === 0) delete payload.flags;
    } else if (Array.isArray(payload.flags)) {
      payload.flags = payload.flags.filter((f: any) => f !== eph && f !== "Ephemeral");
      if (payload.flags.length === 0) delete payload.flags;
    } else if (typeof payload.flags?.remove === "function") {
      payload.flags = payload.flags.remove(eph);
    }
  }

  #normalizePayload(payload: any, options: any = {}) {
    if (payload instanceof DJS.MessagePayload) {
      return { normalized: payload, isV2: Context.#detectV2Payload(payload.options), wantsEphemeral: Boolean(options.ephemeral) };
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
    } else if (typeof payload === "string") {
      normalized = { content: payload };
    } else if (payload && typeof payload === "object") {
      normalized = { ...payload };
    } else {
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
      } else if (normalized.flags === undefined) {
        normalized.flags = DJS.MessageFlags.Ephemeral;
      }
    }

    const isV2 = Context.#detectV2Payload(normalized);
    if (isV2) {
      if (typeof normalized.flags === "number") {
        normalized.flags |= DJS.MessageFlags.IsComponentsV2;
      } else if (normalized.flags === undefined) {
        normalized.flags = DJS.MessageFlags.IsComponentsV2;
      }
      Context.#assertV2Compatibility(normalized);
    }

    const wantsEphemeral = Boolean(options.ephemeral || Context.#hasEphemeralFlag(normalized));
    return { normalized, isV2, wantsEphemeral };
  }

  /**
   * Defers the interaction reply (respecting `ephemeral`) or optionally sends a
   * thinking placeholder in prefix command mode.
   */
  async defer(options: ContextDeferOptions = {}): Promise<DJS.Message<boolean> | DJS.InteractionResponse<boolean> | null> {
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

    this.#deferredEphemeral = Boolean(
      options.ephemeral || (DJS.MessageFlags?.Ephemeral !== undefined && (flags & DJS.MessageFlags.Ephemeral) !== 0)
    );

    const deferOptions = flags ? { flags } : {};
    return this.#sendWithOptionalRetry(() => this.#d().deferReply(deferOptions));
  }

  async #dispatchAdaptiveSend(payload: any, options: any, normalized: any, executorFn: any) {
    try {
      return await this.#sendWithOptionalRetry(() => executorFn(normalized));
    } catch (error: any) {
      const source =
        V2Adaptive_js_1.V2Adaptive.extractOverflowSource(normalized) ||
        V2Adaptive_js_1.V2Adaptive.extractOverflowSource(payload);

      if (
        !source ||
        !source.usedNativeOverflow ||
        !source.canFallback ||
        !V2Adaptive_js_1.V2Adaptive.isOverflowRejectionError(error)
      ) {
        throw error;
      }

      V2Adaptive_js_1.V2Adaptive.markOverflowUnavailable();
      const rebuilt = source.builder.toPayload({
        ...(source.options || {}),
        ...options,
        forceOverflowFallback: true,
      });

      if (this.data instanceof DJS.Message) {
        Context.#stripEphemeralForMessage(rebuilt);
      }

      return this.#sendWithOptionalRetry(() => executorFn(rebuilt));
    }
  }

  /**
   * Sends a reply in both prefix (`Message`) and slash/interaction modes.
   * Accepts strings, message option objects, or `ComponentsV2Builder` instances.
   */
  async send(payload: ContextPayload, options: ContextSendOptions = {}): Promise<DJS.Message<boolean>> {
    const { normalized, isV2, wantsEphemeral } = this.#normalizePayload(payload, options);

    if (this.data instanceof DJS.Message) {
      Context.#stripEphemeralForMessage(normalized);

      if (this.#prefixThinkingMessage) {
        const thinkingMsg = this.#prefixThinkingMessage;
        const thinkingWasV2 = this.#prefixThinkingIsV2;
        this.#prefixThinkingMessage = null;
        this.#prefixThinkingIsV2 = false;

        const hasPoll = Boolean(normalized && typeof normalized === "object" && normalized.poll !== undefined);
        const thinking: any = thinkingMsg;
        if (thinkingWasV2 === isV2 && !hasPoll && typeof thinking.edit === "function") {
          const prepareEdit = (p: any) => {
            const editData = p instanceof DJS.MessagePayload ? p : { ...p };
            if (editData && typeof editData === "object" && "reply" in editData) {
              delete editData.reply;
            }
            return editData;
          };
          try {
            return await this.#dispatchAdaptiveSend(payload, options, normalized, (p: any) =>
              thinking.edit(prepareEdit(p))
            );
          } catch {
            // Fall through to sending a fresh message if placeholder can no longer be edited.
          }
        } else if (typeof thinking.delete === "function") {
          await thinking.delete().catch(() => null);
        }
      }

      const shouldReply = Boolean(options.reply ?? normalized?.reply ?? this.bot?.ops?.replyOnPrefix);
      if (shouldReply && !(normalized instanceof DJS.MessagePayload)) {
        const prepareReply = (p: any) => {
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
          return this.#dispatchAdaptiveSend(payload, options, normalized, (p: any) => {
            const replyObj = prepareReply(p);
            delete replyObj.reply;
            return this.data.reply(replyObj);
          });
        }

        return this.#dispatchAdaptiveSend(payload, options, normalized, (p: any) =>
          this.#d().channel.send(prepareReply(p))
        );
      }

      return this.#dispatchAdaptiveSend(payload, options, normalized, (p: any) => this.#d().channel.send(p));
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
        return this.#dispatchAdaptiveSend(payload, options, normalized, (p: any) => this.#d().followUp(p));
      }

      if (options.followUp) {
        return this.#dispatchAdaptiveSend(payload, options, normalized, (p: any) => this.#d().followUp(p));
      }

      return this.#dispatchAdaptiveSend(payload, options, normalized, (p: any) => this.#d().editReply(p));
    }

    return this.#dispatchAdaptiveSend(payload, options, normalized, (p: any) => this.data.reply(p));
  }

  /**
   * Sends a message quoting the invoking message when in prefix mode.
   */
  async reply(payload: ContextPayload, options: ContextSendOptions = {}): Promise<DJS.Message<boolean>> {
    return this.send(payload, { ...options, reply: true });
  }

  /**
   * Sends an ephemeral message on interactions, automatically stripping the
   * Ephemeral flag when executed from a prefix message command.
   */
  async ephemeral(payload: ContextPayload, options: ContextSendOptions = {}): Promise<DJS.Message<boolean>> {
    return this.send(payload, { ...options, ephemeral: true });
  }

  async react(...emojis: string[]): Promise<DJS.MessageReaction | undefined> {
    if (!(this.data instanceof DJS.Message)) return undefined;

    let lastReaction;
    for (const emoji of emojis) {
      lastReaction = await this.data.react(emoji);
    }

    return lastReaction;
  }

  get<T>(param: string): T | null {
    const lowered = param.toLowerCase();

    if (this.params?.length) {
      const match = this.params.find((entry: any) => entry?.name?.toLowerCase() === lowered);
      if (match) return match.value ?? null;
    }

    if (this.data instanceof DJS.Message) return null;

    const findOption = (entries: any): any => {
      if (!Array.isArray(entries)) return null;
      for (const entry of entries) {
        if ((entry?.type === 1 || entry?.type === 2) && Array.isArray(entry.options)) {
          const nested: any = findOption(entry.options);
          if (nested) return nested;
          continue;
        }
        if (typeof entry?.name === "string" && entry.name.toLowerCase() === lowered) {
          return entry;
        }
      }
      return null;
    };

    const option = findOption(this.#d().options?.data) ?? this.#d().options?.get?.(param) ?? null;
    if (!option) return null;

    return option.attachment ?? option.member ?? option.channel ?? option.role ?? option.user ?? option.value ?? null;
  }
}

export { Context };
