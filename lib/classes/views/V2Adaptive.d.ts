import type { BaseInteraction, Client, Message, TextBasedChannel } from "discord.js";
import type { ComponentsV2Builder, V2BuiltPayload, V2PayloadOptions } from "../builders/ComponentsV2Builder.js";
import type { Context, ContextSendOptions } from "../Context.js";
export interface V2AdaptiveStatus {
    overflowAvailable: boolean;
    disabledUntil: number;
    ttlMs: number;
    forceMode: "native" | "fallback" | null;
    fallbackCount: number;
}
export interface V2AdaptiveConfigureOptions {
    ttlMs?: number;
    forceMode?: "native" | "fallback" | null;
}
declare const OVERFLOW_SOURCE_SYMBOL: unique symbol;
/**
 * Unwraps a synthetic `__ovf_sel:` fallback StringSelect interaction so its `customId`
 * directly resolves to the chosen MenuActionItem's `custom_id` while preserving methods
 * and `replied` / `deferred` state on the underlying Discord interaction.
 */
declare function unwrapOverflowFallbackInteraction<T = BaseInteraction>(interaction: T): T;
/**
 * Synthesized interaction wrapper for Discord OverflowMenu (`component_type: 25 | 26`)
 * gateway packets before `discord.js` natively maps the component enum.
 */
declare class OverflowMenuInteraction {
    #private;
    [key: string]: any;
    constructor(client: Client | any, rawPacketData: Record<string, any>);
    isOverflowMenu(): boolean;
    isMenuActionItem(): boolean;
    isMessageComponent(): boolean;
    isChatInputCommand(): boolean;
    isAutocomplete(): boolean;
    isButton(): boolean;
    isModalSubmit(): boolean;
    isMessageContextMenuCommand(): boolean;
    isUserContextMenuCommand(): boolean;
    isChannelSelectMenu(): boolean;
    isMentionableSelectMenu(): boolean;
    isRoleSelectMenu(): boolean;
    isStringSelectMenu(): boolean;
    isUserSelectMenu(): boolean;
    reply(payload: string | Record<string, any>): Promise<any>;
    deferReply(options?: {
        flags?: number;
    }): Promise<any>;
    deferUpdate(): Promise<any>;
    update(payload: string | Record<string, any>): Promise<any>;
    editReply(payload: string | Record<string, any>): Promise<any>;
    followUp(payload: string | Record<string, any>): Promise<any>;
}
/**
 * Installs an idempotent gateway `raw` listener on `client` so `INTERACTION_CREATE` packets
 * with `component_type` 25 (OverflowMenu) or 26 (MenuActionItem) emit `interactionCreate`
 * on bots running `discord.js` versions without native enum support.
 */
declare function ensureOverflowInteractionBridge(client: Client | Record<string, any>): boolean;
/**
 * Adaptive compatibility controller for Discord's OverflowMenu (`type: 25`) rollout.
 * Automatically detects REST `50035` component rejections, caches fallback state for 6h,
 * and retries failed sends immediately using clean `StringSelectMenu` + link-button fallbacks.
 */
declare class V2Adaptive {
    static configure(options?: V2AdaptiveConfigureOptions): V2AdaptiveStatus;
    static isOverflowAvailable(now?: number): boolean;
    static markOverflowUnavailable(customTtlMs?: number, now?: number): V2AdaptiveStatus;
    static markOverflowAvailable(): V2AdaptiveStatus;
    static reset(): void;
    static getStatus(now?: number): V2AdaptiveStatus;
    static isOverflowRejectionError(error: unknown): boolean;
    static extractOverflowSource(payloadOrBuilder: unknown): {
        builder: ComponentsV2Builder;
        options?: V2PayloadOptions;
        usedNativeOverflow: boolean;
        canFallback: boolean;
    } | null;
    static attachOverflowSource<T extends Record<string, any>>(payload: T, sourceMeta: {
        builder: ComponentsV2Builder;
        options?: V2PayloadOptions;
        usedNativeOverflow: boolean;
        canFallback: boolean;
    }): T;
    static executeWithFallback<T = any>(payloadOrBuilder: ComponentsV2Builder | V2BuiltPayload | Record<string, any>, executorFn: (payload: V2BuiltPayload | Record<string, any>) => Promise<T>, payloadOptions?: V2PayloadOptions): Promise<T>;
    static send<T = Message<boolean> | any>(target: Context | TextBasedChannel | BaseInteraction | ((payload: V2BuiltPayload | Record<string, any>) => Promise<T>), builderOrPayload: ComponentsV2Builder | V2BuiltPayload | Record<string, any>, options?: V2PayloadOptions & ContextSendOptions & {
        followUp?: boolean;
    }): Promise<T>;
}
export { OVERFLOW_SOURCE_SYMBOL, unwrapOverflowFallbackInteraction, OverflowMenuInteraction, ensureOverflowInteractionBridge, V2Adaptive };
