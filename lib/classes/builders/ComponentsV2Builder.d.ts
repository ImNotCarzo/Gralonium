import { AttachmentBuilder, FileBuilder, Message, TextDisplayBuilder, ThumbnailBuilder, ButtonBuilder } from "discord.js";
import * as helpers_js_1 from "./components/helpers.js";
import * as linter_js_1 from "./components/linter.js";
import * as StyleMapper_js_1 from "./components/StyleMapper.js";
import { V2MenuActionItemBuilder, V2MenuActionItemStyle, V2OverflowMenuBuilder, V2OverflowMenuGroupBuilder, OverflowMenuProxy, type V2OverflowMenuOptions } from "./components/overflow.js";
import { CollapsibleProxy, V2CollapsibleBuilder, V2CollapsibleItemBuilder, type V2CollapsibleItemOptions } from "./components/collapsible.js";
import type { V2LintOptions, V2LintResult } from "./components/linter";
import type { V2CardOptions, V2ConfirmOptions, V2ImageViewOptions, V2ListOptions } from "./components/templates";
import { V2Text } from "./components/text";
import type { Context, ContextSendOptions } from "../Context";
import type { ButtonStyleResolvable, ColorResolvable, ComponentsV2BuilderOptions, SeparatorSpacingResolvable, TopLevelV2Component, V2AttachmentOptions, V2BuildOptions, V2BuiltPayload, V2ButtonObjectOptions, V2FieldsOptions, V2FileOptions, V2GalleryInput, V2GalleryOptions, V2OverflowRowOptions, V2OverflowSectionOptions, V2PayloadOptions, V2QuoteOptions, V2RowElementInput, V2SectionBlockOptions, V2SectionOptions, V2SelectMenuConfig, V2SmartTextOptions, V2TextOptions } from "./components/types.js";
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
declare class ComponentsV2Builder {
    static flags: number;
    static MAX_TEXT_LENGTH: number;
    static SAFE_TEXT_LENGTH: number;
    static MAX_COMPONENTS: number;
    static MAX_TOP_LEVEL_COMPONENTS: number;
    static text: typeof V2Text;
    static clipText: typeof helpers_js_1.clipText;
    static resolveColor: typeof helpers_js_1.resolveAccentColor;
    static resolveThumbnailSize: typeof helpers_js_1.resolveThumbnailSize;
    static setDefaultButtonStyle: typeof StyleMapper_js_1.setDefaultButtonStyle;
    static getDefaultButtonStyle: typeof StyleMapper_js_1.getDefaultButtonStyle;
    static parseEmoji: typeof helpers_js_1.parseEmoji;
    static isValidMediaUrl: typeof helpers_js_1.isValidMediaUrl;
    static isValidLinkUrl: typeof helpers_js_1.isValidLinkUrl;
    static disableComponents: typeof helpers_js_1.disableComponents;
    static disableMessageComponents: typeof helpers_js_1.disableMessageComponents;
    static countTextLength: typeof helpers_js_1.countTextLength;
    static countComponents: typeof helpers_js_1.countComponents;
    static lint: typeof linter_js_1.lintComponents;
    static OverflowMenuBuilder: typeof V2OverflowMenuBuilder;
    static OverflowMenuGroupBuilder: typeof V2OverflowMenuGroupBuilder;
    static MenuActionItemBuilder: typeof V2MenuActionItemBuilder;
    static MenuActionItemStyle: typeof V2MenuActionItemStyle;
    static CollapsibleBuilder: typeof V2CollapsibleBuilder;
    static CollapsibleItemBuilder: typeof V2CollapsibleItemBuilder;
    static isBuilder(value: unknown): value is ComponentsV2Builder;
    constructor(options?: ComponentsV2BuilderOptions);
    /**
     * Sets or clears the accent color of the active container.
     */
    setColor(color: ColorResolvable): this;
    /**
     * Alias of `setColor(color)`.
     */
    setAccentColor(color: ColorResolvable): this;
    /**
     * Sets whether the active container is marked as a spoiler.
     */
    setSpoiler(spoiler?: boolean): this;
    /**
     * Starts a new ContainerBuilder (switching placement back to `"inside"`).
     */
    addContainer(options?: ComponentsV2BuilderOptions): this;
    /**
     * Switches component placement outside the container (top-level message components).
     */
    outside(): this;
    /**
     * Switches component placement back inside the active container (or creates one if `options.new` is true).
     */
    inside(options?: ComponentsV2BuilderOptions & {
        new?: boolean;
        newContainer?: boolean;
    }): this;
    /**
     * Adds a TextDisplay component. Pass `{ ignoreEmpty: true }` to skip empty/whitespace text safely.
     */
    addText(content: string | TextDisplayBuilder | Array<string | TextDisplayBuilder | false | null | undefined>, options?: V2TextOptions): this;
    /**
     * Adds formatted key/value rows (`> **Label:** value`), filtering falsy/empty rows automatically.
     */
    addFields(rows: Array<import("./components/text").V2FieldRow | false | null | undefined>, options?: V2FieldsOptions): this;
    /**
     * Adds an independent section block (`**Heading**\n> **Label:** value`) with optional divider before it.
     */
    addSectionBlock(heading: string, rows: Array<import("./components/text").V2FieldRow | false | null | undefined>, options?: V2SectionBlockOptions): this;
    /**
     * Adds a blockquote TextDisplay block.
     */
    addQuote(text: string, options?: V2QuoteOptions): this;
    /**
     * Adds text while protecting against Discord V2 text length limits (`overflow: "file" | "clip" | "split"`).
     */
    addSmartText(text: string, options?: V2SmartTextOptions): this;
    /**
     * Adds a Section (1-3 TextDisplay components paired with a Thumbnail, Button, or OverflowMenu accessory).
     * Falls back to `addText` automatically when no valid accessory is supplied (unless `fallbackToText: false`).
     */
    addSection(texts: string | TextDisplayBuilder | Array<string | TextDisplayBuilder | false | null | undefined>, accessoryOrOptions?: ThumbnailBuilder | ButtonBuilder | V2OverflowMenuBuilder | V2SectionOptions | {
        toJSON(): any;
    }): this;
    /**
     * Starts a fluent Section paired with an OverflowMenu (`type: 25`), returning an `OverflowMenuProxy`
     * whose `.end()` returns back to this `ComponentsV2Builder`.
     */
    addOverflowSection(texts: string | TextDisplayBuilder | Array<string | TextDisplayBuilder | false | null | undefined>, options?: V2OverflowSectionOptions): OverflowMenuProxy;
    /**
     * Adds a Collapsible (`type: 24`) component inside the active container or at top level.
     * Calling with no arguments returns a fluent `CollapsibleProxy` whose `.end()` returns here.
     */
    addCollapsible(): CollapsibleProxy;
    addCollapsible(itemsOrCallbackOrBuilder: V2CollapsibleBuilder | Array<V2CollapsibleItemBuilder | V2CollapsibleItemOptions | {
        toJSON(): any;
    } | false | null | undefined> | ((collapsible: V2CollapsibleBuilder) => unknown) | {
        toJSON(): any;
    }, options?: {
        id?: number;
    }): this;
    /**
     * Adds a MediaGallery component (`http://`, `https://`, or `attachment://` URLs).
     */
    addGallery(itemsOrUrl: V2GalleryInput, options?: V2GalleryOptions): this;
    /**
     * Attaches an AttachmentBuilder without emitting a File component (useful for `attachment://` galleries/thumbnails).
     */
    addAttachment(source: Buffer | Uint8Array | string | AttachmentBuilder, options?: V2AttachmentOptions): this;
    /**
     * Adds a File component and automatically registers its AttachmentBuilder in `files`.
     * If `source` is already an `attachment://...` URL, adds only the File component.
     */
    addFile(source: Buffer | Uint8Array | string | AttachmentBuilder | FileBuilder, options?: V2FileOptions): this;
    /**
     * Adds a visual separator or empty spacer (`divider: false`).
     */
    addSeparator(spacing?: SeparatorSpacingResolvable | {
        spacing?: SeparatorSpacingResolvable;
        divider?: boolean;
    }, divider?: boolean): this;
    /**
     * Shorthand for an invisible vertical spacer (`addSeparator(spacing, false)`).
     */
    addSpacer(spacing?: SeparatorSpacingResolvable): this;
    /**
     * Adds a button to the current ActionRow (up to 5 Buttons + OverflowMenus combined).
     * Supports both an options object `{ label, customId, id, style, url, emoji, disabled }`
     * and legacy positional args `(label, customId, style, url)`.
     */
    addButton(options: V2ButtonObjectOptions | ButtonBuilder): this;
    addButton(label: string, customId?: string | null, style?: ButtonStyleResolvable, url?: string, extraOptions?: Partial<V2ButtonObjectOptions>): this;
    /**
     * Adds an OverflowMenu (`type: 25`) inside the current ActionRow (sharing the 5-item row budget
     * with adjacent Buttons per official Discord spec).
     */
    addOverflowMenu(menuOrCallbackOrConfig: V2OverflowMenuBuilder | V2OverflowMenuOptions | ((menu: OverflowMenuProxy) => unknown) | {
        toJSON(): any;
    }, options?: V2OverflowRowOptions): this;
    /**
     * Adds a dedicated ActionRow containing up to 5 Buttons and/or OverflowMenus combined
     * (flushes any previous open row).
     */
    addButtons(buttons: Array<V2RowElementInput | false | null | undefined>, options?: {
        autoWrap?: boolean;
    } & V2OverflowRowOptions): this;
    /**
     * Alias of `addButtons(buttons, options)` for explicit ActionRow ergonomics.
     */
    addButtonsRow(buttons: Array<V2RowElementInput | false | null | undefined>, options?: {
        autoWrap?: boolean;
    } & V2OverflowRowOptions): this;
    /**
     * Starts a legacy chained StringSelectMenu (`SelectMenuProxy`) OR adds a full select menu
     * when passed an options object `{ customId, type, placeholder, options, ... }`.
     */
    addSelectMenu(config: V2SelectMenuConfig): this;
    addSelectMenu(customId: string, placeholder?: string): SelectMenuProxy;
    /**
     * Adds an ActionRow containing any Discord select menu (`string`, `user`, `role`, `channel`, `mentionable`).
     */
    addSelectRow(config?: V2SelectMenuConfig): this;
    addUserSelectMenu(configOrCustomId: string | Omit<V2SelectMenuConfig, "type">, options?: Omit<V2SelectMenuConfig, "type" | "customId">): this;
    addRoleSelectMenu(configOrCustomId: string | Omit<V2SelectMenuConfig, "type">, options?: Omit<V2SelectMenuConfig, "type" | "customId">): this;
    addChannelSelectMenu(configOrCustomId: string | Omit<V2SelectMenuConfig, "type">, options?: Omit<V2SelectMenuConfig, "type" | "customId">): this;
    addMentionableSelectMenu(configOrCustomId: string | Omit<V2SelectMenuConfig, "type">, options?: Omit<V2SelectMenuConfig, "type" | "customId">): this;
    /**
     * Adds a raw discord.js component builder respecting the current container/outside placement.
     */
    addComponent(component: TopLevelV2Component | V2CollapsibleBuilder | {
        toJSON(): any;
    }): this;
    /**
     * Total character count across all TextDisplay components added so far.
     */
    get textLength(): number;
    /**
     * Remaining characters before reaching Discord's 4,000-char V2 text display limit.
     */
    get remainingChars(): number;
    /**
     * Total component count (including nested Container, Section, ActionRow, and MediaGallery items).
     */
    get componentCount(): number;
    /**
     * Remaining component budget before reaching Discord's 40-component V2 limit.
     */
    get remainingComponents(): number;
    /**
     * Shallow copy of all AttachmentBuilders registered via `.addFile()` or `.addAttachment()`.
     */
    get files(): any[];
    /**
     * Whether any overflow menu (`type: 25`) is currently queued inside or outside containers.
     */
    get hasOverflowMenu(): boolean;
    /**
     * Builds and returns the array of top-level discord.js V2 component builders (or raw V2 wrappers
     * when native OverflowMenu `type: 25` sections are present).
     */
    build(options?: V2BuildOptions): TopLevelV2Component[];
    /**
     * Serializes the built top-level components into plain JSON objects.
     */
    toJSON(options?: V2BuildOptions): Record<string, unknown>[];
    /**
     * Runs static V2 diagnostics (component/text limits, duplicate or oversized custom_ids,
     * overflow hygiene, and Game Mode animated-emoji checks).
     */
    lint(options?: V2LintOptions): V2LintResult;
    /**
     * Builds a ready-to-send Discord message/interaction payload with `IsComponentsV2` flag,
     * optional ephemeral/notification flags, attached files, and safe `allowedMentions`.
     */
    toPayload(options?: V2PayloadOptions): V2BuiltPayload;
    /**
     * Sends this builder through a Context, TextBasedChannel, Interaction, or custom sender function
     * with automatic `V2Adaptive` fallback when Discord rejects native `type: 25` (`50035`).
     */
    send(target: Context | any, options?: V2PayloadOptions & ContextSendOptions): Promise<any>;
    /**
     * Edits an existing Message or Interaction reply using `V2Adaptive` fallback protection.
     */
    edit(target: Message | any, options?: V2PayloadOptions): Promise<any>;
    static card(options?: V2CardOptions): ComponentsV2Builder;
    static imageView(options?: V2ImageViewOptions): ComponentsV2Builder;
    static list<T = unknown>(options?: V2ListOptions<T>): ComponentsV2Builder;
    static confirm(confirmIdOrOptions: string | V2ConfirmOptions, cancelId?: string, title?: string, message?: string): ComponentsV2Builder;
    static createConfirm(confirmIdOrOptions: string | V2ConfirmOptions, cancelId?: string, title?: string, message?: string): ComponentsV2Builder;
    static createTicketMenu(customId: string, title?: string, description?: string): {
        builder: ComponentsV2Builder;
        select: SelectMenuProxy;
    };
    static createPlanSelector(customId: string, title?: string, description?: string): {
        builder: ComponentsV2Builder;
        select: SelectMenuProxy;
    };
    static createRoleMenu(customId: string, title?: string, description?: string): {
        builder: ComponentsV2Builder;
        select: SelectMenuProxy;
    };
}
export { SelectMenuProxy, ComponentsV2Builder, OverflowMenuProxy, V2OverflowMenuBuilder, V2OverflowMenuGroupBuilder, V2MenuActionItemBuilder, V2MenuActionItemStyle, CollapsibleProxy, V2CollapsibleBuilder, V2CollapsibleItemBuilder };
