import type { ActionRowBuilder, APIMessageComponentEmoji, APIMenuActionItemComponent, APIOverflowMenuComponent, APIOverflowMenuGroup } from "discord.js";
import type { EmojiInput } from "./helpers.js";
import type { ComponentsV2Builder } from "../ComponentsV2Builder.js";
import * as crypto_1 from "crypto";
import * as discord_js_1 from "discord.js";
import * as helpers_js_1 from "./helpers.js";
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
const OVERFLOW_MENU_TYPE = 25;

const MENU_ACTION_ITEM_TYPE = 26;

const OVERFLOW_FALLBACK_SELECT_PREFIX = "__ovf_sel:";

const MAX_OVERFLOW_GROUPS = 8;

const MAX_OVERFLOW_ITEMS = 8;

const MAX_OVERFLOW_LABEL_LENGTH = 80;

const MAX_LINK_URL_LENGTH = 512;

const V2MenuActionItemStyle: Readonly<{ Default: 1; Danger: 2; Link: 3; }> = Object.freeze({
  Default: 1,
  Danger: 2,
  Link: 3,
});

function shortToken() {
  if (typeof crypto_1.randomBytes === "function") {
    return crypto_1.randomBytes(4).toString("hex");
  }
  return Math.random().toString(36).slice(2, 10);
}

/**
 * Maps string or numeric action item styles to Discord's MenuActionItem style enum (`1 | 2 | 3`).
 */
function mapMenuActionItemStyle(style?: V2MenuActionItemStyleInput | null, hasUrl: boolean = false): 1 | 2 | 3 {
  if (style === undefined || style === null) {
    return hasUrl ? V2MenuActionItemStyle.Link : V2MenuActionItemStyle.Default;
  }
  if (typeof style === "number") {
    if (style === V2MenuActionItemStyle.Danger) return V2MenuActionItemStyle.Danger;
    if (style === V2MenuActionItemStyle.Link) return V2MenuActionItemStyle.Link;
    return V2MenuActionItemStyle.Default;
  }
  const normalized = String(style).trim().toLowerCase();
  if (normalized === "danger" || normalized === "error" || normalized === "destructive") {
    return V2MenuActionItemStyle.Danger;
  }
  if (normalized === "link" || normalized === "url") {
    return V2MenuActionItemStyle.Link;
  }
  return V2MenuActionItemStyle.Default;
}

/**
 * Fluent builder for Discord MenuActionItem (`type: 26`) entries inside an OverflowMenu group.
 * Prefixed with `V2` to avoid colliding with `discord.js@14.29.0`'s `MenuActionItemBuilder`.
 */
class V2MenuActionItemBuilder {
  id?: number;
  label?: string;
  customId?: string;
  style?: V2MenuActionItemStyleInput;
  url?: string;
  description?: string;
  emoji?: EmojiInput;
  disabled?: boolean;

  constructor(options: V2MenuActionItemOptions | { toJSON(): Partial<APIMenuActionItemComponent> } = {}) {
    if (options && typeof options === "object") {
      const source = typeof options.toJSON === "function" ? options.toJSON() : options;
      if (source.id !== undefined) this.id = source.id;
      if (source.label !== undefined) this.label = source.label;
      if (source.customId !== undefined || source.custom_id !== undefined) {
        this.customId = source.customId ?? source.custom_id;
      }
      if (source.style !== undefined) this.style = source.style;
      if (source.url !== undefined) this.url = source.url;
      if (source.description !== undefined) this.description = source.description;
      if (source.emoji !== undefined) this.emoji = source.emoji;
      if (source.disabled !== undefined) this.disabled = Boolean(source.disabled);
    }
  }

  setId(id?: number): this {
    this.id = id;
    return this;
  }

  setLabel(label: string): this {
    this.label = label;
    return this;
  }

  setCustomId(customId: string): this {
    this.customId = customId;
    return this;
  }

  setStyle(style: V2MenuActionItemStyleInput): this {
    this.style = style;
    return this;
  }

  setURL(url: string): this {
    this.url = url;
    if (this.style === undefined) {
      this.style = V2MenuActionItemStyle.Link;
    }
    return this;
  }

