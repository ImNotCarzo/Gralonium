import {
  ActionRowBuilder,
  AttachmentBuilder,
  BaseMessageOptions,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  ContainerBuilder,
  FileBuilder,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  Message,
  MessageMentionOptions,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuOptionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from "discord.js";
import type { DisableComponentsOptions, EmojiInput, ThumbnailSizeInput } from "./components/helpers";
import type { V2LintOptions, V2LintResult } from "./components/linter";
import {
  V2MenuActionItemBuilder,
  V2MenuActionItemStyle,
  V2OverflowMenuBuilder,
  OverflowMenuFallbackOptions,
  V2OverflowMenuGroupBuilder,
  V2OverflowMenuOptions,
  OverflowMenuProxy,
} from "./components/overflow.js";
import {
  CollapsibleProxy,
  V2CollapsibleBuilder,
  V2CollapsibleItemBuilder,
  V2CollapsibleItemOptions,
} from "./components/collapsible.js";
import type { ButtonStyleInput } from "./components/StyleMapper";
import type { V2CardOptions, V2ConfirmOptions, V2ImageViewOptions, V2ListOptions } from "./components/templates";
import { V2Text, type V2FieldRow } from "./components/text";
import type { Context, ContextSendOptions } from "../Context";
import * as path_1 from "path";
import * as discord_js_1 from "discord.js";
import * as helpers_js_1 from "./components/helpers.js";
import * as linter_js_1 from "./components/linter.js";
import * as overflow_js_1 from "./components/overflow.js";
import * as collapsible_js_1 from "./components/collapsible.js";
import * as StyleMapper_js_1 from "./components/StyleMapper.js";
import * as text_js_1 from "./components/text.js";
import * as templates from "./components/templates.js";
import * as V2Adaptive_js_1 from "../views/V2Adaptive.js";
export type ButtonStyleResolvable =
  | "primary"
  | "secondary"
  | "success"
  | "danger"
  | "link"
  | "premium"
  | ButtonStyle
  | number;
export type ColorResolvable = string | number | [number, number, number] | null;
export type SeparatorSpacingResolvable = "small" | "large" | SeparatorSpacingSize;
export type V2SectionFieldRow = V2FieldRow;
export interface ComponentsV2BuilderOptions {
  color?: ColorResolvable;
  accentColor?: ColorResolvable;
  spoiler?: boolean;
  safeMentions?: boolean;
  disallowCollapsible?: boolean;
}
export interface V2TextOptions {
  ignoreEmpty?: boolean;
  maxLength?: number;
  joinWith?: string;
}
export interface V2FieldsOptions extends V2TextOptions {
  omitEmpty?: boolean;
  omitIfEmpty?: boolean;
  fallback?: string;
}
export interface V2SectionBlockOptions extends V2FieldsOptions {
  separator?: boolean | "small" | "large";
}
export interface V2QuoteOptions {
  ignoreEmpty?: boolean;
  maxLength?: number;
  fallback?: string;
}
export interface V2SmartTextOptions {
  overflow?: "file" | "clip" | "split";
  maxLength?: number;
  limit?: number;
  filename?: string;
  fileDescription?: string;
  spoiler?: boolean;
  preview?: boolean;
  previewLimit?: number;
  overflowNotice?: string;
  codeBlock?: string;
  chunkSize?: number;
  fallbackToFile?: boolean;
  ignoreEmpty?: boolean;
}
export interface V2ButtonObjectOptions {
  label?: string;
  customId?: string;
  id?: string;
  style?: ButtonStyleResolvable;
  url?: string;
  emoji?: EmojiInput;
  disabled?: boolean;
  skuId?: string;
}
export type V2ButtonTuple = [
  label: string,
  customId?: string | null,
  style?: ButtonStyleResolvable,
  url?: string,
  extra?: Partial<V2ButtonObjectOptions>
];
export type V2ButtonInput = ButtonBuilder | V2ButtonObjectOptions | V2ButtonTuple;
export interface V2SectionOptions extends V2TextOptions {
  thumbnail?:
    | string
    | ThumbnailBuilder
    | { url?: string | null; description?: string; spoiler?: boolean; size?: ThumbnailSizeInput }
    | null;
  thumbnailDescription?: string;
  thumbnailSpoiler?: boolean;
  thumbnailSize?: ThumbnailSizeInput;
  button?: ButtonBuilder | V2ButtonObjectOptions;
  overflow?: V2OverflowMenuBuilder | V2OverflowMenuOptions | ((menu: OverflowMenuProxy) => unknown) | { toJSON(): any };
  overflowFallback?: "select" | "buttons" | "none" | false | OverflowMenuFallbackOptions;
  overflowPlaceholder?: string;
  placeholder?: string;
  fallbackToText?: boolean;
}
export interface V2OverflowSectionOptions extends V2TextOptions {
  id?: number;
  customId?: string;
  disabled?: boolean;
  placeholder?: string;
  overflowPlaceholder?: string;
  overflowFallback?: "select" | "buttons" | "none" | false | OverflowMenuFallbackOptions;
}
export interface V2OverflowRowOptions {
  placeholder?: string;
  overflowPlaceholder?: string;
  overflowFallback?: "select" | "buttons" | "none" | false | OverflowMenuFallbackOptions;
}
export type V2RowElementInput =
  | V2ButtonInput
  | V2OverflowMenuBuilder
  | { type: "overflow" | 25; overflow?: V2OverflowMenuBuilder | V2OverflowMenuOptions | ((menu: OverflowMenuProxy) => unknown); placeholder?: string; overflowPlaceholder?: string; overflowFallback?: "select" | "buttons" | "none" | false | OverflowMenuFallbackOptions; groups?: V2OverflowMenuOptions["groups"]; items?: V2OverflowMenuOptions["items"] }
  | { toJSON(): any };
export interface V2GalleryItemObject {
  url: string;
  description?: string;
  spoiler?: boolean;
}
export type V2GalleryEntry = string | MediaGalleryItemBuilder | V2GalleryItemObject | null | undefined | false;
export type V2GalleryInput = MediaGalleryBuilder | V2GalleryEntry | V2GalleryEntry[];
export interface V2GalleryOptions {
  description?: string;
  spoiler?: boolean;
  ignoreEmpty?: boolean;
  ignoreInvalid?: boolean;
  autoSplit?: boolean;
}
export interface V2AttachmentOptions {
  name?: string;
  description?: string;
}
export interface V2FileOptions extends V2AttachmentOptions {
  spoiler?: boolean;
  attachment?: Buffer | Uint8Array | string | AttachmentBuilder;
}
export interface V2FileInput {
  source: Buffer | Uint8Array | string | AttachmentBuilder;
  name?: string;
  description?: string;
  spoiler?: boolean;
}
export interface V2StringSelectOption {
  label: string;
  value?: string;
  description?: string;
  emoji?: EmojiInput;
  default?: boolean;
}
export type V2SelectOptionTuple = [
  label: string,
  value?: string,
  description?: string,
  emoji?: EmojiInput,
  isDefault?: boolean
];
export interface V2SelectMenuConfig {
  type?: "string" | "user" | "role" | "channel" | "mentionable";
  customId?: string;
  id?: string;
  placeholder?: string;
  minValues?: number;
  maxValues?: number;
  disabled?: boolean;
  options?: Array<V2StringSelectOption | V2SelectOptionTuple | StringSelectMenuOptionBuilder>;
  channelTypes?: ChannelType[];
  defaultValues?: Array<string | { id: string; type: number }>;
  defaultUsers?: string[];
  defaultRoles?: string[];
  defaultChannels?: string[];
}
export interface V2PayloadOptions {
  ephemeral?: boolean;
  suppressNotifications?: boolean;
  flags?: number;
  safeMentions?: boolean;
  allowedMentions?: MessageMentionOptions;
  files?: BaseMessageOptions["files"];
  forceOverflowFallback?: boolean;
  forceNativeOverflow?: boolean;
  validate?: boolean;
}
export interface V2BuildOptions {
  forceOverflowFallback?: boolean;
  forceNativeOverflow?: boolean;
  validate?: boolean;
}
export interface V2BuiltPayload {
  components: TopLevelV2Component[];
  flags: number;
  files?: Array<AttachmentBuilder | NonNullable<BaseMessageOptions["files"]>[number]>;
  allowedMentions?: MessageMentionOptions;
}
export type TopLevelV2Component =
  | ContainerBuilder
  | SectionBuilder
  | TextDisplayBuilder
  | SeparatorBuilder
  | MediaGalleryBuilder
  | FileBuilder
  | ActionRowBuilder<any>;
const HAS_NATIVE_OVERFLOW =
  typeof discord_js_1.OverflowMenuBuilder === "function" &&
  typeof discord_js_1.SectionBuilder?.prototype?.setOverflowMenuAccessory === "function";
const HAS_NATIVE_COLLAPSIBLE =
  typeof discord_js_1.CollapsibleBuilder === "function" &&
  typeof discord_js_1.ContainerBuilder?.prototype?.addCollapsibleComponents === "function";


const SELECT_TYPE_MAP = {
  string: "string",
  user: "user",
  role: "role",
  channel: "channel",
  mentionable: "mentionable",
};

function sanitizeAttachmentName(name: any, fallback: any = "file.bin") {
  const raw = String(name || "").trim();
  if (!raw) return fallback;
  const base = path_1.basename(raw).replace(/\s+/g, "_");
  return base || fallback;
}

function splitTextIntoChunks(text: any, maxChunkSize: any) {
  const limit = Math.max(10, Number(maxChunkSize) || 1900);
  const chunks = [];
  let remaining = String(text ?? "");

  while (remaining.length > limit) {
    let sliceAt = remaining.lastIndexOf("\n", limit);
    if (sliceAt < Math.floor(limit * 0.4)) {
      sliceAt = remaining.lastIndexOf(" ", limit);
    }
    if (sliceAt < Math.floor(limit * 0.4)) {
      sliceAt = limit;
    }
    const piece = remaining.slice(0, sliceAt).trimEnd();
    if (piece.length > 0) chunks.push(piece);
    remaining = remaining.slice(sliceAt).replace(/^\n+/, "");
  }

  if (remaining.length > 0) {
    chunks.push(remaining);
  }
  return chunks;
}

/**
 * Proxy for configuring a StringSelectMenuBuilder using chained `.addOption(...)`
 * and returning to the parent ComponentsV2Builder with `.end()`.
 */
class SelectMenuProxy {
  #parent;
  #menu;

  constructor(parent: any, menu: any) {
    this.#parent = parent;
    this.#menu = menu;
  }

  /**
   * Adds an option to the select menu.
   * Supports positional args `(label, value, description?, emoji?, isDefault?)`
   * or an option object `{ label, value, description, emoji, default }`.
   */
  addOption(labelOrOption: string, value?: string, description?: string, emoji?: EmojiInput, isDefault?: boolean): this {
    const currentCount = this.#menu.options ? this.#menu.options.length : 0;
    helpers_js_1.validateSelectMenuOptions(currentCount + 1);

    let optionBuilder;
    if (labelOrOption instanceof discord_js_1.StringSelectMenuOptionBuilder) {
      optionBuilder = labelOrOption;
    } else {
      const cfg =
        labelOrOption && typeof labelOrOption === "object"
          ? labelOrOption
          : { label: labelOrOption, value, description, emoji, default: isDefault };

      const optLabel = String(cfg.label ?? "").trim();
      const optValue = String(cfg.value ?? optLabel);
      if (!optLabel || !optValue) {
        throw new Error("[ComponentsV2Builder] Select menu options require non-empty label and value.");
      }

      optionBuilder = new discord_js_1.StringSelectMenuOptionBuilder().setLabel(optLabel).setValue(optValue);

      if (cfg.description) {
        optionBuilder.setDescription(String(cfg.description));
      }
      if (cfg.emoji) {
        const parsedEmoji = helpers_js_1.parseEmoji(cfg.emoji);
        if (parsedEmoji) optionBuilder.setEmoji(parsedEmoji);
      }
      if (cfg.default !== undefined) {
        optionBuilder.setDefault(Boolean(cfg.default));
      }
    }

    this.#menu.addOptions(optionBuilder);
    return this;
  }

  /**
   * Adds multiple options at once (objects, tuples `[label, value, description?, emoji?, default?]`, or builders).
   */
  addOptions(options: Array<V2StringSelectOption | V2SelectOptionTuple | StringSelectMenuOptionBuilder | false | null | undefined>): this {
    if (!Array.isArray(options)) return this;
    for (const item of options) {
      if (!item) continue;
      if (Array.isArray(item)) {
        this.addOption(item[0], item[1], item[2], item[3], item[4]);
      } else {
        this.addOption(item);
      }
    }
    return this;
  }

  setPlaceholder(placeholder: string): this {
    this.#menu.setPlaceholder(String(placeholder));
    return this;
  }

  setMinValues(min: number): this {
    this.#menu.setMinValues(Number(min));
    return this;
  }

  setMaxValues(max: number): this {
    this.#menu.setMaxValues(Number(max));
    return this;
  }

  setDisabled(disabled: boolean = true): this {
    this.#menu.setDisabled(Boolean(disabled));
    return this;
  }

  /**
   * Finishes configuring the select menu and returns to the parent ComponentsV2Builder.
   */
  end(): ComponentsV2Builder {
    return this.#parent;
  }
}

/**
 * Fluent builder for Discord Components V2 messages with full support for
 * Containers, Sections, MediaGalleries, Files/Attachments, typed SelectMenus,
 * smart emojis, outside rows, limit guards, and ready-to-send payloads.
 */
class ComponentsV2Builder {
  #topLevel = [];
  #activeContainerEntry;
  #placement = "inside";
  #currentRowItems = [];
  #currentRowPlacement = null;
  #files = [];
  #defaultSafeMentions = true;
  #disallowCollapsible = false;
  #lastKindByTarget = { inside: null, outside: null };

  static flags: number = discord_js_1.MessageFlags.IsComponentsV2;
  static MAX_TEXT_LENGTH: number = helpers_js_1.MAX_V2_TEXT_LENGTH;
  static SAFE_TEXT_LENGTH: number = helpers_js_1.SAFE_V2_TEXT_LENGTH;
  static MAX_COMPONENTS: number = helpers_js_1.MAX_V2_COMPONENTS;
  static MAX_TOP_LEVEL_COMPONENTS: number = helpers_js_1.MAX_V2_TOP_LEVEL_COMPONENTS;
  static text: typeof V2Text = text_js_1.V2Text;
  static clipText = helpers_js_1.clipText;
  static resolveColor = helpers_js_1.resolveAccentColor;
  static resolveThumbnailSize = helpers_js_1.resolveThumbnailSize;
  static setDefaultButtonStyle = StyleMapper_js_1.setDefaultButtonStyle;
  static getDefaultButtonStyle = StyleMapper_js_1.getDefaultButtonStyle;
  static parseEmoji = helpers_js_1.parseEmoji;
  static isValidMediaUrl = helpers_js_1.isValidMediaUrl;
  static isValidLinkUrl = helpers_js_1.isValidLinkUrl;
  static disableComponents = helpers_js_1.disableComponents;
  static disableMessageComponents = helpers_js_1.disableMessageComponents;
  static countTextLength = helpers_js_1.countTextLength;
  static countComponents = helpers_js_1.countComponents;
  static lint = linter_js_1.lintComponents;
  static OverflowMenuBuilder: typeof V2OverflowMenuBuilder = overflow_js_1.V2OverflowMenuBuilder;
  static OverflowMenuGroupBuilder: typeof V2OverflowMenuGroupBuilder = overflow_js_1.V2OverflowMenuGroupBuilder;
  static MenuActionItemBuilder: typeof V2MenuActionItemBuilder = overflow_js_1.V2MenuActionItemBuilder;
  static MenuActionItemStyle: typeof V2MenuActionItemStyle = overflow_js_1.V2MenuActionItemStyle;
  static CollapsibleBuilder: typeof V2CollapsibleBuilder = collapsible_js_1.V2CollapsibleBuilder;
  static CollapsibleItemBuilder: typeof V2CollapsibleItemBuilder = collapsible_js_1.V2CollapsibleItemBuilder;

  static isBuilder(value: unknown): value is ComponentsV2Builder {
    return Boolean(
      value &&
        (value instanceof ComponentsV2Builder ||
          (typeof value === "object" && typeof value.toPayload === "function" && typeof value.build === "function"))
    );
  }

  constructor(options: ComponentsV2BuilderOptions = {}) {
    this.#defaultSafeMentions = options.safeMentions !== false;
    this.#disallowCollapsible = Boolean(options.disallowCollapsible);
    this.#activeContainerEntry = this.#createContainerEntry(options);
  }

  #createContainerEntry(options: any = {}) {
    const container = new discord_js_1.ContainerBuilder();
    const colorInput = options.color !== undefined ? options.color : options.accentColor;
    if (colorInput !== undefined && colorInput !== null) {
      const resolved = helpers_js_1.resolveAccentColor(colorInput);
      if (resolved !== null) container.setAccentColor(resolved);
    }
    if (options.spoiler) {
      container.setSpoiler(true);
    }
    return {
      kind: "container",
      builder: container,
      items: [],
      hasContent: false,
      hasOverflow: false,
      hasCollapsible: false,
      attached: false,
    };
  }

  #addComponentToContainer(c: any, kind: any, component: any) {
    switch (kind) {
      case "text":
        c.addTextDisplayComponents(component);
        break;
      case "separator":
        c.addSeparatorComponents(component);
        break;
      case "section":
        c.addSectionComponents(component);
        break;
      case "gallery":
        c.addMediaGalleryComponents(component);
        break;
      case "file":
        c.addFileComponents(component);
        break;
      case "actionRow":
        c.addActionRowComponents(component);
        break;
      case "collapsible":
        if (HAS_NATIVE_COLLAPSIBLE && typeof c.addCollapsibleComponents === "function") {
          c.addCollapsibleComponents(component);
        } else {
          throw new TypeError("[ComponentsV2Builder] Native CollapsibleBuilder requires discord.js >= 14.29.0.");
        }
        break;
      default:
        throw new TypeError(`[ComponentsV2Builder] Unsupported component kind: ${String(kind)}`);
    }
  }

  #ensureContainerAttached(entry: any) {
    if (!entry.attached) {
      this.#topLevel.push(entry);
      entry.attached = true;
    }
  }

  #flushPendingRow() {
    if (!this.#currentRowItems.length) {
      this.#currentRowItems = [];
      this.#currentRowPlacement = null;
      return;
    }

    const placement = this.#currentRowPlacement || "inside";
    const items = [...this.#currentRowItems];
    const hasOverflow = items.some((it: any) => it.kind === "overflow");

    this.#currentRowItems = [];
    this.#currentRowPlacement = null;

    if (hasOverflow) {
      this.#appendDirect({ items }, "mixedActionRow", placement);
      return;
    }

    const row = new discord_js_1.ActionRowBuilder();
    for (const item of items) {
      row.addComponents(item.component);
    }
    this.#appendDirect(row, "actionRow", placement);
  }

  #appendDirect(component: any, kind: any, placement: any = this.#placement) {
    if (placement === "outside") {
      if (kind === "overflowSection") {
        this.#topLevel.push({ kind: "outsideOverflowSection", descriptor: component });
      } else if (kind === "mixedActionRow") {
        this.#topLevel.push({ kind: "outsideMixedActionRow", descriptor: component });
      } else if (kind === "collapsible") {
        this.#topLevel.push({ kind: "outsideCollapsible", collapsible: component });
      } else {
        this.#topLevel.push({ kind: "outside", component });
      }
      this.#lastKindByTarget.outside = kind;
      return;
    }

    const entry = this.#activeContainerEntry;
    this.#ensureContainerAttached(entry);
    entry.hasContent = true;

    if (kind === "overflowSection") {
      entry.hasOverflow = true;
      entry.items.push({ kind: "overflowSection", descriptor: component });
      this.#lastKindByTarget.inside = kind;
      return;
    }

    if (kind === "mixedActionRow") {
      entry.hasOverflow = true;
      entry.items.push({ kind: "mixedActionRow", descriptor: component });
      this.#lastKindByTarget.inside = kind;
      return;
    }

    if (kind === "collapsible") {
      entry.hasCollapsible = true;
      entry.items.push({ kind: "collapsible", component });
      this.#lastKindByTarget.inside = kind;
      return;
    }

    if (Array.isArray(entry.items)) {
      entry.items.push({ kind, component });
    }
    this.#addComponentToContainer(entry.builder, kind, component);
    this.#lastKindByTarget.inside = kind;
  }

  #appendComponent(component: any, kind: any) {
    this.#flushPendingRow();
    this.#appendDirect(component, kind, this.#placement);
  }

  #ensureActionRow() {
    if (this.#currentRowPlacement && this.#currentRowPlacement !== this.#placement) {
      this.#flushPendingRow();
    }
    if (this.#currentRowItems.length >= 5) {
      this.#flushPendingRow();
    }
    if (!this.#currentRowPlacement) {
      this.#currentRowPlacement = this.#placement;
    }
  }

  #isOverflowInput(item: any) {
    if (!item || typeof item !== "object") return false;
    if (item instanceof overflow_js_1.V2OverflowMenuBuilder) return true;
    if (typeof discord_js_1.OverflowMenuBuilder === "function" && item instanceof discord_js_1.OverflowMenuBuilder) {
      return true;
    }
    if (item?.data?.type === helpers_js_1.OVERFLOW_MENU_TYPE) return true;
    return item.type === "overflow" || item.type === helpers_js_1.OVERFLOW_MENU_TYPE || item.overflow !== undefined;
  }

  #resolveOverflowInput(input: any, options: any = {}) {
    if (input instanceof overflow_js_1.V2OverflowMenuBuilder) {
      return input;
    }
    if (typeof discord_js_1.OverflowMenuBuilder === "function" && input instanceof discord_js_1.OverflowMenuBuilder) {
      return overflow_js_1.V2OverflowMenuBuilder.from(input);
    }
    if (typeof input === "function") {
      const menu = new overflow_js_1.V2OverflowMenuBuilder({
        placeholder: options.overflowPlaceholder ?? options.placeholder,
      });
      const proxy = new overflow_js_1.OverflowMenuProxy(this, menu);
      const returned = input(proxy);
      return returned instanceof overflow_js_1.V2OverflowMenuBuilder
        ? returned
        : typeof returned?.toBuilder === "function"
        ? returned.toBuilder()
        : menu;
    }
    if (input && typeof input === "object") {
      const payload = input.overflow !== undefined ? input.overflow : input;
      if (typeof payload === "function") {
        return this.#resolveOverflowInput(payload, { ...options, ...input });
      }
      if (payload instanceof overflow_js_1.V2OverflowMenuBuilder) return payload;
      if (typeof payload?.toJSON === "function") {
        return overflow_js_1.V2OverflowMenuBuilder.from(payload);
      }
      return new overflow_js_1.V2OverflowMenuBuilder({
        placeholder: options.overflowPlaceholder ?? options.placeholder,
        ...payload,
      });
    }
    throw new TypeError("[ComponentsV2Builder] Invalid overflow menu configuration.");
  }

  #createButton(input: any, customIdArg: any, styleArg: any, urlArg: any, extraArg: any) {
    if (input instanceof discord_js_1.ButtonBuilder) {
      return input;
    }

    const cfg =
      input && typeof input === "object"
        ? input
        : {
            label: input,
            customId: customIdArg,
            style: styleArg,
            url: urlArg,
            ...(extraArg && typeof extraArg === "object" ? extraArg : {}),
          };

    const button = new discord_js_1.ButtonBuilder();
    const resolvedStyle =
      cfg.style !== undefined && cfg.style !== null
        ? StyleMapper_js_1.mapButtonStyle(cfg.style)
        : cfg.url
        ? discord_js_1.ButtonStyle.Link
        : StyleMapper_js_1.getDefaultButtonStyle();

    button.setStyle(resolvedStyle);

    const parsedEmoji = cfg.emoji ? helpers_js_1.parseEmoji(cfg.emoji) : null;
    const hasLabel = cfg.label !== undefined && cfg.label !== null && String(cfg.label) !== "";

    if (hasLabel) {
      button.setLabel(String(cfg.label));
    }
    if (parsedEmoji) {
      button.setEmoji(parsedEmoji);
    }

    const isLink = resolvedStyle === discord_js_1.ButtonStyle.Link;
    const isPremium = discord_js_1.ButtonStyle.Premium !== undefined && resolvedStyle === discord_js_1.ButtonStyle.Premium;

    if (!hasLabel && !parsedEmoji && !isPremium) {
      throw new Error("[ComponentsV2Builder] A button requires a label, an emoji, or Premium skuId.");
    }

    if (isLink) {
      if (!helpers_js_1.isValidLinkUrl(cfg.url)) {
        throw new Error(`[ComponentsV2Builder] Link buttons require a valid http(s)/discord URL (received: ${String(cfg.url)}).`);
      }
      button.setURL(String(cfg.url).trim());
    } else if (isPremium) {
      if (!cfg.skuId) {
        throw new Error("[ComponentsV2Builder] Premium buttons require a valid skuId.");
      }
      button.setSKUId(String(cfg.skuId));
    } else {
      const id = cfg.customId ?? cfg.id ?? helpers_js_1.generateCustomId("btn");
      button.setCustomId(String(id));
    }

    if (cfg.disabled !== undefined) {
      button.setDisabled(Boolean(cfg.disabled));
    }

    return button;
  }

  #normalizeTextInput(content: any, options: any = {}) {
    if (content instanceof discord_js_1.TextDisplayBuilder) {
      return content.data?.content ?? "";
    }
    if (Array.isArray(content)) {
      const lines = content
        .filter((line: any) => line !== false && line !== null && line !== undefined)
        .map((line: any) => (line instanceof discord_js_1.TextDisplayBuilder ? line.data?.content ?? "" : String(line)))
        .filter((line: any) => line.trim().length > 0);
      return lines.join(options.joinWith ?? "\n");
    }
    return content;
  }

  /**
   * Sets or clears the accent color of the active container.
   */
  setColor(color: ColorResolvable): this {
    if (color === null) {
      this.#activeContainerEntry.builder.clearAccentColor();
      return this;
    }
    const resolved = helpers_js_1.resolveAccentColor(color);
    if (resolved !== null) {
      this.#activeContainerEntry.builder.setAccentColor(resolved);
    }
    return this;
  }

  /**
   * Alias of `setColor(color)`.
   */
  setAccentColor(color: ColorResolvable): this {
    return this.setColor(color);
  }

  /**
   * Sets whether the active container is marked as a spoiler.
   */
  setSpoiler(spoiler: boolean = true): this {
    this.#activeContainerEntry.builder.setSpoiler(Boolean(spoiler));
    return this;
  }

  /**
   * Starts a new ContainerBuilder (switching placement back to `"inside"`).
   */
  addContainer(options: ComponentsV2BuilderOptions = {}): this {
    this.#flushPendingRow();
    const nextEntry = this.#createContainerEntry(options);
    if (
      !this.#activeContainerEntry.hasContent &&
      !this.#activeContainerEntry.attached &&
      this.#topLevel.length === 0
    ) {
      this.#activeContainerEntry = nextEntry;
    } else {
      this.#activeContainerEntry = nextEntry;
      this.#ensureContainerAttached(nextEntry);
    }
    this.#placement = "inside";
    this.#lastKindByTarget.inside = null;
    return this;
  }

  /**
   * Switches component placement outside the container (top-level message components).
   */
  outside(): this {
    this.#flushPendingRow();
    this.#placement = "outside";
    return this;
  }

  /**
   * Switches component placement back inside the active container (or creates one if `options.new` is true).
   */
  inside(options: ComponentsV2BuilderOptions & { new?: boolean; newContainer?: boolean } = {}): this {
    this.#flushPendingRow();
    if (options?.new || options?.newContainer) {
      return this.addContainer(options);
    }
    this.#placement = "inside";
    if (options && (options.color !== undefined || options.accentColor !== undefined)) {
      this.setColor(options.color !== undefined ? options.color : options.accentColor);
    }
    if (options?.spoiler !== undefined) {
      this.setSpoiler(options.spoiler);
    }
    return this;
  }

  /**
   * Adds a TextDisplay component. Pass `{ ignoreEmpty: true }` to skip empty/whitespace text safely.
   */
  addText(content: string | TextDisplayBuilder | Array<string | TextDisplayBuilder | false | null | undefined>, options: V2TextOptions = {}): this {
    if (content instanceof discord_js_1.TextDisplayBuilder) {
      this.#appendComponent(content, "text");
      return this;
    }

    const normalized = this.#normalizeTextInput(content, options);
    if (!helpers_js_1.validateTextContent(normalized, options)) {
      return this;
    }

    const finalText = options.maxLength ? helpers_js_1.clipText(normalized, options.maxLength) : String(normalized);
    if (!helpers_js_1.validateTextContent(finalText, options)) {
      return this;
    }

    const textComponent = new discord_js_1.TextDisplayBuilder().setContent(finalText);
    this.#appendComponent(textComponent, "text");
    return this;
  }

  /**
   * Adds formatted key/value rows (`> **Label:** value`), filtering falsy/empty rows automatically.
   */
  addFields(rows: Array<V2FieldRow | false | null | undefined>, options: V2FieldsOptions = {}): this {
    const formatted = text_js_1.V2Text.fields(rows, options);
    if (!formatted) return this;
    return this.addText(formatted, options);
  }

  /**
   * Adds an independent section block (`**Heading**\n> **Label:** value`) with optional divider before it.
   */
  addSectionBlock(heading: string, rows: Array<V2FieldRow | false | null | undefined>, options: V2SectionBlockOptions = {}): this {
    const formatted = text_js_1.V2Text.sectionBlock(heading, rows, options);
    if (!formatted) return this;

    const targetHasContent =
      this.#placement === "outside"
        ? this.#topLevel.some((e: any) => e.kind !== "container")
        : this.#activeContainerEntry.hasContent;

    const wantsSeparator = options.separator !== false;
    const lastKind = this.#lastKindByTarget[this.#placement];
    if (targetHasContent && wantsSeparator && lastKind !== "separator") {
      const spacing = typeof options.separator === "string" ? options.separator : "small";
      this.addSeparator(spacing, true);
    }

    return this.addText(formatted, options);
  }

  /**
   * Adds a blockquote TextDisplay block.
   */
  addQuote(text: string, options: V2QuoteOptions = {}): this {
    if (options.ignoreEmpty && (text === undefined || text === null || String(text).trim() === "")) {
      return this;
    }
    const quoted = text_js_1.V2Text.quote(text, options.maxLength, options.fallback);
    if (!quoted) return this;
    return this.addText(quoted, options);
  }

  /**
   * Adds text while protecting against Discord V2 text length limits (`overflow: "file" | "clip" | "split"`).
   */
  addSmartText(text: string, options: V2SmartTextOptions = {}): this {
    const raw = String(text ?? "");
    if (raw.trim().length === 0) {
      if (options.ignoreEmpty) return this;
      helpers_js_1.validateTextContent(raw, options);
    }

    const budgetLeft = this.remainingChars;
    const hardLimit = options.maxLength ?? helpers_js_1.SAFE_V2_TEXT_LENGTH;
    const effectiveLimit = Math.max(0, Math.min(hardLimit, budgetLeft));

    const candidate = options.codeBlock ? `\`\`\`${options.codeBlock}\n${raw}\n\`\`\`` : raw;
    if (candidate.length <= effectiveLimit && effectiveLimit > 0) {
      return this.addText(candidate);
    }

    const overflow = options.overflow || "file";

    if (overflow === "clip") {
      if (effectiveLimit <= 0) return this;
      const clipped = helpers_js_1.clipText(raw, effectiveLimit);
      return this.addText(clipped, { ignoreEmpty: true });
    }

    if (overflow === "split") {
      const chunkSize = Math.min(options.chunkSize ?? 1900, helpers_js_1.SAFE_V2_TEXT_LENGTH);
      const chunks = splitTextIntoChunks(raw, chunkSize);
      const overflowChunks = [];

      for (const chunk of chunks) {
        const canFitChars = this.remainingChars;
        const canFitComponents = this.remainingComponents;
        if (chunk.length <= canFitChars && canFitComponents >= 2) {
          this.addText(chunk);
        } else {
          overflowChunks.push(chunk);
        }
      }

      if (overflowChunks.length > 0) {
        const leftover = overflowChunks.join("\n\n");
        if (options.fallbackToFile !== false) {
          this.addFile(Buffer.from(raw, "utf8"), {
            name: options.filename || "output.txt",
            description: options.fileDescription,
            spoiler: options.spoiler,
          });
        } else if (this.remainingChars > 10) {
          this.addText(helpers_js_1.clipText(leftover, this.remainingChars), { ignoreEmpty: true });
        }
      }
      return this;
    }

    // overflow === "file"
    const filename = options.filename || "output.txt";
    const notice = options.overflowNotice ?? `-# Contenido completo adjunto en \`${sanitizeAttachmentName(filename, "output.txt")}\`.`;

    if (options.preview !== false) {
      const codePrefix = options.codeBlock ? `\`\`\`${options.codeBlock}\n` : "";
      const codeSuffix = options.codeBlock ? "\n```" : "";
      const overhead = codePrefix.length + codeSuffix.length + (notice ? notice.length + 2 : 0);
      const maxPreviewLen = Math.min(options.previewLimit ?? 600, Math.max(0, effectiveLimit - overhead));

      if (maxPreviewLen >= 40) {
        const clippedPreview = helpers_js_1.clipText(raw, maxPreviewLen);
        const body = `${codePrefix}${clippedPreview}${codeSuffix}${notice ? `\n${notice}` : ""}`;
        this.addText(body, { ignoreEmpty: true });
      } else if (notice && notice.length <= effectiveLimit) {
        this.addText(notice, { ignoreEmpty: true });
      }
    }

    return this.addFile(Buffer.from(raw, "utf8"), {
      name: filename,
      description: options.fileDescription,
      spoiler: options.spoiler,
    });
  }

  #normalizeSectionTextBuilders(texts: any, options: any = {}) {
    const textBuilders = [];
    if (Array.isArray(texts) && texts.some((item: any) => item instanceof discord_js_1.TextDisplayBuilder)) {
      for (const item of texts) {
        if (!item) continue;
        if (item instanceof discord_js_1.TextDisplayBuilder) {
          textBuilders.push(item);
        } else {
          const str = String(item).trim();
          if (str) textBuilders.push(new discord_js_1.TextDisplayBuilder().setContent(str));
        }
      }
    } else {
      const normalized = this.#normalizeTextInput(texts, options);
      if (!helpers_js_1.validateTextContent(normalized, options)) {
        return null;
      }
      const finalText = options.maxLength ? helpers_js_1.clipText(normalized, options.maxLength) : String(normalized);
      textBuilders.push(new discord_js_1.TextDisplayBuilder().setContent(finalText));
    }

    if (textBuilders.length === 0) {
      if (options.ignoreEmpty) return null;
      throw new Error("[ComponentsV2Builder] Section requires at least one non-empty text display.");
    }

    if (textBuilders.length > 3) {
      const merged = textBuilders.map((tb: any) => tb.data?.content || "").filter(Boolean).join("\n");
      textBuilders.length = 0;
      textBuilders.push(new discord_js_1.TextDisplayBuilder().setContent(merged));
    }

    return textBuilders;
  }

  /**
   * Adds a Section (1-3 TextDisplay components paired with a Thumbnail, Button, or OverflowMenu accessory).
   * Falls back to `addText` automatically when no valid accessory is supplied (unless `fallbackToText: false`).
   */
  addSection(texts: string | TextDisplayBuilder | Array<string | TextDisplayBuilder | false | null | undefined>, accessoryOrOptions: ThumbnailBuilder | ButtonBuilder | V2OverflowMenuBuilder | V2SectionOptions | { toJSON(): any } = {}): this {
    let options = {};
    let thumbnailAccessory = null;
    let buttonAccessory = null;
    let overflowBuilder = null;

    if (accessoryOrOptions instanceof discord_js_1.ThumbnailBuilder) {
      thumbnailAccessory = accessoryOrOptions;
    } else if (accessoryOrOptions instanceof discord_js_1.ButtonBuilder) {
      buttonAccessory = accessoryOrOptions;
    } else if (this.#isOverflowInput(accessoryOrOptions)) {
      overflowBuilder = this.#resolveOverflowInput(accessoryOrOptions);
    } else if (accessoryOrOptions && typeof accessoryOrOptions === "object") {
      options = accessoryOrOptions;
      if (options.thumbnail instanceof discord_js_1.ThumbnailBuilder) {
        thumbnailAccessory = options.thumbnail;
      } else if (options.thumbnail) {
        const thumbCfg = typeof options.thumbnail === "string" ? { url: options.thumbnail } : options.thumbnail;
        if (thumbCfg && helpers_js_1.isValidMediaUrl(thumbCfg.url)) {
          thumbnailAccessory = new discord_js_1.ThumbnailBuilder().setURL(thumbCfg.url.trim());
          const desc = thumbCfg.description ?? options.thumbnailDescription;
          if (desc) thumbnailAccessory.setDescription(String(desc));
          const spoiler = thumbCfg.spoiler ?? options.thumbnailSpoiler;
          if (spoiler !== undefined) thumbnailAccessory.setSpoiler(Boolean(spoiler));
          const rawSize = thumbCfg.size ?? options.thumbnailSize;
          if (rawSize !== undefined && rawSize !== null) {
            const resolvedSize = helpers_js_1.resolveThumbnailSize(rawSize);
            if (resolvedSize !== null) {
              if (typeof thumbnailAccessory.setSize === "function") {
                thumbnailAccessory.setSize(resolvedSize);
              } else {
                thumbnailAccessory.data.size = resolvedSize;
              }
            }
          }
        }
      }

      if (!thumbnailAccessory && options.button) {
        buttonAccessory = this.#createButton(options.button);
      }

      if (options.overflow !== undefined && options.overflow !== null) {
        overflowBuilder = this.#resolveOverflowInput(options.overflow, options);
      }
    }

    const textBuilders = this.#normalizeSectionTextBuilders(texts, options);
    if (!textBuilders) return this;

    if (overflowBuilder) {
      const descriptor = {
        textBuilders,
        overflowBuilder,
        fallbackConfig: options.overflowFallback === undefined ? "select" : options.overflowFallback,
        fallbackPlaceholder: options.overflowPlaceholder ?? options.placeholder,
        thumbnailAccessory,
        buttonAccessory,
      };
      this.#appendComponent(descriptor, "overflowSection");
      return this;
    }

    if (!thumbnailAccessory && !buttonAccessory) {
      if (options.fallbackToText !== false) {
        for (const tb of textBuilders) {
          this.#appendComponent(tb, "text");
        }
        return this;
      }
      throw new Error("[ComponentsV2Builder] Section requires a valid thumbnail URL, button, or overflow accessory.");
    }

    const section = new discord_js_1.SectionBuilder().addTextDisplayComponents(...textBuilders);
    if (thumbnailAccessory) {
      section.setThumbnailAccessory(thumbnailAccessory);
    } else if (buttonAccessory) {
      section.setButtonAccessory(buttonAccessory);
    }

    this.#appendComponent(section, "section");
    return this;
  }

  /**
   * Starts a fluent Section paired with an OverflowMenu (`type: 25`), returning an `OverflowMenuProxy`
   * whose `.end()` returns back to this `ComponentsV2Builder`.
   */
  addOverflowSection(texts: string | TextDisplayBuilder | Array<string | TextDisplayBuilder | false | null | undefined>, options: V2OverflowSectionOptions = {}): OverflowMenuProxy {
    const textBuilders = this.#normalizeSectionTextBuilders(texts, options);
    const menu = new overflow_js_1.V2OverflowMenuBuilder({
      id: options.id,
      customId: options.customId,
      disabled: options.disabled,
      placeholder: options.overflowPlaceholder ?? options.placeholder,
    });

    if (textBuilders) {
      this.#appendComponent(
        {
          textBuilders,
          overflowBuilder: menu,
          fallbackConfig: options.overflowFallback === undefined ? "select" : options.overflowFallback,
          fallbackPlaceholder: options.overflowPlaceholder ?? options.placeholder,
          thumbnailAccessory: null,
          buttonAccessory: null,
        },
        "overflowSection"
      );
    }

    return new overflow_js_1.OverflowMenuProxy(this, menu);
  }

  /**
   * Adds a Collapsible (`type: 24`) component inside the active container or at top level.
   * Calling with no arguments returns a fluent `CollapsibleProxy` whose `.end()` returns here.
   */
  addCollapsible(itemsOrCallbackOrBuilder?: | V2CollapsibleBuilder | Array<V2CollapsibleItemBuilder | V2CollapsibleItemOptions | { toJSON(): any } | false | null | undefined> | ((collapsible: V2CollapsibleBuilder) => unknown) | { toJSON(): any }, options: { id?: number } = {}): this {
    if (this.#disallowCollapsible) {
      throw new RangeError("[ComponentsV2Builder] A Collapsible cannot be placed inside another Collapsible.");
    }

    const subBuilderFactory = () => {
      const sub = new ComponentsV2Builder({
        safeMentions: this.#defaultSafeMentions,
        disallowCollapsible: true,
      });
      sub.outside();
      return sub;
    };
    const onFiles = (files: any) => {
      this.#files.push(...files);
    };

    if (itemsOrCallbackOrBuilder === undefined) {
      const collapsible = new collapsible_js_1.V2CollapsibleBuilder({
        id: options.id,
        subBuilderFactory,
        onFiles,
      });
      this.#appendComponent(collapsible, "collapsible");
      return new collapsible_js_1.CollapsibleProxy(this, collapsible);
    }

    let collapsible;
    if (itemsOrCallbackOrBuilder instanceof collapsible_js_1.V2CollapsibleBuilder) {
      collapsible = itemsOrCallbackOrBuilder;
    } else if (typeof itemsOrCallbackOrBuilder === "function") {
      collapsible = new collapsible_js_1.V2CollapsibleBuilder({
        id: options.id,
        subBuilderFactory,
        onFiles,
      });
      itemsOrCallbackOrBuilder(collapsible);
    } else if (Array.isArray(itemsOrCallbackOrBuilder)) {
      collapsible = new collapsible_js_1.V2CollapsibleBuilder({
        id: options.id,
        items: itemsOrCallbackOrBuilder,
        subBuilderFactory,
        onFiles,
      });
    } else if (
      (typeof discord_js_1.CollapsibleBuilder === "function" &&
        itemsOrCallbackOrBuilder instanceof discord_js_1.CollapsibleBuilder) ||
      typeof itemsOrCallbackOrBuilder?.toJSON === "function"
    ) {
      collapsible = collapsible_js_1.V2CollapsibleBuilder.from(itemsOrCallbackOrBuilder, {
        subBuilderFactory,
        onFiles,
      });
    } else {
      throw new TypeError("[ComponentsV2Builder] Invalid argument passed to addCollapsible().");
    }

    this.#appendComponent(collapsible, "collapsible");
    return this;
  }

  /**
   * Adds a MediaGallery component (`http://`, `https://`, or `attachment://` URLs).
   */
  addGallery(itemsOrUrl: V2GalleryInput, options: V2GalleryOptions = {}): this {
    if (itemsOrUrl instanceof discord_js_1.MediaGalleryBuilder) {
      this.#appendComponent(itemsOrUrl, "gallery");
      return this;
    }

    const rawList = Array.isArray(itemsOrUrl) ? itemsOrUrl : [itemsOrUrl];
    const validItems = [];

    for (const entry of rawList) {
      if (!entry) {
        if (options.ignoreEmpty || options.ignoreInvalid) continue;
        if (!Array.isArray(itemsOrUrl)) {
          throw new Error("[ComponentsV2Builder] Invalid or empty media URL for MediaGallery.");
        }
        continue;
      }

      if (entry instanceof discord_js_1.MediaGalleryItemBuilder) {
        validItems.push(entry);
        continue;
      }

      const cfg = typeof entry === "string" ? { url: entry } : entry;
      const url = cfg?.url;
      if (!helpers_js_1.isValidMediaUrl(url)) {
        if (options.ignoreInvalid) continue;
        throw new Error(`[ComponentsV2Builder] Invalid media URL for MediaGallery: ${String(url)}`);
      }

      const item = new discord_js_1.MediaGalleryItemBuilder().setURL(url.trim());
      const desc = cfg.description ?? options.description;
      if (desc) item.setDescription(String(desc));
      const spoiler = cfg.spoiler ?? options.spoiler;
      if (spoiler !== undefined) item.setSpoiler(Boolean(spoiler));
      validItems.push(item);
    }

    if (validItems.length === 0) {
      if (options.ignoreEmpty || options.ignoreInvalid) return this;
      throw new Error("[ComponentsV2Builder] MediaGallery requires at least one valid media item.");
    }

    if (validItems.length > 10 && !options.autoSplit) {
      throw new Error("[ComponentsV2Builder] A MediaGallery cannot contain more than 10 items.");
    }

    for (let i = 0; i < validItems.length; i += 10) {
      const slice = validItems.slice(i, i + 10);
      const gallery = new discord_js_1.MediaGalleryBuilder().addItems(...slice);
      this.#appendComponent(gallery, "gallery");
    }
    return this;
  }

  /**
   * Attaches an AttachmentBuilder without emitting a File component (useful for `attachment://` galleries/thumbnails).
   */
  addAttachment(source: Buffer | Uint8Array | string | AttachmentBuilder, options: V2AttachmentOptions = {}): this {
    if (source instanceof discord_js_1.AttachmentBuilder) {
      if (options.name) source.setName(sanitizeAttachmentName(options.name));
      if (options.description) source.setDescription(String(options.description));
      this.#files.push(source);
      return this;
    }

    const defaultName = typeof source === "string" ? path_1.basename(source) : "file.bin";
    const filename = sanitizeAttachmentName(options.name || defaultName);
    const attachmentOptions = { name: filename };
    if (options.description) attachmentOptions.description = String(options.description);

    const attachment = new discord_js_1.AttachmentBuilder(source, attachmentOptions);
    this.#files.push(attachment);
    return this;
  }

  /**
   * Adds a File component and automatically registers its AttachmentBuilder in `files`.
   * If `source` is already an `attachment://...` URL, adds only the File component.
   */
  addFile(source: Buffer | Uint8Array | string | AttachmentBuilder | FileBuilder, options: V2FileOptions = {}): this {
    if (source instanceof discord_js_1.FileBuilder) {
      this.#appendComponent(source, "file");
      return this;
    }

    let attachmentUrl;
    if (typeof source === "string" && /^attachment:\/\/[^\s/]+$/i.test(source.trim())) {
      attachmentUrl = source.trim();
      if (options.attachment) {
        this.addAttachment(options.attachment, options);
      }
    } else if (source instanceof discord_js_1.AttachmentBuilder) {
      const name = sanitizeAttachmentName(options.name || source.name || "file.bin");
      if (!source.name) source.setName(name);
      this.addAttachment(source, { ...options, name });
      attachmentUrl = `attachment://${source.name}`;
    } else {
      const defaultName = typeof source === "string" ? path_1.basename(source) : "file.bin";
      const name = sanitizeAttachmentName(options.name || defaultName);
      this.addAttachment(source, { ...options, name });
      attachmentUrl = `attachment://${name}`;
    }

    const fileBuilder = new discord_js_1.FileBuilder().setURL(attachmentUrl);
    if (options.spoiler !== undefined) {
      fileBuilder.setSpoiler(Boolean(options.spoiler));
    }
    this.#appendComponent(fileBuilder, "file");
    return this;
  }

  /**
   * Adds a visual separator or empty spacer (`divider: false`).
   */
  addSeparator(spacing: SeparatorSpacingResolvable | { spacing?: SeparatorSpacingResolvable; divider?: boolean } = "small", divider: boolean = true): this {
    let spacingArg = spacing;
    let dividerArg = divider;

    if (spacing && typeof spacing === "object") {
      spacingArg = spacing.spacing ?? "small";
      dividerArg = spacing.divider !== undefined ? Boolean(spacing.divider) : true;
    }

    const size =
      spacingArg === "large" || spacingArg === discord_js_1.SeparatorSpacingSize.Large
        ? discord_js_1.SeparatorSpacingSize.Large
        : discord_js_1.SeparatorSpacingSize.Small;

    const separator = new discord_js_1.SeparatorBuilder().setSpacing(size).setDivider(Boolean(dividerArg));
    this.#appendComponent(separator, "separator");
    return this;
  }

  /**
   * Shorthand for an invisible vertical spacer (`addSeparator(spacing, false)`).
   */
  addSpacer(spacing: SeparatorSpacingResolvable = "small"): this {
    return this.addSeparator(spacing, false);
  }

  /**
   * Adds a button to the current ActionRow (up to 5 Buttons + OverflowMenus combined).
   * Supports both an options object `{ label, customId, id, style, url, emoji, disabled }`
   * and legacy positional args `(label, customId, style, url)`.
   */
  addButton(labelOrConfig: string, customId?: string | null, style?: ButtonStyleResolvable, url?: string, extraOptions?: Partial<V2ButtonObjectOptions>): this {
    const button = this.#createButton(labelOrConfig, customId, style, url, extraOptions);
    this.#ensureActionRow();
    this.#currentRowItems.push({ kind: "button", component: button });
    return this;
  }

  /**
   * Adds an OverflowMenu (`type: 25`) inside the current ActionRow (sharing the 5-item row budget
   * with adjacent Buttons per official Discord spec).
   */
  addOverflowMenu(menuOrCallbackOrConfig: V2OverflowMenuBuilder | V2OverflowMenuOptions | ((menu: OverflowMenuProxy) => unknown) | { toJSON(): any }, options: V2OverflowRowOptions = {}): this {
    const overflowBuilder = this.#resolveOverflowInput(menuOrCallbackOrConfig, options);
    this.#ensureActionRow();
    this.#currentRowItems.push({
      kind: "overflow",
      overflowBuilder,
      fallbackConfig: options.overflowFallback === undefined ? "select" : options.overflowFallback,
      fallbackPlaceholder: options.overflowPlaceholder ?? options.placeholder,
    });
    return this;
  }

  /**
   * Adds a dedicated ActionRow containing up to 5 Buttons and/or OverflowMenus combined
   * (flushes any previous open row).
   */
  addButtons(buttons: Array<V2RowElementInput | false | null | undefined>, options: { autoWrap?: boolean } & V2OverflowRowOptions = {}): this {
    this.#flushPendingRow();
    const list = (Array.isArray(buttons) ? buttons : []).filter(Boolean);
    if (list.length === 0) return this;

    if (!options.autoWrap) {
      helpers_js_1.validateButtonCount(list.length);
    }

    for (let i = 0; i < list.length; i += 5) {
      const chunk = list.slice(i, i + 5);
      const rowItems = [];
      let hasOverflow = false;

      for (const item of chunk) {
        if (this.#isOverflowInput(item)) {
          hasOverflow = true;
          rowItems.push({
            kind: "overflow",
            overflowBuilder: this.#resolveOverflowInput(item, options),
            fallbackConfig:
              item.overflowFallback !== undefined
                ? item.overflowFallback
                : options.overflowFallback === undefined
                ? "select"
                : options.overflowFallback,
            fallbackPlaceholder: item.overflowPlaceholder ?? options.overflowPlaceholder ?? item.placeholder ?? options.placeholder,
          });
        } else if (Array.isArray(item)) {
          rowItems.push({ kind: "button", component: this.#createButton(item[0], item[1], item[2], item[3], item[4]) });
        } else {
          rowItems.push({ kind: "button", component: this.#createButton(item) });
        }
      }

      if (hasOverflow) {
        this.#appendDirect({ items: rowItems }, "mixedActionRow", this.#placement);
      } else {
        const row = new discord_js_1.ActionRowBuilder();
        for (const entry of rowItems) row.addComponents(entry.component);
        this.#appendDirect(row, "actionRow", this.#placement);
      }
    }

    return this;
  }

  /**
   * Alias of `addButtons(buttons, options)` for explicit ActionRow ergonomics.
   */
  addButtonsRow(buttons: Array<V2RowElementInput | false | null | undefined>, options: { autoWrap?: boolean } & V2OverflowRowOptions = {}): this {
    return this.addButtons(buttons, options);
  }

  /**
   * Starts a legacy chained StringSelectMenu (`SelectMenuProxy`) OR adds a full select menu
   * when passed an options object `{ customId, type, placeholder, options, ... }`.
   */
  addSelectMenu(customIdOrConfig: string, placeholder: string = "Select an option"): SelectMenuProxy {
    if (customIdOrConfig && typeof customIdOrConfig === "object") {
      return this.addSelectRow(customIdOrConfig);
    }

    this.#flushPendingRow();
    const select = new discord_js_1.StringSelectMenuBuilder()
      .setCustomId(String(customIdOrConfig || helpers_js_1.generateCustomId("select")))
      .setPlaceholder(String(placeholder));

    const row = new discord_js_1.ActionRowBuilder().addComponents(select);
    this.#appendDirect(row, "actionRow", this.#placement);
    return new SelectMenuProxy(this, select);
  }

  /**
   * Adds an ActionRow containing any Discord select menu (`string`, `user`, `role`, `channel`, `mentionable`).
   */
  addSelectRow(config: V2SelectMenuConfig = {}): this {
    this.#flushPendingRow();
    const type = SELECT_TYPE_MAP[String(config.type || "string").toLowerCase()] || "string";
    const customId = String(config.customId ?? config.id ?? helpers_js_1.generateCustomId("select"));

    let menu;
    switch (type) {
      case "user":
        menu = new discord_js_1.UserSelectMenuBuilder();
        if (Array.isArray(config.defaultUsers) && config.defaultUsers.length > 0) {
          menu.setDefaultUsers(config.defaultUsers);
        } else if (Array.isArray(config.defaultValues) && config.defaultValues.length > 0) {
          menu.setDefaultUsers(config.defaultValues);
        }
        break;

      case "role":
        menu = new discord_js_1.RoleSelectMenuBuilder();
        if (Array.isArray(config.defaultRoles) && config.defaultRoles.length > 0) {
          menu.setDefaultRoles(config.defaultRoles);
        } else if (Array.isArray(config.defaultValues) && config.defaultValues.length > 0) {
          menu.setDefaultRoles(config.defaultValues);
        }
        break;

      case "channel":
        menu = new discord_js_1.ChannelSelectMenuBuilder();
        if (Array.isArray(config.channelTypes) && config.channelTypes.length > 0) {
          menu.setChannelTypes(config.channelTypes);
        }
        if (Array.isArray(config.defaultChannels) && config.defaultChannels.length > 0) {
          menu.setDefaultChannels(config.defaultChannels);
        } else if (Array.isArray(config.defaultValues) && config.defaultValues.length > 0) {
          menu.setDefaultChannels(config.defaultValues);
        }
        break;

      case "mentionable":
        menu = new discord_js_1.MentionableSelectMenuBuilder();
        if (Array.isArray(config.defaultValues) && config.defaultValues.length > 0) {
          menu.setDefaultValues(config.defaultValues);
        } else {
          if (Array.isArray(config.defaultUsers) && config.defaultUsers.length > 0) {
            menu.addDefaultUsers(config.defaultUsers);
          }
          if (Array.isArray(config.defaultRoles) && config.defaultRoles.length > 0) {
            menu.addDefaultRoles(config.defaultRoles);
          }
        }
        break;

      case "string":
      default: {
        menu = new discord_js_1.StringSelectMenuBuilder();
        const proxy = new SelectMenuProxy(this, menu);
        if (Array.isArray(config.options) && config.options.length > 0) {
          proxy.addOptions(config.options);
        }
        break;
      }
    }

    menu.setCustomId(customId);
    if (config.placeholder) menu.setPlaceholder(String(config.placeholder));
    if (config.minValues !== undefined) menu.setMinValues(Number(config.minValues));
    if (config.maxValues !== undefined) menu.setMaxValues(Number(config.maxValues));
    if (config.disabled !== undefined) menu.setDisabled(Boolean(config.disabled));

    const row = new discord_js_1.ActionRowBuilder().addComponents(menu);
    this.#appendDirect(row, "actionRow", this.#placement);
    return this;
  }

  addUserSelectMenu(configOrCustomId: string | Omit<V2SelectMenuConfig, "type">, options: Omit<V2SelectMenuConfig, "type" | "customId"> = {}): this {
    const cfg = typeof configOrCustomId === "string" ? { ...options, customId: configOrCustomId } : { ...configOrCustomId };
    return this.addSelectRow({ ...cfg, type: "user" });
  }

  addRoleSelectMenu(configOrCustomId: string | Omit<V2SelectMenuConfig, "type">, options: Omit<V2SelectMenuConfig, "type" | "customId"> = {}): this {
    const cfg = typeof configOrCustomId === "string" ? { ...options, customId: configOrCustomId } : { ...configOrCustomId };
    return this.addSelectRow({ ...cfg, type: "role" });
  }

  addChannelSelectMenu(configOrCustomId: string | Omit<V2SelectMenuConfig, "type">, options: Omit<V2SelectMenuConfig, "type" | "customId"> = {}): this {
    const cfg = typeof configOrCustomId === "string" ? { ...options, customId: configOrCustomId } : { ...configOrCustomId };
    return this.addSelectRow({ ...cfg, type: "channel" });
  }

  addMentionableSelectMenu(configOrCustomId: string | Omit<V2SelectMenuConfig, "type">, options: Omit<V2SelectMenuConfig, "type" | "customId"> = {}): this {
    const cfg = typeof configOrCustomId === "string" ? { ...options, customId: configOrCustomId } : { ...configOrCustomId };
    return this.addSelectRow({ ...cfg, type: "mentionable" });
  }

  /**
   * Adds a raw discord.js component builder respecting the current container/outside placement.
   */
  addComponent(component: TopLevelV2Component | V2CollapsibleBuilder | { toJSON(): any }): this {
    if (!component) return this;
    this.#flushPendingRow();

    if (component instanceof discord_js_1.ContainerBuilder) {
      this.#topLevel.push({ kind: "container", builder: component, hasContent: true, attached: true });
      return this;
    }

    const type = component?.data?.type;
    if (component instanceof discord_js_1.TextDisplayBuilder || type === (discord_js_1.ComponentType?.TextDisplay ?? 10)) {
      this.#appendDirect(component, "text", this.#placement);
    } else if (component instanceof discord_js_1.SeparatorBuilder || type === (discord_js_1.ComponentType?.Separator ?? 14)) {
      this.#appendDirect(component, "separator", this.#placement);
    } else if (component instanceof discord_js_1.SectionBuilder || type === (discord_js_1.ComponentType?.Section ?? 9)) {
      this.#appendDirect(component, "section", this.#placement);
    } else if (component instanceof discord_js_1.MediaGalleryBuilder || type === (discord_js_1.ComponentType?.MediaGallery ?? 12)) {
      this.#appendDirect(component, "gallery", this.#placement);
    } else if (component instanceof discord_js_1.FileBuilder || type === (discord_js_1.ComponentType?.File ?? 13)) {
      this.#appendDirect(component, "file", this.#placement);
    } else if (
      component instanceof collapsible_js_1.V2CollapsibleBuilder ||
      (typeof discord_js_1.CollapsibleBuilder === "function" && component instanceof discord_js_1.CollapsibleBuilder) ||
      type === helpers_js_1.COLLAPSIBLE_TYPE
    ) {
      if (this.#disallowCollapsible) {
        throw new RangeError("[ComponentsV2Builder] A Collapsible cannot be placed inside another Collapsible.");
      }
      const wrapped =
        component instanceof collapsible_js_1.V2CollapsibleBuilder
          ? component
          : collapsible_js_1.V2CollapsibleBuilder.from(component);
      this.#appendDirect(wrapped, "collapsible", this.#placement);
    } else if (component instanceof discord_js_1.ActionRowBuilder || type === (discord_js_1.ComponentType?.ActionRow ?? 1)) {
      this.#appendDirect(component, "actionRow", this.#placement);
    } else {
      this.#topLevel.push({ kind: "outside", component });
    }
    return this;
  }

  /**
   * Total character count across all TextDisplay components added so far.
   */
  get textLength() {
    return helpers_js_1.countTextLength(this.#snapshotComponents());
  }

  /**
   * Remaining characters before reaching Discord's 4,000-char V2 text display limit.
   */
  get remainingChars() {
    return Math.max(0, helpers_js_1.MAX_V2_TEXT_LENGTH - this.textLength);
  }

  /**
   * Total component count (including nested Container, Section, ActionRow, and MediaGallery items).
   */
  get componentCount() {
    return helpers_js_1.countComponents(this.#snapshotComponents());
  }

  /**
   * Remaining component budget before reaching Discord's 40-component V2 limit.
   */
  get remainingComponents() {
    return Math.max(0, helpers_js_1.MAX_V2_COMPONENTS - this.componentCount);
  }

  /**
   * Shallow copy of all AttachmentBuilders registered via `.addFile()` or `.addAttachment()`.
   */
  get files() {
    return [...this.#files];
  }

  #nodeContainsOverflow(node: any) {
    if (!node || typeof node !== "object") return false;
    const raw = typeof node.toJSON === "function" ? (() => { try { return node.toJSON({ validate: false }); } catch { return null; } })() : node.data ?? node;
    if (!raw || typeof raw !== "object") return false;
    if (raw.type === helpers_js_1.OVERFLOW_MENU_TYPE) return true;
    if (raw.accessory && this.#nodeContainsOverflow(raw.accessory)) return true;
    if (Array.isArray(raw.components) && raw.components.some((c: any) => this.#nodeContainsOverflow(c))) return true;
    if (Array.isArray(raw.items) && raw.items.some((it: any) => Array.isArray(it?.components) && it.components.some((c: any) => this.#nodeContainsOverflow(c)))) {
      return true;
    }
    return false;
  }

  get hasOverflowMenu() {
    for (const entry of this.#topLevel) {
      if (entry.kind === "outsideOverflowSection" || entry.kind === "outsideMixedActionRow") return true;
      if (entry.kind === "outsideCollapsible" && this.#nodeContainsOverflow(entry.collapsible)) return true;
      if (entry.kind === "container") {
        if (entry.hasOverflow) return true;
        if (entry.hasCollapsible && Array.isArray(entry.items)) {
          if (entry.items.some((it: any) => it.kind === "collapsible" && this.#nodeContainsOverflow(it.component))) return true;
        }
      }
    }
    if (this.#currentRowItems.some((it: any) => it.kind === "overflow")) return true;
    return false;
  }

  #canAnyOverflowFallback() {
    for (const entry of this.#topLevel) {
      if (entry.kind === "outsideOverflowSection") {
        if (entry.descriptor.fallbackConfig !== false && entry.descriptor.fallbackConfig !== "none") {
          return true;
        }
      }
      if (entry.kind === "outsideMixedActionRow") {
        if (
          entry.descriptor.items.some(
            (it: any) => it.kind === "overflow" && it.fallbackConfig !== false && it.fallbackConfig !== "none"
          )
        ) {
          return true;
        }
      }
      if (entry.kind === "container" && entry.hasOverflow && Array.isArray(entry.items)) {
        for (const item of entry.items) {
          if (
            item.kind === "overflowSection" &&
            item.descriptor.fallbackConfig !== false &&
            item.descriptor.fallbackConfig !== "none"
          ) {
            return true;
          }
          if (
            item.kind === "mixedActionRow" &&
            item.descriptor.items.some(
              (it: any) => it.kind === "overflow" && it.fallbackConfig !== false && it.fallbackConfig !== "none"
            )
          ) {
            return true;
          }
        }
      }
    }
    return false;
  }

  #resolveUseFallback(buildOptions: any = {}) {
    if (buildOptions.forceNativeOverflow) return false;
    if (buildOptions.forceOverflowFallback) return true;
    return !V2Adaptive_js_1.V2Adaptive.isOverflowAvailable();
  }

  #buildMixedActionRowFallback(descriptor: any, validate: any = true) {
    const out = [];
    let pendingButtons = [];
    const flushButtons = () => {
      for (let i = 0; i < pendingButtons.length; i += 5) {
        out.push({
          kind: "actionRow",
          component: new discord_js_1.ActionRowBuilder().addComponents(...pendingButtons.slice(i, i + 5)),
        });
      }
      pendingButtons = [];
    };

    for (const item of descriptor.items) {
      if (item.kind === "button") {
        pendingButtons.push(item.component);
      } else if (item.kind === "overflow") {
        flushButtons();
        if (item.fallbackConfig !== false && item.fallbackConfig !== "none") {
          const cfg =
            typeof item.fallbackConfig === "object"
              ? item.fallbackConfig
              : { mode: typeof item.fallbackConfig === "string" ? item.fallbackConfig : "select" };
          const rows = item.overflowBuilder.toFallbackComponents({
            placeholder: item.fallbackPlaceholder,
            validate,
            ...cfg,
          });
          for (const row of rows) {
            out.push({ kind: "actionRow", component: row });
          }
        }
      }
    }
    flushButtons();
    return out;
  }

  #buildMixedActionRowNative(descriptor: any, validate: any = true) {
    return {
      type: discord_js_1.ComponentType?.ActionRow ?? 1,
      components: descriptor.items.map((item: any) =>
        item.kind === "overflow"
          ? item.overflowBuilder.toJSON({ validate })
          : typeof item.component?.toJSON === "function"
          ? item.component.toJSON()
          : item.component
      ),
    };
  }

  #buildOverflowSectionFallback(descriptor: any, validate: any = true) {
    const out = [];
    if (descriptor.thumbnailAccessory || descriptor.buttonAccessory) {
      const section = new discord_js_1.SectionBuilder().addTextDisplayComponents(...descriptor.textBuilders);
      if (descriptor.thumbnailAccessory) {
        section.setThumbnailAccessory(descriptor.thumbnailAccessory);
      } else if (descriptor.buttonAccessory) {
        section.setButtonAccessory(descriptor.buttonAccessory);
      }
      out.push({ kind: "section", component: section });
    } else {
      for (const tb of descriptor.textBuilders) {
        out.push({ kind: "text", component: tb });
      }
    }

    if (descriptor.fallbackConfig !== false && descriptor.fallbackConfig !== "none") {
      const cfg =
        typeof descriptor.fallbackConfig === "object"
          ? descriptor.fallbackConfig
          : { mode: typeof descriptor.fallbackConfig === "string" ? descriptor.fallbackConfig : "select" };
      const rows = descriptor.overflowBuilder.toFallbackComponents({
        placeholder: descriptor.fallbackPlaceholder,
        validate,
        ...cfg,
      });
      for (const row of rows) {
        out.push({ kind: "actionRow", component: row });
      }
    }
    return out;
  }

  #buildOverflowSectionNative(descriptor: any, validate: any = true) {
    if (validate && HAS_NATIVE_OVERFLOW) {
      try {
        return new discord_js_1.SectionBuilder()
          .addTextDisplayComponents(...descriptor.textBuilders)
          .setOverflowMenuAccessory(descriptor.overflowBuilder.toNativeBuilder({ validate }))
          .toJSON();
      } catch {
        // Fall through to plain JSON if Shapeshift rejects custom lint test payloads.
      }
    }
    return {
      type: discord_js_1.ComponentType?.Section ?? 9,
      components: descriptor.textBuilders.map((tb: any) => tb.toJSON()),
      accessory: descriptor.overflowBuilder.toJSON({ validate }),
    };
  }

  #wrapRaw(raw: any) {
    return {
      ...raw,
      data: raw,
      toJSON() {
        return raw;
      },
    };
  }

  // Crea un ContainerBuilder preservando color de acento y spoiler del contenedor original.
  #createStyledContainer(entry: any) {
    const container = new discord_js_1.ContainerBuilder();
    if (entry.builder.data?.accent_color !== undefined && entry.builder.data?.accent_color !== null) {
      container.setAccentColor(entry.builder.data.accent_color);
    }
    if (entry.builder.data?.spoiler !== undefined) {
      container.setSpoiler(Boolean(entry.builder.data.spoiler));
    }
    return container;
  }

  // Construye un contenedor JSON crudo conservando color de acento y spoiler.
  #buildRawContainer(entry: any, components: any) {
    return {
      type: discord_js_1.ComponentType?.Container ?? 17,
      ...(entry.builder.data?.accent_color !== undefined && entry.builder.data?.accent_color !== null
        ? { accent_color: entry.builder.data.accent_color }
        : {}),
      ...(entry.builder.data?.spoiler !== undefined ? { spoiler: Boolean(entry.builder.data.spoiler) } : {}),
      components,
    };
  }

  #buildComponentsInternal(buildOptions: any = {}, includePendingRow: any = false) {
    const useFallback = this.#resolveUseFallback(buildOptions);
    const validate = buildOptions.validate !== false;
    const result = [];

    for (const entry of this.#topLevel) {
      if (entry.kind === "container") {
        if (!entry.hasContent) continue;

        if ((!entry.hasOverflow && !entry.hasCollapsible) || !Array.isArray(entry.items)) {
          result.push(entry.builder);
          continue;
        }

        if (
          !entry.hasOverflow &&
          entry.hasCollapsible &&
          HAS_NATIVE_COLLAPSIBLE &&
          !entry.items.some((it: any) => it.kind === "collapsible" && this.#nodeContainsOverflow(it.component))
        ) {
          const nativeContainer = this.#createStyledContainer(entry);
          let allNative = true;
          for (const item of entry.items) {
            if (item.kind === "collapsible") {
              const builtCollapsible = item.component.toNativeBuilder({ validate });
              if (builtCollapsible instanceof discord_js_1.CollapsibleBuilder) {
                this.#addComponentToContainer(nativeContainer, "collapsible", builtCollapsible);
              } else {
                allNative = false;
                break;
              }
            } else {
              this.#addComponentToContainer(nativeContainer, item.kind, item.component);
            }
          }
          if (allNative) {
            result.push(nativeContainer);
            continue;
          }
        }

        if (useFallback) {
          const fallbackContainer = this.#createStyledContainer(entry);

          let canStayNativeContainer = true;
          const expandedItems = [];
          for (const item of entry.items) {
            if (item.kind === "overflowSection") {
              expandedItems.push(...this.#buildOverflowSectionFallback(item.descriptor, validate));
            } else if (item.kind === "mixedActionRow") {
              expandedItems.push(...this.#buildMixedActionRowFallback(item.descriptor, validate));
            } else if (item.kind === "collapsible") {
              if (HAS_NATIVE_COLLAPSIBLE && !this.#nodeContainsOverflow(item.component)) {
                expandedItems.push({ kind: "collapsible", component: item.component.toNativeBuilder({ validate }) });
              } else {
                canStayNativeContainer = false;
                expandedItems.push(item);
              }
            } else {
              expandedItems.push(item);
            }
          }

          if (canStayNativeContainer) {
            for (const expanded of expandedItems) {
              this.#addComponentToContainer(fallbackContainer, expanded.kind, expanded.component);
            }
            result.push(fallbackContainer);
          } else {
            const rawChildren = expandedItems.map((expanded: any) => {
              if (expanded.kind === "collapsible") return expanded.component.toJSON({ validate });
              return typeof expanded.component?.toJSON === "function"
                ? expanded.component.toJSON()
                : expanded.component;
            });
            result.push(this.#wrapRaw(this.#buildRawContainer(entry, rawChildren)));
          }
          continue;
        }

        const serializedChildren = [];
        for (const item of entry.items) {
          if (item.kind === "overflowSection") {
            serializedChildren.push(this.#buildOverflowSectionNative(item.descriptor, validate));
          } else if (item.kind === "mixedActionRow") {
            serializedChildren.push(this.#buildMixedActionRowNative(item.descriptor, validate));
          } else if (item.kind === "collapsible") {
            serializedChildren.push(item.component.toJSON({ validate }));
          } else {
            serializedChildren.push(
              typeof item.component?.toJSON === "function" ? item.component.toJSON() : item.component
            );
          }
        }

        result.push(this.#wrapRaw(this.#buildRawContainer(entry, serializedChildren)));
        continue;
      }

      if (entry.kind === "outsideOverflowSection") {
        if (useFallback) {
          for (const expanded of this.#buildOverflowSectionFallback(entry.descriptor, validate)) {
            result.push(expanded.component);
          }
        } else {
          result.push(this.#wrapRaw(this.#buildOverflowSectionNative(entry.descriptor, validate)));
        }
        continue;
      }

      if (entry.kind === "outsideMixedActionRow") {
        if (useFallback) {
          for (const expanded of this.#buildMixedActionRowFallback(entry.descriptor, validate)) {
            result.push(expanded.component);
          }
        } else {
          result.push(this.#wrapRaw(this.#buildMixedActionRowNative(entry.descriptor, validate)));
        }
        continue;
      }

      if (entry.kind === "outsideCollapsible") {
        if (HAS_NATIVE_COLLAPSIBLE && !this.#nodeContainsOverflow(entry.collapsible)) {
          result.push(entry.collapsible.toNativeBuilder({ validate }));
        } else {
          result.push(this.#wrapRaw(entry.collapsible.toJSON({ validate })));
        }
        continue;
      }

      result.push(entry.component);
    }

    if (includePendingRow && this.#currentRowItems.length) {
      const hasOverflow = this.#currentRowItems.some((it: any) => it.kind === "overflow");
      if (hasOverflow) {
        if (useFallback) {
          for (const expanded of this.#buildMixedActionRowFallback({ items: this.#currentRowItems }, false)) {
            result.push(expanded.component);
          }
        } else {
          result.push(this.#wrapRaw(this.#buildMixedActionRowNative({ items: this.#currentRowItems }, false)));
        }
      } else {
        const pendingRow = new discord_js_1.ActionRowBuilder();
        for (const it of this.#currentRowItems) pendingRow.addComponents(it.component);
        result.push(pendingRow);
      }
    }

    return result;
  }

  #snapshotComponents() {
    return this.#buildComponentsInternal({ validate: false }, true);
  }

  /**
   * Builds and returns the array of top-level discord.js V2 component builders (or raw V2 wrappers
   * when native OverflowMenu `type: 25` sections are present).
   */
  build(options: V2BuildOptions = {}): TopLevelV2Component[] {
    this.#flushPendingRow();
    const result = this.#buildComponentsInternal(options, false);

    if (result.length === 0 && this.#topLevel.length === 0) {
      return [this.#activeContainerEntry.builder];
    }

    return result;
  }

  /**
   * Serializes the built top-level components into plain JSON objects.
   */
  toJSON(options: V2BuildOptions = {}): Record<string, unknown>[] {
    return this.build(options).map((comp: any) => (typeof comp?.toJSON === "function" ? comp.toJSON() : comp));
  }

  /**
   * Runs static V2 diagnostics (component/text limits, duplicate or oversized custom_ids,
   * overflow hygiene, and Game Mode animated-emoji checks).
   */
  lint(options: unknown = {}): V2LintResult {
    return linter_js_1.lintComponents(this, options);
  }

  /**
   * Builds a ready-to-send Discord message/interaction payload with `IsComponentsV2` flag,
   * optional ephemeral/notification flags, attached files, and safe `allowedMentions`.
   */
  toPayload(options: V2PayloadOptions = {}): V2BuiltPayload {
    const useFallback = this.#resolveUseFallback(options);
    const components = this.build({
      ...options,
      forceOverflowFallback: useFallback,
      forceNativeOverflow: !useFallback,
    });
    let flags = discord_js_1.MessageFlags.IsComponentsV2;

    if (options.ephemeral) {
      flags |= discord_js_1.MessageFlags.Ephemeral;
    }
    if (options.suppressNotifications && discord_js_1.MessageFlags.SuppressNotifications !== undefined) {
      flags |= discord_js_1.MessageFlags.SuppressNotifications;
    }
    if (typeof options.flags === "number" && Number.isFinite(options.flags)) {
      flags |= options.flags;
    }

    const extraFiles = Array.isArray(options.files) ? options.files.filter(Boolean) : [];
    const mergedFiles = [...this.#files, ...extraFiles];

    const payload = {
      components,
      flags,
    };

    if (mergedFiles.length > 0) {
      payload.files = mergedFiles;
    }

    const useSafeMentions = options.safeMentions !== undefined ? options.safeMentions : this.#defaultSafeMentions;
    if (options.allowedMentions !== undefined) {
      payload.allowedMentions = options.allowedMentions;
    } else if (useSafeMentions) {
      payload.allowedMentions = { parse: [], repliedUser: false };
    }

    if (this.hasOverflowMenu) {
      V2Adaptive_js_1.V2Adaptive.attachOverflowSource(payload, {
        builder: this,
        options,
        usedNativeOverflow: !useFallback,
        canFallback: this.#canAnyOverflowFallback(),
      });
    }

    return payload;
  }

  /**
   * Sends this builder through a Context, TextBasedChannel, Interaction, or custom sender function
   * with automatic `V2Adaptive` fallback when Discord rejects native `type: 25` (`50035`).
   */
  async send(target: Context | any, options: V2PayloadOptions & ContextSendOptions = {}): Promise<any> {
    return V2Adaptive_js_1.V2Adaptive.send(target, this, options);
  }

  /**
   * Edits an existing Message or Interaction reply using `V2Adaptive` fallback protection.
   */
  async edit(target: Message | any, options: V2PayloadOptions = {}): Promise<any> {
    if (!target || typeof target !== "object") {
      throw new TypeError("[ComponentsV2Builder] edit() requires a Message or Interaction target.");
    }
    return V2Adaptive_js_1.V2Adaptive.executeWithFallback(
      this,
      (payload: any) => {
        if (typeof target.editReply === "function" && (target.deferred || target.replied)) {
          return target.editReply(payload);
        }
        if (typeof target.update === "function" && !target.replied && !target.deferred) {
          return target.update(payload);
        }
        if (typeof target.edit === "function") {
          return target.edit(payload);
        }
        throw new TypeError("[ComponentsV2Builder] Target does not support edit(), editReply(), or update().");
      },
      options
    );
  }

  // =========================================================================
  // Agnostic & legacy static template factories
  // =========================================================================

  static card(options?: V2CardOptions): ComponentsV2Builder {
    return templates.createCard(options);
  }

  static imageView(options?: V2ImageViewOptions): ComponentsV2Builder {
    return templates.createImageView(options);
  }

  static list<T = unknown>(options?: V2ListOptions<T>): ComponentsV2Builder {
    return templates.createList(options);
  }

  static confirm(confirmIdOrOptions: string, cancelId?: string, title?: string, message?: string): ComponentsV2Builder {
    return templates.createConfirm(confirmIdOrOptions, cancelId, title, message);
  }

  static createConfirm(confirmIdOrOptions: string, cancelId?: string, title?: string, message?: string): ComponentsV2Builder {
    return templates.createConfirm(confirmIdOrOptions, cancelId, title, message);
  }

  static createTicketMenu(customId: string, title?: string, description?: string): { builder: ComponentsV2Builder; select: SelectMenuProxy } {
    return templates.createTicketMenu(customId, title, description);
  }

  static createPlanSelector(customId: string, title?: string, description?: string): { builder: ComponentsV2Builder; select: SelectMenuProxy } {
    return templates.createPlanSelector(customId, title, description);
  }

  static createRoleMenu(customId: string, title?: string, description?: string): { builder: ComponentsV2Builder; select: SelectMenuProxy } {
    return templates.createRoleMenu(customId, title, description);
  }
}

export { SelectMenuProxy, ComponentsV2Builder, OverflowMenuProxy, V2OverflowMenuBuilder, V2OverflowMenuGroupBuilder, V2MenuActionItemBuilder, V2MenuActionItemStyle, CollapsibleProxy, V2CollapsibleBuilder, V2CollapsibleItemBuilder };
