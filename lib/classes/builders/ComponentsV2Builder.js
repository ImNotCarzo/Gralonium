"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.V2CollapsibleItemBuilder = exports.V2CollapsibleBuilder = exports.CollapsibleProxy = exports.V2MenuActionItemStyle = exports.V2MenuActionItemBuilder = exports.V2OverflowMenuGroupBuilder = exports.V2OverflowMenuBuilder = exports.OverflowMenuProxy = exports.ComponentsV2Builder = exports.SelectMenuProxy = void 0;
const discord_js_1 = __importStar(require("discord.js"));
const helpers_js_1 = __importStar(require("./components/helpers.js"));
const linter_js_1 = __importStar(require("./components/linter.js"));
const overflow_js_1 = __importStar(require("./components/overflow.js"));
const collapsible_js_1 = __importStar(require("./components/collapsible.js"));
const StyleMapper_js_1 = __importStar(require("./components/StyleMapper.js"));
const text_js_1 = __importStar(require("./components/text.js"));
const templates = __importStar(require("./components/templates.js"));
const V2Adaptive_js_1 = __importStar(require("../views/V2Adaptive.js"));
const state_js_1 = __importStar(require("./components/state.js"));
const serializer_js_1 = __importStar(require("./components/serializer.js"));
const blocks_js_1 = __importStar(require("./components/blocks.js"));
const interactions_js_1 = __importStar(require("./components/interactions.js"));
const overflow_js_2 = require("./components/overflow.js");
Object.defineProperty(exports, "V2MenuActionItemBuilder", { enumerable: true, get: function () { return overflow_js_2.V2MenuActionItemBuilder; } });
Object.defineProperty(exports, "V2MenuActionItemStyle", { enumerable: true, get: function () { return overflow_js_2.V2MenuActionItemStyle; } });
Object.defineProperty(exports, "V2OverflowMenuBuilder", { enumerable: true, get: function () { return overflow_js_2.V2OverflowMenuBuilder; } });
Object.defineProperty(exports, "V2OverflowMenuGroupBuilder", { enumerable: true, get: function () { return overflow_js_2.V2OverflowMenuGroupBuilder; } });
Object.defineProperty(exports, "OverflowMenuProxy", { enumerable: true, get: function () { return overflow_js_2.OverflowMenuProxy; } });
const collapsible_js_2 = require("./components/collapsible.js");
Object.defineProperty(exports, "CollapsibleProxy", { enumerable: true, get: function () { return collapsible_js_2.CollapsibleProxy; } });
Object.defineProperty(exports, "V2CollapsibleBuilder", { enumerable: true, get: function () { return collapsible_js_2.V2CollapsibleBuilder; } });
Object.defineProperty(exports, "V2CollapsibleItemBuilder", { enumerable: true, get: function () { return collapsible_js_2.V2CollapsibleItemBuilder; } });
const interactions_js_2 = require("./components/interactions.js");
Object.defineProperty(exports, "SelectMenuProxy", { enumerable: true, get: function () { return interactions_js_2.SelectMenuProxy; } });
__exportStar(require("./components/types.js"), exports);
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
    static flags = discord_js_1.MessageFlags.IsComponentsV2;
    static MAX_TEXT_LENGTH = helpers_js_1.MAX_V2_TEXT_LENGTH;
    static SAFE_TEXT_LENGTH = helpers_js_1.SAFE_V2_TEXT_LENGTH;
    static MAX_COMPONENTS = helpers_js_1.MAX_V2_COMPONENTS;
    static MAX_TOP_LEVEL_COMPONENTS = helpers_js_1.MAX_V2_TOP_LEVEL_COMPONENTS;
    static text = text_js_1.V2Text;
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
    static OverflowMenuBuilder = overflow_js_1.V2OverflowMenuBuilder;
    static OverflowMenuGroupBuilder = overflow_js_1.V2OverflowMenuGroupBuilder;
    static MenuActionItemBuilder = overflow_js_1.V2MenuActionItemBuilder;
    static MenuActionItemStyle = overflow_js_1.V2MenuActionItemStyle;
    static CollapsibleBuilder = collapsible_js_1.V2CollapsibleBuilder;
    static CollapsibleItemBuilder = collapsible_js_1.V2CollapsibleItemBuilder;
    static isBuilder(value) {
        return Boolean(value &&
            (value instanceof ComponentsV2Builder ||
                (typeof value === "object" && typeof value.toPayload === "function" && typeof value.build === "function")));
    }
    constructor(options = {}) {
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
    setColor(color) {
        return blocks_js_1.setColor(this, state_js_1.getBuilderState(this), color);
    }
    /**
     * Alias of `setColor(color)`.
     */
    setAccentColor(color) {
        return this.setColor(color);
    }
    /**
     * Sets whether the active container is marked as a spoiler.
     */
    setSpoiler(spoiler = true) {
        return blocks_js_1.setSpoiler(this, state_js_1.getBuilderState(this), spoiler);
    }
    /**
     * Starts a new ContainerBuilder (switching placement back to `"inside"`).
     */
    addContainer(options = {}) {
        return blocks_js_1.addContainer(this, state_js_1.getBuilderState(this), options);
    }
    /**
     * Switches component placement outside the container (top-level message components).
     */
    outside() {
        return blocks_js_1.outside(this, state_js_1.getBuilderState(this));
    }
    /**
     * Switches component placement back inside the active container (or creates one if `options.new` is true).
     */
    inside(options = {}) {
        return blocks_js_1.inside(this, state_js_1.getBuilderState(this), options);
    }
    /**
     * Adds a TextDisplay component. Pass `{ ignoreEmpty: true }` to skip empty/whitespace text safely.
     */
    addText(content, options = {}) {
        return blocks_js_1.addText(this, state_js_1.getBuilderState(this), content, options);
    }
    /**
     * Adds formatted key/value rows (`> **Label:** value`), filtering falsy/empty rows automatically.
     */
    addFields(rows, options = {}) {
        return blocks_js_1.addFields(this, rows, options);
    }
    /**
     * Adds an independent section block (`**Heading**\n> **Label:** value`) with optional divider before it.
     */
    addSectionBlock(heading, rows, options = {}) {
        return blocks_js_1.addSectionBlock(this, state_js_1.getBuilderState(this), heading, rows, options);
    }
    /**
     * Adds a blockquote TextDisplay block.
     */
    addQuote(text, options = {}) {
        return blocks_js_1.addQuote(this, text, options);
    }
    /**
     * Adds text while protecting against Discord V2 text length limits (`overflow: "file" | "clip" | "split"`).
     */
    addSmartText(text, options = {}) {
        return blocks_js_1.addSmartText(this, state_js_1.getBuilderState(this), text, options);
    }
    /**
     * Adds a Section (1-3 TextDisplay components paired with a Thumbnail, Button, or OverflowMenu accessory).
     * Falls back to `addText` automatically when no valid accessory is supplied (unless `fallbackToText: false`).
     */
    addSection(texts, accessoryOrOptions = {}) {
        return blocks_js_1.addSection(this, state_js_1.getBuilderState(this), texts, accessoryOrOptions);
    }
    /**
     * Starts a fluent Section paired with an OverflowMenu (`type: 25`), returning an `OverflowMenuProxy`
     * whose `.end()` returns back to this `ComponentsV2Builder`.
     */
    addOverflowSection(texts, options = {}) {
        return blocks_js_1.addOverflowSection(this, state_js_1.getBuilderState(this), texts, options);
    }
    addCollapsible(itemsOrCallbackOrBuilder, options = {}) {
        return blocks_js_1.addCollapsible(this, state_js_1.getBuilderState(this), itemsOrCallbackOrBuilder, options);
    }
    /**
     * Adds a MediaGallery component (`http://`, `https://`, or `attachment://` URLs).
     */
    addGallery(itemsOrUrl, options = {}) {
        return blocks_js_1.addGallery(this, state_js_1.getBuilderState(this), itemsOrUrl, options);
    }
    /**
     * Attaches an AttachmentBuilder without emitting a File component (useful for `attachment://` galleries/thumbnails).
     */
    addAttachment(source, options = {}) {
        blocks_js_1.addAttachment(state_js_1.getBuilderState(this), source, options);
        return this;
    }
    /**
     * Adds a File component and automatically registers its AttachmentBuilder in `files`.
     * If `source` is already an `attachment://...` URL, adds only the File component.
     */
    addFile(source, options = {}) {
        return blocks_js_1.addFile(this, state_js_1.getBuilderState(this), source, options);
    }
    /**
     * Adds a visual separator or empty spacer (`divider: false`).
     */
    addSeparator(spacing = "small", divider = true) {
        return blocks_js_1.addSeparator(this, state_js_1.getBuilderState(this), spacing, divider);
    }
    /**
     * Shorthand for an invisible vertical spacer (`addSeparator(spacing, false)`).
     */
    addSpacer(spacing = "small") {
        return this.addSeparator(spacing, false);
    }
    addButton(labelOrConfig, customId, style, url, extraOptions) {
        return interactions_js_1.addButton(this, state_js_1.getBuilderState(this), labelOrConfig, customId, style, url, extraOptions);
    }
    /**
     * Adds an OverflowMenu (`type: 25`) inside the current ActionRow (sharing the 5-item row budget
     * with adjacent Buttons per official Discord spec).
     */
    addOverflowMenu(menuOrCallbackOrConfig, options = {}) {
        return interactions_js_1.addOverflowMenu(this, state_js_1.getBuilderState(this), menuOrCallbackOrConfig, options);
    }
    /**
     * Adds a dedicated ActionRow containing up to 5 Buttons and/or OverflowMenus combined
     * (flushes any previous open row).
     */
    addButtons(buttons, options = {}) {
        return interactions_js_1.addButtons(this, state_js_1.getBuilderState(this), buttons, options);
    }
    /**
     * Alias of `addButtons(buttons, options)` for explicit ActionRow ergonomics.
     */
    addButtonsRow(buttons, options = {}) {
        return this.addButtons(buttons, options);
    }
    addSelectMenu(customIdOrConfig, placeholder = "Select an option") {
        return interactions_js_1.addSelectMenu(this, state_js_1.getBuilderState(this), customIdOrConfig, placeholder);
    }
    /**
     * Adds an ActionRow containing any Discord select menu (`string`, `user`, `role`, `channel`, `mentionable`).
     */
    addSelectRow(config = {}) {
        return interactions_js_1.addSelectRow(this, state_js_1.getBuilderState(this), config);
    }
    addUserSelectMenu(configOrCustomId, options = {}) {
        return interactions_js_1.addUserSelectMenu(this, configOrCustomId, options);
    }
    addRoleSelectMenu(configOrCustomId, options = {}) {
        return interactions_js_1.addRoleSelectMenu(this, configOrCustomId, options);
    }
    addChannelSelectMenu(configOrCustomId, options = {}) {
        return interactions_js_1.addChannelSelectMenu(this, configOrCustomId, options);
    }
    addMentionableSelectMenu(configOrCustomId, options = {}) {
        return interactions_js_1.addMentionableSelectMenu(this, configOrCustomId, options);
    }
    /**
     * Adds a raw discord.js component builder respecting the current container/outside placement.
     */
    addComponent(component) {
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
    build(options = {}) {
        return serializer_js_1.buildComponents(state_js_1.getBuilderState(this), options);
    }
    /**
     * Serializes the built top-level components into plain JSON objects.
     */
    toJSON(options = {}) {
        return serializer_js_1.buildToJSON(state_js_1.getBuilderState(this), options);
    }
    /**
     * Runs static V2 diagnostics (component/text limits, duplicate or oversized custom_ids,
     * overflow hygiene, and Game Mode animated-emoji checks).
     */
    lint(options = {}) {
        return linter_js_1.lintComponents(this, options);
    }
    /**
     * Builds a ready-to-send Discord message/interaction payload with `IsComponentsV2` flag,
     * optional ephemeral/notification flags, attached files, and safe `allowedMentions`.
     */
    toPayload(options = {}) {
        return serializer_js_1.buildPayload(this, state_js_1.getBuilderState(this), options);
    }
    /**
     * Sends this builder through a Context, TextBasedChannel, Interaction, or custom sender function
     * with automatic `V2Adaptive` fallback when Discord rejects native `type: 25` (`50035`).
     */
    async send(target, options = {}) {
        return V2Adaptive_js_1.V2Adaptive.send(target, this, options);
    }
    /**
     * Edits an existing Message or Interaction reply using `V2Adaptive` fallback protection.
     */
    async edit(target, options = {}) {
        if (!target || typeof target !== "object") {
            throw new TypeError("[ComponentsV2Builder] edit() requires a Message or Interaction target.");
        }
        return V2Adaptive_js_1.V2Adaptive.executeWithFallback(this, (payload) => {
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
        }, options);
    }
    // =========================================================================
    // Agnostic & legacy static template factories
    // =========================================================================
    static card(options) {
        return templates.createCard(options);
    }
    static imageView(options) {
        return templates.createImageView(options);
    }
    static list(options) {
        return templates.createList(options);
    }
    static confirm(confirmIdOrOptions, cancelId, title, message) {
        return templates.createConfirm(confirmIdOrOptions, cancelId, title, message);
    }
    static createConfirm(confirmIdOrOptions, cancelId, title, message) {
        return templates.createConfirm(confirmIdOrOptions, cancelId, title, message);
    }
    static createTicketMenu(customId, title, description) {
        return templates.createTicketMenu(customId, title, description);
    }
    static createPlanSelector(customId, title, description) {
        return templates.createPlanSelector(customId, title, description);
    }
    static createRoleMenu(customId, title, description) {
        return templates.createRoleMenu(customId, title, description);
    }
}
exports.ComponentsV2Builder = ComponentsV2Builder;
//# sourceMappingURL=ComponentsV2Builder.js.map