  setDescription(description?: string): this {
    this.description = description;
    return this;
  }

  setEmoji(emoji?: EmojiInput): this {
    this.emoji = emoji;
    return this;
  }

  setDisabled(disabled: boolean = true): this {
    this.disabled = Boolean(disabled);
    return this;
  }

  toJSON(options: { validate?: boolean; forceDisabled?: boolean } = {}): V2APIMenuActionItem {
    const validate = options?.validate !== false;
    const forceDisabled = Boolean(options?.forceDisabled);
    const parsedEmoji = this.emoji ? helpers_js_1.parseEmoji(this.emoji) : null;
    const rawLabel = this.label !== undefined && this.label !== null ? String(this.label).trim() : "";
    const hasLabel = rawLabel.length > 0;

    if (validate && !hasLabel && !parsedEmoji) {
      throw new Error("[V2OverflowMenuBuilder] MenuActionItem requires a non-empty label (1-80 chars) or emoji.");
    }

    const resolvedStyle = mapMenuActionItemStyle(this.style, Boolean(this.url));
    const payload = {
      type: MENU_ACTION_ITEM_TYPE,
      style: resolvedStyle,
    };

    if (typeof this.id === "number" && Number.isInteger(this.id) && this.id > 0) {
      payload.id = this.id;
    }

    if (hasLabel) {
      payload.label = helpers_js_1.clipText(rawLabel, MAX_OVERFLOW_LABEL_LENGTH);
    }

    if (resolvedStyle === V2MenuActionItemStyle.Link) {
      const trimmedUrl = this.url !== undefined && this.url !== null ? String(this.url).trim() : "";
      if (validate && !helpers_js_1.isValidLinkUrl(trimmedUrl)) {
        throw new Error(
          `[V2OverflowMenuBuilder] Link MenuActionItem requires a valid http(s)/discord URL (received: ${String(this.url)}).`
        );
      }
      if (validate && trimmedUrl.length > MAX_LINK_URL_LENGTH) {
        throw new Error(
          `[V2OverflowMenuBuilder] Link MenuActionItem URL exceeds ${MAX_LINK_URL_LENGTH} characters (${trimmedUrl.length}).`
        );
      }
      if (trimmedUrl) {
        payload.url = trimmedUrl;
      }
    } else {
      const id =
        this.customId !== undefined && this.customId !== null
          ? String(this.customId)
          : helpers_js_1.generateCustomId("ovf");
      payload.custom_id = id;
    }

    if (this.description !== undefined && this.description !== null && String(this.description).trim() !== "") {
      payload.description = helpers_js_1.clipText(this.description, 100);
    }

    if (parsedEmoji) {
      payload.emoji = parsedEmoji;
    }

    if (forceDisabled && resolvedStyle !== V2MenuActionItemStyle.Link) {
      payload.disabled = true;
    } else if (this.disabled !== undefined) {
      payload.disabled = Boolean(this.disabled);
    }

    return payload;
  }
}

/**
 * Fluent builder for a group inside an OverflowMenu (`type: 25`).
 * Official Discord schema serializes children under `components` (1-8 items, max 8 total across menu).
 */
class V2OverflowMenuGroupBuilder {
  label?: string;
  components: V2MenuActionItemBuilder[] = [];

  constructor(labelOrOptions: string | V2OverflowMenuGroupOptions | { toJSON(): Partial<APIOverflowMenuGroup> } = {}) {
    if (typeof labelOrOptions === "string") {
      this.label = labelOrOptions;
    } else if (labelOrOptions && typeof labelOrOptions === "object") {
      const source = typeof labelOrOptions.toJSON === "function" ? labelOrOptions.toJSON() : labelOrOptions;
      this.label = source.label ?? source.title;
      const children = Array.isArray(source.components)
        ? source.components
        : Array.isArray(source.items)
        ? source.items
        : [];
      if (children.length > 0) {
        this.addItems(children);
      }
    }
  }

  /**
   * Runtime alias for `components` kept for backwards compatibility with v0.5.0.
   */
  get items() {
    return this.components;
  }

