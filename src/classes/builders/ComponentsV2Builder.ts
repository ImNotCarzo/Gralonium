import * as discord_js_1 from "discord.js";
import {
  ActionRowBuilder,
  AttachmentBuilder,
  FileBuilder,
  MediaGalleryBuilder,
  Message,
  TextDisplayBuilder,
  ThumbnailBuilder,
  ButtonBuilder,
} from "discord.js";
import * as helpers_js_1 from "./components/helpers.js";
import * as linter_js_1 from "./components/linter.js";
import * as overflow_js_1 from "./components/overflow.js";
import * as collapsible_js_1 from "./components/collapsible.js";
import * as StyleMapper_js_1 from "./components/StyleMapper.js";
import * as text_js_1 from "./components/text.js";
import * as templates from "./components/templates.js";
import * as V2Adaptive_js_1 from "../views/V2Adaptive.js";
import * as state_js_1 from "./components/state.js";
import * as serializer_js_1 from "./components/serializer.js";
import * as blocks_js_1 from "./components/blocks.js";
import * as interactions_js_1 from "./components/interactions.js";
import {
  V2MenuActionItemBuilder,
  V2MenuActionItemStyle,
  V2OverflowMenuBuilder,
  V2OverflowMenuGroupBuilder,
  OverflowMenuProxy,
  type V2OverflowMenuOptions,
} from "./components/overflow.js";
import {
  CollapsibleProxy,
  V2CollapsibleBuilder,
  V2CollapsibleItemBuilder,
  type V2CollapsibleItemOptions,
} from "./components/collapsible.js";
import type { V2LintOptions, V2LintResult } from "./components/linter";
import type { V2CardOptions, V2ConfirmOptions, V2ImageViewOptions, V2ListOptions } from "./components/templates";
import { V2Text } from "./components/text";
import type { Context, ContextSendOptions } from "../Context";
import type {
  ButtonStyleResolvable,
  ColorResolvable,
  ComponentsV2BuilderOptions,
  SeparatorSpacingResolvable,
  TopLevelV2Component,
  V2AttachmentOptions,
  V2BuildOptions,
  V2BuiltPayload,
  V2ButtonObjectOptions,
  V2FieldsOptions,
  V2FileOptions,
  V2GalleryInput,
  V2GalleryOptions,
  V2OverflowRowOptions,
  V2OverflowSectionOptions,
  V2PayloadOptions,
  V2QuoteOptions,
  V2RowElementInput,
  V2SectionBlockOptions,
  V2SectionOptions,
  V2SelectMenuConfig,
  V2SmartTextOptions,
  V2TextOptions,
} from "./components/types.js";
import { SelectMenuProxy } from "./components/interactions.js";

export * from "./components/types.js";

/**
 * Fluent builder for Discord Components V2 messages with full support for
 * Containers, Sections, MediaGalleries, Files/Attachments, typed SelectMenus,
 * smart emojis, outside rows, limit guards, and ready-to-send payloads.
 *
 * The implementation is split across `components/`:
 * - `state.ts`      — per-builder mutable state (WeakMap)
 * - `text-utils.ts` — text normalisation and chunking helpers
 * - `blocks.ts`     — container, text, section, gallery, file and separator blocks
 * - `interactions.ts` — buttons, overflow menus and select menus
 * - `serializer.ts` — component tree serialization and payload building
 */
