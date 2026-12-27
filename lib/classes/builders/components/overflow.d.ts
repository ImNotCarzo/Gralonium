import type { ActionRowBuilder, APIMessageComponentEmoji } from "discord.js";
import type { EmojiInput } from "./helpers.js";
import type { ComponentsV2Builder } from "../ComponentsV2Builder.js";
export type V2MenuActionItemStyleName = "default" | "primary" | "secondary" | "danger" | "error" | "destructive" | "link" | "url";
export type V2MenuActionItemStyleInput = V2MenuActionItemStyleName | 1 | 2 | 3 | number;
export interface V2MenuActionItemOptions {
    id?: number;
    label?: string;
    customId?: string;
    custom_id?: string;
    style?: V2MenuActionItemStyleInput;
    url?: string;
    description?: string;
    emoji?: EmojiInput;
    disabled?: boolean;
}
export interface V2OverflowMenuGroupOptions {
    label?: string;
    title?: string;
    components?: Array<V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined>;
    items?: Array<V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined>;
}
export interface OverflowMenuFallbackOptions {
    mode?: "select" | "buttons";
    customId?: string;
    placeholder?: string;
    disabled?: boolean;
    includeLinks?: boolean;
    validate?: boolean;
}
export interface V2OverflowMenuOptions {
    id?: number;
    customId?: string;
    custom_id?: string;
    disabled?: boolean;
    placeholder?: string;
    groups?: Array<V2OverflowMenuGroupBuilder | V2OverflowMenuGroupOptions | false | null | undefined>;
    items?: Array<V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined>;
}
export type V2APIMenuActionItem = {
    type: 26;
    id?: number;
    style: 1 | 2 | 3;
    label?: string;
    custom_id?: string;
    url?: string;
    description?: string;
    emoji?: APIMessageComponentEmoji;
    disabled?: boolean;
};
export type V2APIOverflowMenuGroup = {
    label?: string;
    components: V2APIMenuActionItem[];
};
export type V2APIOverflowMenu = {
    type: 25;
    id?: number;
    groups: V2APIOverflowMenuGroup[];
};
declare const OVERFLOW_MENU_TYPE: 25;
declare const MENU_ACTION_ITEM_TYPE: 26;
declare const OVERFLOW_FALLBACK_SELECT_PREFIX = "__ovf_sel:";
declare const MAX_OVERFLOW_GROUPS = 8;
declare const MAX_OVERFLOW_ITEMS = 8;
declare const MAX_OVERFLOW_LABEL_LENGTH = 80;
declare const MAX_LINK_URL_LENGTH = 512;
declare const V2MenuActionItemStyle: Readonly<{
    Default: 1;
    Danger: 2;
    Link: 3;
}>;
/**
 * Maps string or numeric action item styles to Discord's MenuActionItem style enum (`1 | 2 | 3`).
 */
declare function mapMenuActionItemStyle(style?: V2MenuActionItemStyleInput | null, hasUrl?: boolean): 1 | 2 | 3;
/**
 * Fluent builder for Discord MenuActionItem (`type: 26`) entries inside an OverflowMenu group.
 * Prefixed with `V2` to avoid colliding with `discord.js@14.29.0`'s `MenuActionItemBuilder`.
 */
declare class V2MenuActionItemBuilder {
    id?: number;
    label?: string;
    customId?: string;
    style?: V2MenuActionItemStyleInput;
    url?: string;
    description?: string;
    emoji?: EmojiInput;
    disabled?: boolean;
    constructor(options?: any);
    setId(id?: number): this;
    setLabel(label: string): this;
    setCustomId(customId: string): this;
    setStyle(style: V2MenuActionItemStyleInput): this;
    setURL(url: string): this;
    setDescription(description?: string): this;
    setEmoji(emoji?: EmojiInput): this;
    setDisabled(disabled?: boolean): this;
    toJSON(options?: {
        validate?: boolean;
        forceDisabled?: boolean;
    }): V2APIMenuActionItem;
}
/**
 * Fluent builder for a group inside an OverflowMenu (`type: 25`).
 * Official Discord schema serializes children under `components` (1-8 items, max 8 total across menu).
 */
declare class V2OverflowMenuGroupBuilder {
    label?: string;
    components: V2MenuActionItemBuilder[];
    constructor(labelOrOptions?: string | any);
    /**
     * Runtime alias for `components` kept for backwards compatibility with v0.5.0.
     */
    get items(): V2MenuActionItemBuilder[];
    setLabel(label?: string): this;
    addItem(itemOrConfig: V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined): this;
    addItems(items: Array<V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined>): this;
    addComponents(...components: Array<V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined | Array<V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined>>): this;
    addLink(labelOrConfig: string | V2MenuActionItemOptions | V2MenuActionItemBuilder, url?: string, extra?: Partial<V2MenuActionItemOptions>): this;
    toJSON(options?: {
        validate?: boolean;
        forceDisabled?: boolean;
    }): V2APIOverflowMenuGroup;
}
/**
 * Fluent builder for Discord Components V2 OverflowMenu (`type: 25`) aligned with the official
 * Discord Component Reference (1-8 groups, max 8 MenuActionItems across all groups, children in
 * `groups[].components`, no `custom_id`/`disabled` on `type: 25` itself).
 * Includes automatic degradation to Select/Link-Button fallback rows via `V2Adaptive`.
 */