  setLabel(label?: string): this {
    this.label = label;
    return this;
  }

  addItem(itemOrConfig: V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined): this {
    if (!itemOrConfig) return this;
    const item =
      itemOrConfig instanceof V2MenuActionItemBuilder
        ? itemOrConfig
        : new V2MenuActionItemBuilder(itemOrConfig);
    this.components.push(item);
    return this;
  }

  addItems(items: Array<V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined>): this {
    if (!Array.isArray(items)) return this;
    for (const item of items) {
      if (!item) continue;
      this.addItem(item);
    }
    return this;
  }

  addComponents(...components?: Array<V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined | Array<V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined>>): this {
    const flat = components.flat();
    return this.addItems(flat);
  }

  addLink(labelOrConfig: string, url?: string, extra?: Partial<V2MenuActionItemOptions>): this {
    const cfg =
      typeof labelOrConfig === "string"
        ? {
            ...(extra && typeof extra === "object" ? extra : {}),
            label: labelOrConfig,
            url,
            style: V2MenuActionItemStyle.Link,
          }
        : { ...labelOrConfig, style: V2MenuActionItemStyle.Link };
    return this.addItem(cfg);
  }

  toJSON(options: { validate?: boolean; forceDisabled?: boolean } = {}): V2APIOverflowMenuGroup {
    const validate = options?.validate !== false;
    if (validate) {
      if (this.components.length === 0) {
        throw new Error("[V2OverflowMenuBuilder] OverflowMenu group requires at least 1 MenuActionItem.");
      }
      if (this.components.length > MAX_OVERFLOW_ITEMS) {
        throw new Error(
          `[V2OverflowMenuBuilder] OverflowMenu group cannot contain more than ${MAX_OVERFLOW_ITEMS} items (got ${this.components.length}).`
        );
      }
    }

    const hasLabel = this.label !== undefined && this.label !== null && String(this.label).trim().length > 0;
    return {
      ...(hasLabel ? { label: helpers_js_1.clipText(this.label, MAX_OVERFLOW_LABEL_LENGTH) } : {}),
      components: this.components.map((item: any) => item.toJSON(options)),
    };
  }
}

/**
 * Fluent builder for Discord Components V2 OverflowMenu (`type: 25`) aligned with the official
 * Discord Component Reference (1-8 groups, max 8 MenuActionItems across all groups, children in
 * `groups[].components`, no `custom_id`/`disabled` on `type: 25` itself).
 * Includes automatic degradation to Select/Link-Button fallback rows via `V2Adaptive`.
 */
class V2OverflowMenuBuilder {
  id?: number;
  customId?: string;
  disabled?: boolean;
  placeholder: string = "⋯ Más acciones";
  groups: V2OverflowMenuGroupBuilder[] = [];

  static from(input: V2OverflowMenuBuilder | V2OverflowMenuOptions | { toJSON(): APIOverflowMenuComponent }): V2OverflowMenuBuilder {
    if (input instanceof V2OverflowMenuBuilder) return input;
    if (!input) return new V2OverflowMenuBuilder();
    const raw = typeof input.toJSON === "function" ? input.toJSON() : input;
    return new V2OverflowMenuBuilder(raw);
  }

  constructor(options: V2OverflowMenuOptions | { toJSON(): Partial<APIOverflowMenuComponent> } = {}) {
    if (options && typeof options === "object") {
      const source = typeof options.toJSON === "function" ? options.toJSON() : options;
      if (source.id !== undefined) {
        this.id = source.id;
      }
      if (options.customId !== undefined || options.custom_id !== undefined) {
        this.customId = options.customId ?? options.custom_id;
      }
      if (options.disabled !== undefined) {
        this.disabled = Boolean(options.disabled);
      }
      if (options.placeholder !== undefined) {
        this.placeholder = String(options.placeholder);
      }
      if (Array.isArray(source.groups)) {
        for (const group of source.groups) {
          if (!group) continue;
          if (group instanceof V2OverflowMenuGroupBuilder) {
            this.groups.push(group);
          } else {
            this.addGroup(group);
          }
        }
      }
      if (Array.isArray(options.items)) {
        this.addItems(options.items);
      }
    }
  }

