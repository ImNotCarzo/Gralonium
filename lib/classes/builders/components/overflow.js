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
Object.defineProperty(exports, "__esModule", { value: true });
exports.OverflowMenuProxy = exports.V2OverflowMenuBuilder = exports.V2OverflowMenuGroupBuilder = exports.V2MenuActionItemBuilder = exports.V2MenuActionItemStyle = exports.MAX_LINK_URL_LENGTH = exports.MAX_OVERFLOW_LABEL_LENGTH = exports.MAX_OVERFLOW_ITEMS = exports.MAX_OVERFLOW_GROUPS = exports.OVERFLOW_FALLBACK_SELECT_PREFIX = exports.MENU_ACTION_ITEM_TYPE = exports.OVERFLOW_MENU_TYPE = void 0;
exports.mapMenuActionItemStyle = mapMenuActionItemStyle;
const crypto_1 = __importStar(require("crypto"));
const discord_js_1 = __importStar(require("discord.js"));
const helpers_js_1 = __importStar(require("./helpers.js"));
const OVERFLOW_MENU_TYPE = 25;
exports.OVERFLOW_MENU_TYPE = OVERFLOW_MENU_TYPE;
const MENU_ACTION_ITEM_TYPE = 26;
exports.MENU_ACTION_ITEM_TYPE = MENU_ACTION_ITEM_TYPE;
const OVERFLOW_FALLBACK_SELECT_PREFIX = "__ovf_sel:";
exports.OVERFLOW_FALLBACK_SELECT_PREFIX = OVERFLOW_FALLBACK_SELECT_PREFIX;
const MAX_OVERFLOW_GROUPS = 8;
exports.MAX_OVERFLOW_GROUPS = MAX_OVERFLOW_GROUPS;
const MAX_OVERFLOW_ITEMS = 8;
exports.MAX_OVERFLOW_ITEMS = MAX_OVERFLOW_ITEMS;
const MAX_OVERFLOW_LABEL_LENGTH = 80;
exports.MAX_OVERFLOW_LABEL_LENGTH = MAX_OVERFLOW_LABEL_LENGTH;
const MAX_LINK_URL_LENGTH = 512;
exports.MAX_LINK_URL_LENGTH = MAX_LINK_URL_LENGTH;
const V2MenuActionItemStyle = Object.freeze({
    Default: 1,
    Danger: 2,
    Link: 3,
});
exports.V2MenuActionItemStyle = V2MenuActionItemStyle;
function shortToken() {
    if (typeof crypto_1.randomBytes === "function") {
        return crypto_1.randomBytes(4).toString("hex");
    }
    return Math.random().toString(36).slice(2, 10);
}
/**
 * Maps string or numeric action item styles to Discord's MenuActionItem style enum (`1 | 2 | 3`).
 */