declare class V2OverflowMenuBuilder {
    #private;
    id?: number;
    customId?: string;
    disabled?: boolean;
    placeholder: string;
    groups: V2OverflowMenuGroupBuilder[];
    static from(input: V2OverflowMenuBuilder | any): V2OverflowMenuBuilder;
    constructor(options?: any);
    setId(id?: number): this;
    /**
     * Stored internally as an optional seed for the fallback StringSelect custom_id.
     * Never emitted on the native `type: 25` JSON payload (disallowed by Discord API).
     */
    setCustomId(customId?: string): this;
    /**
     * Marks the fallback select as disabled and propagates `disabled: true` onto non-link
     * MenuActionItem (`type: 26`) entries during serialization.
     */
    setDisabled(disabled?: boolean): this;
    setPlaceholder(placeholder: string): this;
    addGroup(labelOrOptions: string | V2OverflowMenuGroupBuilder | V2OverflowMenuGroupOptions, callbackOrItems?: ((group: V2OverflowMenuGroupBuilder) => unknown) | Array<V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined>): this;
    addGroups(...groups: Array<V2OverflowMenuGroupBuilder | V2OverflowMenuGroupOptions | ((group: V2OverflowMenuGroupBuilder) => V2OverflowMenuGroupBuilder | unknown) | false | null | undefined | Array<V2OverflowMenuGroupBuilder | V2OverflowMenuGroupOptions | ((group: V2OverflowMenuGroupBuilder) => V2OverflowMenuGroupBuilder | unknown) | false | null | undefined>>): this;
    addItem(itemOrConfig: V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined): this;
    addItems(items: Array<V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined>): this;
    addLink(labelOrConfig: string, url?: string, extra?: Partial<V2MenuActionItemOptions>): this;
    get itemCount(): number;
    toJSON(options?: {
        validate?: boolean;
        forceDisabled?: boolean;
    }): V2APIOverflowMenu;
    /**
     * Returns a native `discord.js@14.29.0` `OverflowMenuBuilder` when available,
     * or a JSON-encodable wrapper on older `discord.js` versions.
     */
    toNativeBuilder(options?: {
        validate?: boolean;
        forceDisabled?: boolean;
    }): any;
    /**
     * Builds standard discord.js ActionRows (`"select"` + link buttons, or `"buttons"`)
     * used when degrading gracefully via `V2Adaptive` or explicit fallback options.
     */
    toFallbackComponents(fallbackOptions?: OverflowMenuFallbackOptions): ActionRowBuilder<any>[];
}
/**
 * Fluent proxy returned by `ComponentsV2Builder#addOverflowSection(...)` or `addSection` callbacks.
 */
declare class OverflowMenuProxy {
    #private;
    constructor(parent: ComponentsV2Builder, menu: V2OverflowMenuBuilder);
    setId(id?: number): this;
    setCustomId(customId?: string): this;
    setDisabled(disabled?: boolean): this;
    setPlaceholder(placeholder: string): this;
    addGroup(labelOrOptions: string | V2OverflowMenuGroupBuilder | V2OverflowMenuGroupOptions, callbackOrItems?: ((group: V2OverflowMenuGroupBuilder) => unknown) | Array<V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined>): this;
    addGroups(...groups: Array<V2OverflowMenuGroupBuilder | V2OverflowMenuGroupOptions | ((group: V2OverflowMenuGroupBuilder) => V2OverflowMenuGroupBuilder | unknown) | false | null | undefined>): this;
    addItem(itemOrConfig: V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined): this;
    addItems(items: Array<V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined>): this;
    addLink(labelOrConfig: string, url?: string, extra?: Partial<V2MenuActionItemOptions>): this;
    toBuilder(): V2OverflowMenuBuilder;
    toNativeBuilder(options?: {
        validate?: boolean;
        forceDisabled?: boolean;
    }): any;
    toJSON(options?: {
        validate?: boolean;
        forceDisabled?: boolean;
    }): V2APIOverflowMenu;
    end(): ComponentsV2Builder;
}
export { OVERFLOW_MENU_TYPE, MENU_ACTION_ITEM_TYPE, OVERFLOW_FALLBACK_SELECT_PREFIX, MAX_OVERFLOW_GROUPS, MAX_OVERFLOW_ITEMS, MAX_OVERFLOW_LABEL_LENGTH, MAX_LINK_URL_LENGTH, V2MenuActionItemStyle, mapMenuActionItemStyle, V2MenuActionItemBuilder, V2OverflowMenuGroupBuilder, V2OverflowMenuBuilder, OverflowMenuProxy };