  setId(id?: number): this {
    this.id = id;
    return this;
  }

  /**
   * Stored internally as an optional seed for the fallback StringSelect custom_id.
   * Never emitted on the native `type: 25` JSON payload (disallowed by Discord API).
   */
  setCustomId(customId?: string): this {
    this.customId = customId;
    return this;
  }

  /**
   * Marks the fallback select as disabled and propagates `disabled: true` onto non-link
   * MenuActionItem (`type: 26`) entries during serialization.
   */
  setDisabled(disabled: boolean = true): this {
    this.disabled = Boolean(disabled);
    return this;
  }

  setPlaceholder(placeholder: string): this {
    this.placeholder = String(placeholder || "⋯ Más acciones");
    return this;
  }

  #ensureDefaultGroup() {
    const last = this.groups[this.groups.length - 1];
    if (last && !last.label) return last;
    const group = new V2OverflowMenuGroupBuilder();
    this.groups.push(group);
    return group;
  }

  addGroup(labelOrOptions: string | V2OverflowMenuGroupBuilder | V2OverflowMenuGroupOptions, callbackOrItems?: | ((group: V2OverflowMenuGroupBuilder) => unknown) | Array<V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined>): this {
    const group =
      labelOrOptions instanceof V2OverflowMenuGroupBuilder
        ? labelOrOptions
        : new V2OverflowMenuGroupBuilder(labelOrOptions);

    if (typeof callbackOrItems === "function") {
      callbackOrItems(group);
    } else if (Array.isArray(callbackOrItems)) {
      group.addItems(callbackOrItems);
    }

    this.groups.push(group);
    return this;
  }

  addGroups(...groups?: Array< | V2OverflowMenuGroupBuilder | V2OverflowMenuGroupOptions | ((group: V2OverflowMenuGroupBuilder) => V2OverflowMenuGroupBuilder | unknown) | false | null | undefined | Array< | V2OverflowMenuGroupBuilder | V2OverflowMenuGroupOptions | ((group: V2OverflowMenuGroupBuilder) => V2OverflowMenuGroupBuilder | unknown) | false | null | undefined > >): this {
    for (const group of groups.flat()) {
      if (!group) continue;
      if (typeof group === "function") {
        const g = new V2OverflowMenuGroupBuilder();
        const returned = group(g);
        this.groups.push(returned instanceof V2OverflowMenuGroupBuilder ? returned : g);
      } else {
        this.addGroup(group);
      }
    }
    return this;
  }

  addItem(itemOrConfig: V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined): this {
    if (!itemOrConfig) return this;
    this.#ensureDefaultGroup().addItem(itemOrConfig);
    return this;
  }

  addItems(items: Array<V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined>): this {
    if (!Array.isArray(items)) return this;
    for (const item of items) {
      if (!item) continue;
      this.addItem(item);
    }
    return this;
  }

  addLink(labelOrConfig: string, url?: string, extra?: Partial<V2MenuActionItemOptions>): this {
    this.#ensureDefaultGroup().addLink(labelOrConfig, url, extra);
    return this;
  }

  get itemCount() {
    let total = 0;
    for (const group of this.groups) {
      total += group.components.length;
    }
    return total;
  }

  toJSON(options: { validate?: boolean; forceDisabled?: boolean } = {}): V2APIOverflowMenu {
    const validate = options?.validate !== false;
    const total = this.itemCount;

    if (validate) {
      if (this.groups.length === 0 || total === 0) {
        throw new Error("[V2OverflowMenuBuilder] OverflowMenu requires at least 1 group and 1 item.");
      }
      if (this.groups.length > MAX_OVERFLOW_GROUPS) {
        throw new Error(
          `[V2OverflowMenuBuilder] OverflowMenu cannot contain more than ${MAX_OVERFLOW_GROUPS} groups (got ${this.groups.length}).`
        );
      }
      if (total > MAX_OVERFLOW_ITEMS) {
        throw new Error(
          `[V2OverflowMenuBuilder] OverflowMenu cannot contain more than ${MAX_OVERFLOW_ITEMS} total items across all groups (got ${total}).`
        );
      }
    }

    const itemOpts = {
      validate,
      forceDisabled: Boolean(this.disabled || options?.forceDisabled),
    };

    const payload = {
      type: OVERFLOW_MENU_TYPE,
      groups: this.groups.map((group: any) => group.toJSON(itemOpts)),
    };

    if (typeof this.id === "number" && Number.isInteger(this.id) && this.id > 0) {
      payload.id = this.id;
    }

    return payload;
  }

  /**
   * Returns a native `discord.js@14.29.0` `OverflowMenuBuilder` when available,
   * or a JSON-encodable wrapper on older `discord.js` versions.
   */
  toNativeBuilder(options: { validate?: boolean; forceDisabled?: boolean } = {}): any {
    const raw = this.toJSON(options);
    if (typeof discord_js_1.OverflowMenuBuilder === "function") {
      return new discord_js_1.OverflowMenuBuilder(raw);
    }
    return {
      ...raw,
      data: raw,
      toJSON() {
        return raw;
      },
    };
  }

  /**
   * Builds standard discord.js ActionRows (`"select"` + link buttons, or `"buttons"`)
   * used when degrading gracefully via `V2Adaptive` or explicit fallback options.
   */
  toFallbackComponents(fallbackOptions: OverflowMenuFallbackOptions = {}): ActionRowBuilder<any>[] {
    const mode = String(fallbackOptions.mode || "select").toLowerCase();
    const raw = this.toJSON({
      validate: fallbackOptions.validate !== false,
      forceDisabled: Boolean(this.disabled || fallbackOptions.disabled),
    });

    const getGroupItems = (group: any) =>
      Array.isArray(group?.components) ? group.components : Array.isArray(group?.items) ? group.items : [];

    if (mode === "buttons") {
      const buttons = [];
      for (const group of raw.groups) {
        for (const item of getGroupItems(group)) {
          const btn = new discord_js_1.ButtonBuilder();
          if (item.label) btn.setLabel(item.label);
          if (item.emoji) btn.setEmoji(item.emoji);
          if (item.disabled || this.disabled || fallbackOptions.disabled) {
            btn.setDisabled(true);
          }

          if (item.style === V2MenuActionItemStyle.Link) {
            btn.setStyle(discord_js_1.ButtonStyle.Link).setURL(item.url);
          } else {
            btn
              .setStyle(
                item.style === V2MenuActionItemStyle.Danger
                  ? discord_js_1.ButtonStyle.Danger
                  : discord_js_1.ButtonStyle.Secondary
              )
              .setCustomId(item.custom_id);
          }
          buttons.push(btn);
        }
      }

      const rows = [];
      for (let i = 0; i < buttons.length; i += 5) {
        rows.push(new discord_js_1.ActionRowBuilder().addComponents(...buttons.slice(i, i + 5)));
      }
      return rows;
    }

    const selectOptions = [];
    const linkButtons = [];

    for (const group of raw.groups) {
      const groupLabel = group.label ? String(group.label).trim() : "";
      for (const item of getGroupItems(group)) {
        if (item.style === V2MenuActionItemStyle.Link) {
          if (fallbackOptions.includeLinks !== false) {
            const btn = new discord_js_1.ButtonBuilder()
              .setStyle(discord_js_1.ButtonStyle.Link)
              .setURL(item.url);
            if (item.label) btn.setLabel(item.label);
            if (item.emoji) btn.setEmoji(item.emoji);
            if (item.disabled || this.disabled || fallbackOptions.disabled) {
              btn.setDisabled(true);
            }
            linkButtons.push(btn);
          }
          continue;
        }

        if (selectOptions.length >= 25) continue;

        const label = item.label || item.custom_id || "Acción";
        const option = new discord_js_1.StringSelectMenuOptionBuilder()
          .setLabel(helpers_js_1.clipText(label, 100))
          .setValue(String(item.custom_id));

        const desc =
          groupLabel && item.description
            ? `${groupLabel} · ${item.description}`
            : item.description || groupLabel;
        if (desc) {
          option.setDescription(helpers_js_1.clipText(desc, 100));
        }
        if (item.emoji) {
          option.setEmoji(item.emoji);
        }
        selectOptions.push(option);
      }
    }

    const rows = [];
    if (selectOptions.length > 0) {
      const selectCustomId =
        fallbackOptions.customId || `${OVERFLOW_FALLBACK_SELECT_PREFIX}${this.customId || shortToken()}`;
      const select = new discord_js_1.StringSelectMenuBuilder()
        .setCustomId(String(selectCustomId).slice(0, 100))
        .setPlaceholder(helpers_js_1.clipText(fallbackOptions.placeholder || this.placeholder || "⋯ Más acciones", 150))
        .addOptions(...selectOptions);

      if (this.disabled || fallbackOptions.disabled) {
        select.setDisabled(true);
      }

      rows.push(new discord_js_1.ActionRowBuilder().addComponents(select));
    }

    for (let i = 0; i < linkButtons.length; i += 5) {
      rows.push(new discord_js_1.ActionRowBuilder().addComponents(...linkButtons.slice(i, i + 5)));
    }

    return rows;
  }
}