function mapMenuActionItemStyle(style, hasUrl = false) {
    if (style === undefined || style === null) {
        return hasUrl ? V2MenuActionItemStyle.Link : V2MenuActionItemStyle.Default;
    }
    if (typeof style === "number") {
        if (style === V2MenuActionItemStyle.Danger)
            return V2MenuActionItemStyle.Danger;
        if (style === V2MenuActionItemStyle.Link)
            return V2MenuActionItemStyle.Link;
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
    id;
    label;
    customId;
    style;
    url;
    description;
    emoji;
    disabled;
    constructor(options = {}) {
        if (options && typeof options === "object") {
            const source = typeof options.toJSON === "function" ? options.toJSON() : options;
            if (source.id !== undefined)
                this.id = source.id;
            if (source.label !== undefined)
                this.label = source.label;
            if (source.customId !== undefined || source.custom_id !== undefined) {
                this.customId = source.customId ?? source.custom_id;
            }
            if (source.style !== undefined)
                this.style = source.style;
            if (source.url !== undefined)
                this.url = source.url;
            if (source.description !== undefined)
                this.description = source.description;
            if (source.emoji !== undefined)
                this.emoji = source.emoji;
            if (source.disabled !== undefined)
                this.disabled = Boolean(source.disabled);
        }
    }
    setId(id) {
        this.id = id;
        return this;
    }
    setLabel(label) {
        this.label = label;
        return this;
    }
    setCustomId(customId) {
        this.customId = customId;
        return this;
    }
    setStyle(style) {
        this.style = style;
        return this;
    }
    setURL(url) {
        this.url = url;
        if (this.style === undefined) {
            this.style = V2MenuActionItemStyle.Link;
        }
        return this;
    }
    setDescription(description) {
        this.description = description;
        return this;
    }
    setEmoji(emoji) {
        this.emoji = emoji;
        return this;
    }
    setDisabled(disabled = true) {
        this.disabled = Boolean(disabled);
        return this;
    }
    toJSON(options = {}) {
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
                throw new Error(`[V2OverflowMenuBuilder] Link MenuActionItem requires a valid http(s)/discord URL (received: ${String(this.url)}).`);
            }
            if (validate && trimmedUrl.length > MAX_LINK_URL_LENGTH) {
                throw new Error(`[V2OverflowMenuBuilder] Link MenuActionItem URL exceeds ${MAX_LINK_URL_LENGTH} characters (${trimmedUrl.length}).`);
            }
            if (trimmedUrl) {
                payload.url = trimmedUrl;
            }
        }
        else {
            const id = this.customId !== undefined && this.customId !== null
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
        }
        else if (this.disabled !== undefined) {
            payload.disabled = Boolean(this.disabled);
        }
        return payload;
    }
}
exports.V2MenuActionItemBuilder = V2MenuActionItemBuilder;
/**
 * Fluent builder for a group inside an OverflowMenu (`type: 25`).
 * Official Discord schema serializes children under `components` (1-8 items, max 8 total across menu).
 */
