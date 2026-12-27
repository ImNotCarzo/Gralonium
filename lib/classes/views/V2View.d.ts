import { BaseMessageOptions, CollectedInteraction, InteractionCollector, Message, MessageMentionOptions, TextBasedChannel, User } from "discord.js";
import type { ComponentsV2Builder, V2BuiltPayload } from "../builders/ComponentsV2Builder.js";
import type { Context, ContextSendOptions } from "../Context.js";
export type V2ViewThirdPartyMode = "reject" | "allow" | "ephemeral-view";
export type V2ViewEndMode = "disable" | "static" | "delete" | "none";
export interface V2ViewRenderContext<S = Record<string, any>> {
    state: S;
    view: V2View<S>;
    id: (action: string, ...extra: Array<string | number>) => string;
    scopedId: (action: string, ...extra: Array<string | number>) => string;
    ownerId: string | null;
    isEphemeral: boolean;
    isEnded: boolean;
}
export interface V2ViewActionContext<S = Record<string, any>> {
    interaction: CollectedInteraction;
    state: S;
    setState: (updater: Partial<S> | ((prev: S) => S)) => V2View<S>;
    view: V2View<S>;
    action: string;
    subId: string | null;
    parts: string[];
    customId: string;
    values: string[];
    isEphemeral: boolean;
    stop: (reason?: string) => V2View<S>;
    id: (action: string, ...extra: Array<string | number>) => string;
}
export type V2ViewActionHandler<S = Record<string, any>> = (ctx: V2ViewActionContext<S>) => unknown | false | Promise<unknown | false>;
export interface V2ViewOptions<S = Record<string, any>> {
    idPrefix?: string;
    author?: User;
    authorId?: string;
    ownerId?: string;
    state?: S;
    cloneState?: (state: S) => S;
    render?: (ctx: V2ViewRenderContext<S>) => ComponentsV2Builder | V2BuiltPayload;
    renderStatic?: (ctx: V2ViewRenderContext<S>) => ComponentsV2Builder | V2BuiltPayload;
    actions?: Record<string, V2ViewActionHandler<S>>;
    onAction?: V2ViewActionHandler<S>;
    timeout?: number;
    time?: number;
    timeoutSeconds?: number;
    idle?: number;
    thirdPartyMode?: V2ViewThirdPartyMode;
    thirdPartyMessage?: string;
    onEnd?: V2ViewEndMode;
    onEndHandler?: (info: {
        view: V2View<S>;
        message: Message | null;
        reason: string;
        state: S;
    }) => unknown | Promise<unknown>;
    isEphemeral?: boolean;
    filter?: (interaction: CollectedInteraction, view: V2View<S>) => boolean | Promise<boolean>;
}
export interface V2ViewAttachOptions {
    time?: number;
    idle?: number;
    onError?: (error: unknown, interaction: CollectedInteraction) => void;
}
export type V2ViewSendOptions = ContextSendOptions & V2ViewAttachOptions & {
    files?: BaseMessageOptions["files"];
    allowedMentions?: MessageMentionOptions;
};
/**
 * Interactive session controller for Discord Components V2 messages.
 * Provides scoped custom IDs, reactive state rendering, unified component collection,
 * third-party handling (`reject`, `allow`, `ephemeral-view`), and clean teardown (`disable`, `static`, `delete`).
 */
declare class V2View<S = Record<string, any>> {
    #private;
    constructor(options?: V2ViewOptions<S>);
    get idPrefix(): any;
    get authorId(): any;
    get state(): any;
    get message(): any;
    get collector(): any;
    get isEnded(): any;
    get isEphemeral(): any;
    /**
     * Builds a scoped `customId` belonging to this view (`<prefix>:<action>` or `<prefix>:<action>:<extra>`).
     */
    id(action: string, ...extra: Array<string | number>): string;
    /**
     * Alias of `id(action, ...extra)`.
     */
    scopedId(action: string, ...extra: Array<string | number>): string;
    setState(updater: Partial<S> | ((prev: S) => S)): this;
    setRenderer(renderFn: (ctx: V2ViewRenderContext<S>) => ComponentsV2Builder | V2BuiltPayload): this;
    on(action: string, handler: V2ViewActionHandler<S>): this;
    action(action: string, handler: V2ViewActionHandler<S>): this;
    /**
     * Renders the current view state into a ready-to-send Discord message payload.
     */
    toPayload(options?: {
        ephemeral?: boolean;
        static?: boolean;
        isEnded?: boolean;
        safeMentions?: boolean;
        allowedMentions?: MessageMentionOptions;
        files?: BaseMessageOptions["files"];
    }): V2BuiltPayload;
    /**
     * Stops the view collector (if active) and applies the configured end behavior.
     */
    stop(reason?: string): this;
    handleInteraction(rawInteraction: CollectedInteraction | any): Promise<void>;
    /**
     * Attaches a component collector directly to an existing Discord Message (or InteractionCallbackResponse).
     */
    attach(messageTarget: Message | any, collectorOptions?: V2ViewAttachOptions): InteractionCollector<any>;
    /**
     * Renders and sends the view through a `Context` or `TextBasedChannel`, then attaches the collector automatically.
     */
    send(target: Context | TextBasedChannel, sendOptions?: V2ViewSendOptions): Promise<{
        view: V2View<S>;
        message: Message | null;
        collector: InteractionCollector<any> | null;
    }>;
}
export { V2View };