/**
 * Fluent proxy returned by `ComponentsV2Builder#addOverflowSection(...)` or `addSection` callbacks.
 */
class OverflowMenuProxy {
  #parent;
  #menu;

  constructor(parent: ComponentsV2Builder, menu: V2OverflowMenuBuilder) {
    this.#parent = parent;
    this.#menu = menu;
  }

  setId(id?: number): this {
    this.#menu.setId(id);
    return this;
  }

  setCustomId(customId?: string): this {
    this.#menu.setCustomId(customId);
    return this;
  }

  setDisabled(disabled: boolean = true): this {
    this.#menu.setDisabled(disabled);
    return this;
  }

  setPlaceholder(placeholder: string): this {
    this.#menu.setPlaceholder(placeholder);
    return this;
  }

  addGroup(labelOrOptions: string | V2OverflowMenuGroupBuilder | V2OverflowMenuGroupOptions, callbackOrItems?: | ((group: V2OverflowMenuGroupBuilder) => unknown) | Array<V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined>): this {
    this.#menu.addGroup(labelOrOptions, callbackOrItems);
    return this;
  }

  addGroups(...groups?: Array< | V2OverflowMenuGroupBuilder | V2OverflowMenuGroupOptions | ((group: V2OverflowMenuGroupBuilder) => V2OverflowMenuGroupBuilder | unknown) | false | null | undefined >): this {
    this.#menu.addGroups(...groups);
    return this;
  }