class ComponentsV2Builder {
  static { state_js_1.initBuilderClass(this); }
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
          (typeof value === "object" && typeof (value as any).toPayload === "function" && typeof (value as any).build === "function"))
    );
  }

  constructor(options: ComponentsV2BuilderOptions = {}) {
    state_js_1.initBuilderState(this, {
      topLevel: [],
      activeContainerEntry: serializer_js_1.createContainerEntry(options),
      placement: "inside",
      currentRowItems: [],
      currentRowPlacement: null,
      files: [],
      defaultSafeMentions: options.safeMentions !== false,
      disallowCollapsible: Boolean(options.disallowCollapsible),
      lastKindByTarget: { inside: null, outside: null },
    });
  }

  /**
   * Sets or clears the accent color of the active container.
   */
  setColor(color: ColorResolvable): this {
    return blocks_js_1.setColor(this, state_js_1.getBuilderState(this), color);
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
    return blocks_js_1.setSpoiler(this, state_js_1.getBuilderState(this), spoiler);
  }

  /**
   * Starts a new ContainerBuilder (switching placement back to `"inside"`).
   */
  addContainer(options: ComponentsV2BuilderOptions = {}): this {
    return blocks_js_1.addContainer(this, state_js_1.getBuilderState(this), options);
  }

  /**
   * Switches component placement outside the container (top-level message components).
   */
  outside(): this {
    return blocks_js_1.outside(this, state_js_1.getBuilderState(this));
  }

  /**
   * Switches component placement back inside the active container (or creates one if `options.new` is true).
   */
  inside(options: ComponentsV2BuilderOptions & { new?: boolean; newContainer?: boolean } = {}): this {
    return blocks_js_1.inside(this, state_js_1.getBuilderState(this), options);
  }

  /**
   * Adds a TextDisplay component. Pass `{ ignoreEmpty: true }` to skip empty/whitespace text safely.
   */
  addText(content: string | TextDisplayBuilder | Array<string | TextDisplayBuilder | false | null | undefined>, options: V2TextOptions = {}): this {
    return blocks_js_1.addText(this, state_js_1.getBuilderState(this), content, options);
  }

  /**
   * Adds formatted key/value rows (`> **Label:** value`), filtering falsy/empty rows automatically.
   */
  addFields(rows: Array<import("./components/text").V2FieldRow | false | null | undefined>, options: V2FieldsOptions = {}): this {
    return blocks_js_1.addFields(this, rows, options);
  }

  /**
   * Adds an independent section block (`**Heading**\n> **Label:** value`) with optional divider before it.
   */
  addSectionBlock(heading: string, rows: Array<import("./components/text").V2FieldRow | false | null | undefined>, options: V2SectionBlockOptions = {}): this {
    return blocks_js_1.addSectionBlock(this, state_js_1.getBuilderState(this), heading, rows, options);
  }

  /**
   * Adds a blockquote TextDisplay block.
   */
  addQuote(text: string, options: V2QuoteOptions = {}): this {
    return blocks_js_1.addQuote(this, text, options);
  }

  /**
   * Adds text while protecting against Discord V2 text length limits (`overflow: "file" | "clip" | "split"`).
   */
  addSmartText(text: string, options: V2SmartTextOptions = {}): this {
    return blocks_js_1.addSmartText(this, state_js_1.getBuilderState(this), text, options);
  }

  /**
   * Adds a Section (1-3 TextDisplay components paired with a Thumbnail, Button, or OverflowMenu accessory).
   * Falls back to `addText` automatically when no valid accessory is supplied (unless `fallbackToText: false`).
   */
  addSection(texts: string | TextDisplayBuilder | Array<string | TextDisplayBuilder | false | null | undefined>, accessoryOrOptions: ThumbnailBuilder | ButtonBuilder | V2OverflowMenuBuilder | V2SectionOptions | { toJSON(): any } = {}): this {
    return blocks_js_1.addSection(this, state_js_1.getBuilderState(this), texts, accessoryOrOptions);
  }

  /**
   * Starts a fluent Section paired with an OverflowMenu (`type: 25`), returning an `OverflowMenuProxy`
   * whose `.end()` returns back to this `ComponentsV2Builder`.
   */
  addOverflowSection(texts: string | TextDisplayBuilder | Array<string | TextDisplayBuilder | false | null | undefined>, options: V2OverflowSectionOptions = {}): OverflowMenuProxy {
    return blocks_js_1.addOverflowSection(this, state_js_1.getBuilderState(this), texts, options);
  }

  /**
   * Adds a Collapsible (`type: 24`) component inside the active container or at top level.
   * Calling with no arguments returns a fluent `CollapsibleProxy` whose `.end()` returns here.
   */
  addCollapsible(): CollapsibleProxy;
  addCollapsible(
    itemsOrCallbackOrBuilder:
      | V2CollapsibleBuilder
      | Array<V2CollapsibleItemBuilder | V2CollapsibleItemOptions | { toJSON(): any } | false | null | undefined>
      | ((collapsible: V2CollapsibleBuilder) => unknown)
      | { toJSON(): any },
    options?: { id?: number }
  ): this;
  addCollapsible(
    itemsOrCallbackOrBuilder?:
      | V2CollapsibleBuilder
      | Array<V2CollapsibleItemBuilder | V2CollapsibleItemOptions | { toJSON(): any } | false | null | undefined>
      | ((collapsible: V2CollapsibleBuilder) => unknown)
      | { toJSON(): any },
    options: { id?: number } = {}
  ): this | CollapsibleProxy {
    return blocks_js_1.addCollapsible(this, state_js_1.getBuilderState(this), itemsOrCallbackOrBuilder, options);
  }

  /**
   * Adds a MediaGallery component (`http://`, `https://`, or `attachment://` URLs).
   */
  addGallery(itemsOrUrl: V2GalleryInput, options: V2GalleryOptions = {}): this {
    return blocks_js_1.addGallery(this, state_js_1.getBuilderState(this), itemsOrUrl, options);
  }

  /**
   * Attaches an AttachmentBuilder without emitting a File component (useful for `attachment://` galleries/thumbnails).
   */
  addAttachment(source: Buffer | Uint8Array | string | AttachmentBuilder, options: V2AttachmentOptions = {}): this {
    blocks_js_1.addAttachment(state_js_1.getBuilderState(this), source, options);
    return this;
  }

  /**
   * Adds a File component and automatically registers its AttachmentBuilder in `files`.
   * If `source` is already an `attachment://...` URL, adds only the File component.
   */
  addFile(source: Buffer | Uint8Array | string | AttachmentBuilder | FileBuilder, options: V2FileOptions = {}): this {
    return blocks_js_1.addFile(this, state_js_1.getBuilderState(this), source, options);
  }

  /**
   * Adds a visual separator or empty spacer (`divider: false`).
   */
  addSeparator(spacing: SeparatorSpacingResolvable | { spacing?: SeparatorSpacingResolvable; divider?: boolean } = "small", divider: boolean = true): this {
    return blocks_js_1.addSeparator(this, state_js_1.getBuilderState(this), spacing, divider);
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
  addButton(options: V2ButtonObjectOptions | ButtonBuilder): this;
  addButton(label: string, customId?: string | null, style?: ButtonStyleResolvable, url?: string, extraOptions?: Partial<V2ButtonObjectOptions>): this;
  addButton(labelOrConfig: any, customId?: string | null, style?: ButtonStyleResolvable, url?: string, extraOptions?: Partial<V2ButtonObjectOptions>): this {
    return interactions_js_1.addButton(this, state_js_1.getBuilderState(this), labelOrConfig, customId, style, url, extraOptions);
  }

  /**
   * Adds an OverflowMenu (`type: 25`) inside the current ActionRow (sharing the 5-item row budget
   * with adjacent Buttons per official Discord spec).
   */
  addOverflowMenu(menuOrCallbackOrConfig: V2OverflowMenuBuilder | V2OverflowMenuOptions | ((menu: OverflowMenuProxy) => unknown) | { toJSON(): any }, options: V2OverflowRowOptions = {}): this {
    return interactions_js_1.addOverflowMenu(this, state_js_1.getBuilderState(this), menuOrCallbackOrConfig, options);
  }

  /**
   * Adds a dedicated ActionRow containing up to 5 Buttons and/or OverflowMenus combined
   * (flushes any previous open row).
   */
  addButtons(buttons: Array<V2RowElementInput | false | null | undefined>, options: { autoWrap?: boolean } & V2OverflowRowOptions = {}): this {
    return interactions_js_1.addButtons(this, state_js_1.getBuilderState(this), buttons, options);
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
  addSelectMenu(config: V2SelectMenuConfig): this;
  addSelectMenu(customId: string, placeholder?: string): SelectMenuProxy;
  addSelectMenu(customIdOrConfig: any, placeholder: string = "Select an option"): SelectMenuProxy | this {
    return interactions_js_1.addSelectMenu(this, state_js_1.getBuilderState(this), customIdOrConfig, placeholder);
  }

  /**
   * Adds an ActionRow containing any Discord select menu (`string`, `user`, `role`, `channel`, `mentionable`).
   */
  addSelectRow(config: V2SelectMenuConfig = {}): this {
    return interactions_js_1.addSelectRow(this, state_js_1.getBuilderState(this), config);
  }

  addUserSelectMenu(configOrCustomId: string | Omit<V2SelectMenuConfig, "type">, options: Omit<V2SelectMenuConfig, "type" | "customId"> = {}): this {
    return interactions_js_1.addUserSelectMenu(this, configOrCustomId, options);
  }

  addRoleSelectMenu(configOrCustomId: string | Omit<V2SelectMenuConfig, "type">, options: Omit<V2SelectMenuConfig, "type" | "customId"> = {}): this {
    return interactions_js_1.addRoleSelectMenu(this, configOrCustomId, options);
  }

  addChannelSelectMenu(configOrCustomId: string | Omit<V2SelectMenuConfig, "type">, options: Omit<V2SelectMenuConfig, "type" | "customId"> = {}): this {
    return interactions_js_1.addChannelSelectMenu(this, configOrCustomId, options);
  }

  addMentionableSelectMenu(configOrCustomId: string | Omit<V2SelectMenuConfig, "type">, options: Omit<V2SelectMenuConfig, "type" | "customId"> = {}): this {
    return interactions_js_1.addMentionableSelectMenu(this, configOrCustomId, options);
  }

  /**
   * Adds a raw discord.js component builder respecting the current container/outside placement.
   */
  addComponent(component: TopLevelV2Component | V2CollapsibleBuilder | { toJSON(): any }): this {
    return interactions_js_1.addComponent(this, state_js_1.getBuilderState(this), component);
  }

  /**
   * Total character count across all TextDisplay components added so far.
   */
  get textLength() {
    return helpers_js_1.countTextLength(serializer_js_1.snapshotComponents(state_js_1.getBuilderState(this)));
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
    return helpers_js_1.countComponents(serializer_js_1.snapshotComponents(state_js_1.getBuilderState(this)));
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
    return [...state_js_1.getBuilderState(this).files];
  }

  /**
   * Whether any overflow menu (`type: 25`) is currently queued inside or outside containers.
   */
  get hasOverflowMenu() {
    return serializer_js_1.hasOverflowMenu(state_js_1.getBuilderState(this));
  }

  /**
   * Builds and returns the array of top-level discord.js V2 component builders (or raw V2 wrappers
   * when native OverflowMenu `type: 25` sections are present).
   */
  build(options: V2BuildOptions = {}): TopLevelV2Component[] {
    return serializer_js_1.buildComponents(state_js_1.getBuilderState(this), options);
  }

  /**
   * Serializes the built top-level components into plain JSON objects.
   */
  toJSON(options: V2BuildOptions = {}): Record<string, unknown>[] {
    return serializer_js_1.buildToJSON(state_js_1.getBuilderState(this), options);
  }

  /**
   * Runs static V2 diagnostics (component/text limits, duplicate or oversized custom_ids,
   * overflow hygiene, and Game Mode animated-emoji checks).
   */
  lint(options: V2LintOptions = {}): V2LintResult {
    return linter_js_1.lintComponents(this, options as any);
  }

  /**
   * Builds a ready-to-send Discord message/interaction payload with `IsComponentsV2` flag,
   * optional ephemeral/notification flags, attached files, and safe `allowedMentions`.
   */
  toPayload(options: V2PayloadOptions = {}): V2BuiltPayload {
    return serializer_js_1.buildPayload(this, state_js_1.getBuilderState(this), options);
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

  static confirm(confirmIdOrOptions: string | V2ConfirmOptions, cancelId?: string, title?: string, message?: string): ComponentsV2Builder {
    return templates.createConfirm(confirmIdOrOptions, cancelId, title, message);
  }

  static createConfirm(confirmIdOrOptions: string | V2ConfirmOptions, cancelId?: string, title?: string, message?: string): ComponentsV2Builder {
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
