import { InteractionCollector, Message, TextBasedChannel, User } from "discord.js";
import type { ColorResolvable, V2BuiltPayload, V2ButtonObjectOptions } from "../builders/ComponentsV2Builder.js";
import type { EmojiInput } from "../builders/components/helpers.js";
import type { Context } from "../Context.js";
import type { V2ViewAttachOptions, V2ViewEndMode, V2ViewSendOptions, V2ViewThirdPartyMode } from "./V2View.js";
import { ComponentsV2Builder } from "../builders/ComponentsV2Builder.js";
import { V2View } from "./V2View.js";
export interface V2PaginatorButtonConfig {
    label?: string;
    emoji?: EmojiInput;
    style?: V2ButtonObjectOptions["style"];
}
export interface V2PaginatorPageContext<T = any> {
    page: T;
    pageIndex: number;
    pageNumber: number;
    totalPages: number;
    totalItems: number;
    startIndex: number;
    items?: T[];
    controls: V2ButtonObjectOptions[];
    view: V2View<{
        pageIndex: number;
    }>;
    state: {
        pageIndex: number;
    };
    isEnded: boolean;
    isEphemeral: boolean;
    prevId: string;
    nextId: string;
    closeId: string;
}
export interface V2PaginatorOptions<T = any> {
    pages?: T[];
    items?: T[];
    perPage?: number;
    totalItems?: number;
    initialPage?: number;
    wrap?: boolean;
    idPrefix?: string;
    author?: User;
    authorId?: string;
    ownerId?: string;
    timeout?: number;
    time?: number;
    timeoutSeconds?: number;
    idle?: number;
    thirdPartyMode?: V2ViewThirdPartyMode;
    thirdPartyMessage?: string;
    onEnd?: V2ViewEndMode;
    onEndHandler?: (info: {
        view: V2View<{
            pageIndex: number;
        }>;
        message: Message | null;
        reason: string;
    }) => unknown;
    isEphemeral?: boolean;
    color?: ColorResolvable;
    accentColor?: ColorResolvable;
    title?: string;
    subtitle?: string;
    thumbnail?: string | null;
    numbered?: boolean;
    emptyText?: string;
    footer?: string;
    renderItem?: (item: T, index: number) => string;
    renderPage?: (ctx: V2PaginatorPageContext<T>) => ComponentsV2Builder | V2BuiltPayload;
    appendControlsToPrebuilt?: boolean;
    alwaysShowControls?: boolean;
    outsideControls?: boolean;
    showPageIndicator?: boolean;
    showFirstLast?: boolean;
    pageIndicatorFormatter?: (page: number, totalPages: number) => string;
    prevButton?: V2PaginatorButtonConfig;
    nextButton?: V2PaginatorButtonConfig;
    firstButton?: V2PaginatorButtonConfig;
    lastButton?: V2PaginatorButtonConfig;
    closeButton?: boolean | V2PaginatorButtonConfig;
    closeReason?: string;
}
/**
 * Interactive Components V2 paginator built atop `V2View`.
 * Accepts either explicit `pages` or `items` + `perPage` (auto-sliced),
 * with customizable page rendering, wrap navigation, optional close button,
 * and automatic ephemeral third-party cloning when `thirdPartyMode: "ephemeral-view"`.
 */
declare class V2Paginator<T = any> {
    #private;
    constructor(options?: V2PaginatorOptions<T>);
    get view(): V2View<{
        pageIndex: number;
    }>;
    get pageIndex(): any;
    get totalPages(): number;
    get collector(): any;
    get message(): any;
    toPayload(options?: {
        ephemeral?: boolean;
    }): V2BuiltPayload;
    attach(messageTarget: Message | any, collectorOptions?: V2ViewAttachOptions): InteractionCollector<any>;
    stop(reason?: string): V2View<{
        pageIndex: number;
    }>;
    send(target: Context | TextBasedChannel, sendOptions?: V2ViewSendOptions): Promise<{
        view: V2View<{
            pageIndex: number;
        }>;
        message: Message | null;
        collector: InteractionCollector<any> | null;
    }>;
}
export { V2Paginator };
