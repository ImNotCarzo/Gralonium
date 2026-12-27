import type { ActionRowBuilder, APIMessageComponentEmoji, APIMenuActionItemComponent, APIOverflowMenuComponent, APIOverflowMenuGroup } from "discord.js";
import type { EmojiInput } from "./helpers.js";
import type { ComponentsV2Builder } from "../ComponentsV2Builder.js";

export declare const OVERFLOW_MENU_TYPE = 25;
export declare const MENU_ACTION_ITEM_TYPE = 26;
export declare const OVERFLOW_FALLBACK_SELECT_PREFIX = "__ovf_sel:";
export declare const MAX_OVERFLOW_GROUPS = 8;
export declare const MAX_OVERFLOW_ITEMS = 8;
export declare const MAX_OVERFLOW_LABEL_LENGTH = 80;
export declare const MAX_LINK_URL_LENGTH = 512;

export declare const V2MenuActionItemStyle: Readonly<{
  Default: 1;
  Danger: 2;
  Link: 3;
}>;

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

export declare function mapMenuActionItemStyle(style?: V2MenuActionItemStyleInput | null, hasUrl?: boolean): 1 | 2 | 3;

export declare class V2MenuActionItemBuilder {
  id?: number;
  label?: string;
  customId?: string;
  style?: V2MenuActionItemStyleInput;
  url?: string;
  description?: string;
  emoji?: EmojiInput;
  disabled?: boolean;
  constructor(options?: V2MenuActionItemOptions | { toJSON(): Partial<APIMenuActionItemComponent> });
  setId(id?: number): this;
  setLabel(label: string): this;
  setCustomId(customId: string): this;
  setStyle(style: V2MenuActionItemStyleInput): this;
  setURL(url: string): this;
  setDescription(description?: string): this;
  setEmoji(emoji?: EmojiInput): this;
  setDisabled(disabled?: boolean): this;
  toJSON(options?: { validate?: boolean; forceDisabled?: boolean }): V2APIMenuActionItem;
}

export declare class V2OverflowMenuGroupBuilder {
  label?: string;
  components: V2MenuActionItemBuilder[];
  readonly items: V2MenuActionItemBuilder[];
  constructor(labelOrOptions?: string | V2OverflowMenuGroupOptions | { toJSON(): Partial<APIOverflowMenuGroup> });
  setLabel(label?: string): this;
  addItem(itemOrConfig: V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined): this;
  addItems(items: Array<V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined>): this;
  addComponents(...components: Array<V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined | Array<V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined>>): this;
  addLink(label: string, url: string, extra?: Partial<V2MenuActionItemOptions>): this;
  addLink(config: V2MenuActionItemOptions & { url: string }): this;
  toJSON(options?: { validate?: boolean; forceDisabled?: boolean }): V2APIOverflowMenuGroup;
}

export declare class V2OverflowMenuBuilder {
  id?: number;
  customId?: string;
  disabled?: boolean;
  placeholder: string;
  groups: V2OverflowMenuGroupBuilder[];
  static from(input: V2OverflowMenuBuilder | V2OverflowMenuOptions | { toJSON(): APIOverflowMenuComponent }): V2OverflowMenuBuilder;
  constructor(options?: V2OverflowMenuOptions | { toJSON(): Partial<APIOverflowMenuComponent> });
  setId(id?: number): this;
  setCustomId(customId?: string): this;
  setDisabled(disabled?: boolean): this;
  setPlaceholder(placeholder: string): this;
  addGroup(
    labelOrOptions: string | V2OverflowMenuGroupBuilder | V2OverflowMenuGroupOptions,
    callbackOrItems?:
      | ((group: V2OverflowMenuGroupBuilder) => unknown)
      | Array<V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined>
  ): this;
  addGroups(
    ...groups: Array<
      | V2OverflowMenuGroupBuilder
      | V2OverflowMenuGroupOptions
      | ((group: V2OverflowMenuGroupBuilder) => V2OverflowMenuGroupBuilder | unknown)
      | false
      | null
      | undefined
      | Array<
          | V2OverflowMenuGroupBuilder
          | V2OverflowMenuGroupOptions
          | ((group: V2OverflowMenuGroupBuilder) => V2OverflowMenuGroupBuilder | unknown)
          | false
          | null
          | undefined
        >
    >
  ): this;
  addItem(itemOrConfig: V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined): this;
  addItems(items: Array<V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined>): this;
  addLink(label: string, url: string, extra?: Partial<V2MenuActionItemOptions>): this;
  addLink(config: V2MenuActionItemOptions & { url: string }): this;
  readonly itemCount: number;
  toJSON(options?: { validate?: boolean; forceDisabled?: boolean }): V2APIOverflowMenu;
  toNativeBuilder(options?: { validate?: boolean; forceDisabled?: boolean }): any;
  toFallbackComponents(fallbackOptions?: OverflowMenuFallbackOptions): ActionRowBuilder<any>[];
}

export declare class OverflowMenuProxy {
  constructor(parent: ComponentsV2Builder, menu: V2OverflowMenuBuilder);
  setId(id?: number): this;
  setCustomId(customId?: string): this;
  setDisabled(disabled?: boolean): this;
  setPlaceholder(placeholder: string): this;
  addGroup(
    labelOrOptions: string | V2OverflowMenuGroupBuilder | V2OverflowMenuGroupOptions,
    callbackOrItems?:
      | ((group: V2OverflowMenuGroupBuilder) => unknown)
      | Array<V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined>
  ): this;
  addGroups(
    ...groups: Array<
      | V2OverflowMenuGroupBuilder
      | V2OverflowMenuGroupOptions
      | ((group: V2OverflowMenuGroupBuilder) => V2OverflowMenuGroupBuilder | unknown)
      | false
      | null
      | undefined
    >
  ): this;
  addItem(itemOrConfig: V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined): this;
  addItems(items: Array<V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined>): this;
  addLink(label: string, url: string, extra?: Partial<V2MenuActionItemOptions>): this;
  addLink(config: V2MenuActionItemOptions & { url: string }): this;
  toBuilder(): V2OverflowMenuBuilder;
  toNativeBuilder(options?: { validate?: boolean; forceDisabled?: boolean }): any;
  toJSON(options?: { validate?: boolean; forceDisabled?: boolean }): V2APIOverflowMenu;
  end(): ComponentsV2Builder;
}