class V2OverflowMenuGroupBuilder {
    label;
    components = [];
    constructor(labelOrOptions = {}) {
        if (typeof labelOrOptions === "string") {
            this.label = labelOrOptions;
        }
        else if (labelOrOptions && typeof labelOrOptions === "object") {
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
    setLabel(label) {
        this.label = label;
        return this;
    }
    addItem(itemOrConfig) {
        if (!itemOrConfig)
            return this;
        const item = itemOrConfig instanceof V2MenuActionItemBuilder
            ? itemOrConfig
            : new V2MenuActionItemBuilder(itemOrConfig);
        this.components.push(item);
        return this;
    }
    addItems(items) {
        if (!Array.isArray(items))
            return this;
        for (const item of items) {
            if (!item)
                continue;
            this.addItem(item);
        }
        return this;
    }
    addComponents(...components) {
        const flat = components.flat();
        return this.addItems(flat);
    }
    addLink(labelOrConfig, url, extra) {
        const cfg = typeof labelOrConfig === "string"
            ? {
                ...(extra && typeof extra === "object" ? extra : {}),
                label: labelOrConfig,
                url,
                style: V2MenuActionItemStyle.Link,
            }
            : { ...labelOrConfig, style: V2MenuActionItemStyle.Link };
        return this.addItem(cfg);
    }
    toJSON(options = {}) {
        const validate = options?.validate !== false;
        if (validate) {
            if (this.components.length === 0) {
                throw new Error("[V2OverflowMenuBuilder] OverflowMenu group requires at least 1 MenuActionItem.");
            }
            if (this.components.length > MAX_OVERFLOW_ITEMS) {
                throw new Error(`[V2OverflowMenuBuilder] OverflowMenu group cannot contain more than ${MAX_OVERFLOW_ITEMS} items (got ${this.components.length}).`);
            }
        }
        const hasLabel = this.label !== undefined && this.label !== null && String(this.label).trim().length > 0;
        return {
            ...(hasLabel ? { label: helpers_js_1.clipText(this.label, MAX_OVERFLOW_LABEL_LENGTH) } : {}),
            components: this.components.map((item) => item.toJSON(options)),
        };
    }
}
exports.V2OverflowMenuGroupBuilder = V2OverflowMenuGroupBuilder;
/**
 * Fluent builder for Discord Components V2 OverflowMenu (`type: 25`) aligned with the official
 * Discord Component Reference (1-8 groups, max 8 MenuActionItems across all groups, children in
 * `groups[].components`, no `custom_id`/`disabled` on `type: 25` itself).
 * Includes automatic degradation to Select/Link-Button fallback rows via `V2Adaptive`.
 */
class V2OverflowMenuBuilder {
    id;
    customId;
    disabled;
    placeholder = "⋯ Más acciones";
    groups = [];
    static from(input) {
        if (input instanceof V2OverflowMenuBuilder)
            return input;
        if (!input)
            return new V2OverflowMenuBuilder();
        const raw = typeof input.toJSON === "function" ? input.toJSON() : input;
        return new V2OverflowMenuBuilder(raw);
    }
    constructor(options = {}) {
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
                    if (!group)
                        continue;
                    if (group instanceof V2OverflowMenuGroupBuilder) {
                        this.groups.push(group);
                    }
                    else {
                        this.addGroup(group);
                    }
                }
            }
            if (Array.isArray(options.items)) {
                this.addItems(options.items);
            }
        }
    }
    setId(id) {
        this.id = id;
        return this;
    }
    /**
     * Stored internally as an optional seed for the fallback StringSelect custom_id.
     * Never emitted on the native `type: 25` JSON payload (disallowed by Discord API).
     */
    setCustomId(customId) {
        this.customId = customId;
        return this;
    }
    /**
     * Marks the fallback select as disabled and propagates `disabled: true` onto non-link
     * MenuActionItem (`type: 26`) entries during serialization.
     */
    setDisabled(disabled = true) {
        this.disabled = Boolean(disabled);
        return this;
    }
    setPlaceholder(placeholder) {
        this.placeholder = String(placeholder || "⋯ Más acciones");
        return this;
    }
    #ensureDefaultGroup() {
        const last = this.groups[this.groups.length - 1];
        if (last && !last.label)
            return last;
        const group = new V2OverflowMenuGroupBuilder();
        this.groups.push(group);
        return group;
    }
    addGroup(labelOrOptions, callbackOrItems) {
        const group = labelOrOptions instanceof V2OverflowMenuGroupBuilder
            ? labelOrOptions
            : new V2OverflowMenuGroupBuilder(labelOrOptions);
        if (typeof callbackOrItems === "function") {
            callbackOrItems(group);
        }
        else if (Array.isArray(callbackOrItems)) {
            group.addItems(callbackOrItems);
        }
        this.groups.push(group);
        return this;
    }
    addGroups(...groups) {
        for (const group of groups.flat()) {
            if (!group)
                continue;
            if (typeof group === "function") {
                const g = new V2OverflowMenuGroupBuilder();
                const returned = group(g);
                this.groups.push(returned instanceof V2OverflowMenuGroupBuilder ? returned : g);
            }
            else {
                this.addGroup(group);
            }
        }
        return this;
    }
    addItem(itemOrConfig) {
        if (!itemOrConfig)
            return this;
        this.#ensureDefaultGroup().addItem(itemOrConfig);
        return this;
    }
    addItems(items) {
        if (!Array.isArray(items))
            return this;
        for (const item of items) {
            if (!item)
                continue;
            this.addItem(item);
        }
        return this;
    }
    addLink(labelOrConfig, url, extra) {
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
    toJSON(options = {}) {
        const validate = options?.validate !== false;
        const total = this.itemCount;
        if (validate) {
            if (this.groups.length === 0 || total === 0) {
                throw new Error("[V2OverflowMenuBuilder] OverflowMenu requires at least 1 group and 1 item.");
            }
            if (this.groups.length > MAX_OVERFLOW_GROUPS) {
                throw new Error(`[V2OverflowMenuBuilder] OverflowMenu cannot contain more than ${MAX_OVERFLOW_GROUPS} groups (got ${this.groups.length}).`);
            }
            if (total > MAX_OVERFLOW_ITEMS) {
                throw new Error(`[V2OverflowMenuBuilder] OverflowMenu cannot contain more than ${MAX_OVERFLOW_ITEMS} total items across all groups (got ${total}).`);
            }
        }
        const itemOpts = {
            validate,
            forceDisabled: Boolean(this.disabled || options?.forceDisabled),
        };
        const payload = {
            type: OVERFLOW_MENU_TYPE,
            groups: this.groups.map((group) => group.toJSON(itemOpts)),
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
    toNativeBuilder(options = {}) {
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
    toFallbackComponents(fallbackOptions = {}) {
        const mode = String(fallbackOptions.mode || "select").toLowerCase();
        const raw = this.toJSON({
            validate: fallbackOptions.validate !== false,
            forceDisabled: Boolean(this.disabled || fallbackOptions.disabled),
        });
        const getGroupItems = (group) => Array.isArray(group?.components) ? group.components : Array.isArray(group?.items) ? group.items : [];
        if (mode === "buttons") {
            const buttons = [];
            for (const group of raw.groups) {
                for (const item of getGroupItems(group)) {
                    const btn = new discord_js_1.ButtonBuilder();
                    if (item.label)
                        btn.setLabel(item.label);
                    if (item.emoji)
                        btn.setEmoji(item.emoji);
                    if (item.disabled || this.disabled || fallbackOptions.disabled) {
                        btn.setDisabled(true);
                    }
                    if (item.style === V2MenuActionItemStyle.Link) {
                        btn.setStyle(discord_js_1.ButtonStyle.Link).setURL(item.url);
                    }
                    else {
                        btn
                            .setStyle(item.style === V2MenuActionItemStyle.Danger
                            ? discord_js_1.ButtonStyle.Danger
                            : discord_js_1.ButtonStyle.Secondary)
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
                        if (item.label)
                            btn.setLabel(item.label);
                        if (item.emoji)
                            btn.setEmoji(item.emoji);
                        if (item.disabled || this.disabled || fallbackOptions.disabled) {
                            btn.setDisabled(true);
                        }
                        linkButtons.push(btn);
                    }
                    continue;
                }
                if (selectOptions.length >= 25)
                    continue;
                const label = item.label || item.custom_id || "Acción";
                const option = new discord_js_1.StringSelectMenuOptionBuilder()
                    .setLabel(helpers_js_1.clipText(label, 100))
                    .setValue(String(item.custom_id));
                const desc = groupLabel && item.description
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
            const selectCustomId = fallbackOptions.customId || `${OVERFLOW_FALLBACK_SELECT_PREFIX}${this.customId || shortToken()}`;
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
exports.V2OverflowMenuBuilder = V2OverflowMenuBuilder;
/**
 * Fluent proxy returned by `ComponentsV2Builder#addOverflowSection(...)` or `addSection` callbacks.
 */
class OverflowMenuProxy {
    #parent;
    #menu;
    constructor(parent, menu) {
        this.#parent = parent;
        this.#menu = menu;
    }
    setId(id) {
        this.#menu.setId(id);
        return this;
    }
    setCustomId(customId) {
        this.#menu.setCustomId(customId);
        return this;
    }
    setDisabled(disabled = true) {
        this.#menu.setDisabled(disabled);
        return this;
    }
    setPlaceholder(placeholder) {
        this.#menu.setPlaceholder(placeholder);
        return this;
    }
    addGroup(labelOrOptions, callbackOrItems) {
        this.#menu.addGroup(labelOrOptions, callbackOrItems);
        return this;
    }
    addGroups(...groups) {
        this.#menu.addGroups(...groups);
        return this;
    }
    addItem(itemOrConfig) {
        this.#menu.addItem(itemOrConfig);
        return this;
    }
    addItems(items) {
        this.#menu.addItems(items);
        return this;
    }
    addLink(labelOrConfig, url, extra) {
        this.#menu.addLink(labelOrConfig, url, extra);
        return this;
    }
    toBuilder() {
        return this.#menu;
    }
    toNativeBuilder(options) {
        return this.#menu.toNativeBuilder(options);
    }
    toJSON(options) {
        return this.#menu.toJSON(options);
    }
    end() {
        return this.#parent;
    }
}
exports.OverflowMenuProxy = OverflowMenuProxy;
//# sourceMappingURL=overflow.js.map