  addItem(itemOrConfig: V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined): this {
    this.#menu.addItem(itemOrConfig);
    return this;
  }

  addItems(items: Array<V2MenuActionItemBuilder | V2MenuActionItemOptions | false | null | undefined>): this {
    this.#menu.addItems(items);
    return this;
  }

  addLink(labelOrConfig: string, url?: string, extra?: Partial<V2MenuActionItemOptions>): this {
    this.#menu.addLink(labelOrConfig, url, extra);
    return this;
  }

  toBuilder(): V2OverflowMenuBuilder {
    return this.#menu;
  }

  toNativeBuilder(options?: { validate?: boolean; forceDisabled?: boolean }): any {
    return this.#menu.toNativeBuilder(options);
  }

  toJSON(options?: { validate?: boolean; forceDisabled?: boolean }): V2APIOverflowMenu {
    return this.#menu.toJSON(options);
  }

  end(): ComponentsV2Builder {
    return this.#parent;
  }
}

export { OVERFLOW_MENU_TYPE, MENU_ACTION_ITEM_TYPE, OVERFLOW_FALLBACK_SELECT_PREFIX, MAX_OVERFLOW_GROUPS, MAX_OVERFLOW_ITEMS, MAX_OVERFLOW_LABEL_LENGTH, MAX_LINK_URL_LENGTH, V2MenuActionItemStyle, mapMenuActionItemStyle, V2MenuActionItemBuilder, V2OverflowMenuGroupBuilder, V2OverflowMenuBuilder, OverflowMenuProxy };
