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
exports.COLOR_PICKER_TYPE = exports.MENU_ACTION_ITEM_TYPE = exports.OVERFLOW_MENU_TYPE = exports.COLLAPSIBLE_TYPE = exports.CHECKBOX_TYPE = exports.CHECKBOX_GROUP_TYPE = exports.RADIO_GROUP_TYPE = exports.FILE_UPLOAD_TYPE = exports.LABEL_TYPE = exports.MAX_V2_TOP_LEVEL_COMPONENTS = exports.MAX_V2_COMPONENTS = exports.SAFE_V2_TEXT_LENGTH = exports.MAX_V2_TEXT_LENGTH = void 0;
exports.resolveThumbnailSize = resolveThumbnailSize;
exports.validateTextContent = validateTextContent;
exports.validateButtonCount = validateButtonCount;
exports.validateSelectMenuOptions = validateSelectMenuOptions;
exports.generateCustomId = generateCustomId;
exports.resolveAccentColor = resolveAccentColor;
exports.isValidMediaUrl = isValidMediaUrl;
exports.isValidLinkUrl = isValidLinkUrl;
exports.parseEmoji = parseEmoji;
exports.clipText = clipText;
exports.isV2ComponentType = isV2ComponentType;
exports.countTextLength = countTextLength;
exports.countComponents = countComponents;
exports.disableComponents = disableComponents;
exports.disableMessageComponents = disableMessageComponents;
const discord_js_1 = __importStar(require("discord.js"));
const crypto_1 = __importStar(require("crypto"));
const MAX_V2_TEXT_LENGTH = 4000;
exports.MAX_V2_TEXT_LENGTH = MAX_V2_TEXT_LENGTH;
const SAFE_V2_TEXT_LENGTH = 3950;
exports.SAFE_V2_TEXT_LENGTH = SAFE_V2_TEXT_LENGTH;
const MAX_V2_COMPONENTS = 40;
exports.MAX_V2_COMPONENTS = MAX_V2_COMPONENTS;
const MAX_V2_TOP_LEVEL_COMPONENTS = 10;
exports.MAX_V2_TOP_LEVEL_COMPONENTS = MAX_V2_TOP_LEVEL_COMPONENTS;
const LABEL_TYPE = 18;
exports.LABEL_TYPE = LABEL_TYPE;
const FILE_UPLOAD_TYPE = 19;
exports.FILE_UPLOAD_TYPE = FILE_UPLOAD_TYPE;
const RADIO_GROUP_TYPE = 21;
exports.RADIO_GROUP_TYPE = RADIO_GROUP_TYPE;
const CHECKBOX_GROUP_TYPE = 22;
exports.CHECKBOX_GROUP_TYPE = CHECKBOX_GROUP_TYPE;
const CHECKBOX_TYPE = 23;
exports.CHECKBOX_TYPE = CHECKBOX_TYPE;
const COLLAPSIBLE_TYPE = 24;
exports.COLLAPSIBLE_TYPE = COLLAPSIBLE_TYPE;
const OVERFLOW_MENU_TYPE = 25;
exports.OVERFLOW_MENU_TYPE = OVERFLOW_MENU_TYPE;
const MENU_ACTION_ITEM_TYPE = 26;
exports.MENU_ACTION_ITEM_TYPE = MENU_ACTION_ITEM_TYPE;
const COLOR_PICKER_TYPE = 28;
exports.COLOR_PICKER_TYPE = COLOR_PICKER_TYPE;
const THUMBNAIL_SIZE_MAP = Object.freeze({
    "large-responsive": 0,
    largeresponsive: 0,
    large_responsive: 0,
    default: 0,
    large: 1,
    "medium-responsive": 2,
    mediumresponsive: 2,
    medium_responsive: 2,
    medium: 3,
    small: 4,
});
/**
 * Resolves a numeric ThumbnailSize (0..4) or friendly string name into Discord's ThumbnailSize enum integer.
 */
function resolveThumbnailSize(size) {
    if (size === undefined || size === null || size === "")
        return null;
    if (typeof size === "number") {
        if (Number.isInteger(size) && size >= 0 && size <= 4) {
            return size;
        }
        throw new RangeError(`[ComponentsV2Builder] Thumbnail size must be an integer between 0 and 4 (received ${size}).`);
    }
    const key = String(size).trim().toLowerCase();
    if (Object.prototype.hasOwnProperty.call(THUMBNAIL_SIZE_MAP, key)) {
        return THUMBNAIL_SIZE_MAP[key];
    }
    throw new TypeError(`[ComponentsV2Builder] Invalid thumbnail size: ${String(size)}`);
}
const COLOR_PRESETS = (() => {
    const map = new Map();
    if (discord_js_1.Colors && typeof discord_js_1.Colors === "object") {
        for (const [key, val] of Object.entries(discord_js_1.Colors)) {
            if (typeof val === "number")
                map.set(key.toLowerCase(), val);
        }
    }
    map.set("primary", 0x5865f2);
    map.set("info", 0x5865f2);
    map.set("success", 0x57f287);
    map.set("warning", 0xfee75c);
    map.set("danger", 0xed4245);
    map.set("error", 0xed4245);
    map.set("dark", 0x2b2d31);
    return map;
})();
const V2_COMPONENT_TYPES = new Set([
    discord_js_1.ComponentType?.Section ?? 9,
    discord_js_1.ComponentType?.TextDisplay ?? 10,
    discord_js_1.ComponentType?.Thumbnail ?? 11,
    discord_js_1.ComponentType?.MediaGallery ?? 12,
    discord_js_1.ComponentType?.File ?? 13,
    discord_js_1.ComponentType?.Separator ?? 14,
    discord_js_1.ComponentType?.Container ?? 17,
    discord_js_1.ComponentType?.Collapsible ?? COLLAPSIBLE_TYPE,
    discord_js_1.ComponentType?.OverflowMenu ?? OVERFLOW_MENU_TYPE,
    discord_js_1.ComponentType?.MenuActionItem ?? MENU_ACTION_ITEM_TYPE,
].filter((v) => typeof v === "number"));
const SELECT_COMPONENT_TYPES = new Set([
    discord_js_1.ComponentType?.StringSelect ?? 3,
    discord_js_1.ComponentType?.UserSelect ?? 5,
    discord_js_1.ComponentType?.RoleSelect ?? 6,
    discord_js_1.ComponentType?.MentionableSelect ?? 7,
    discord_js_1.ComponentType?.ChannelSelect ?? 8,
].filter((v) => typeof v === "number"));
/**
 * Validates that text content is non-empty.
 * Throws a descriptive error if validation fails.
 */
function validateTextContent(content, options) {
    if (options?.ignoreEmpty && (content === undefined || content === null || (typeof content === "string" && content.trim().length === 0))) {
        return false;
    }
    if (typeof content !== "string" || content.trim().length === 0) {
        throw new Error("[ComponentsV2Builder] Text content must be a non-empty string.");
    }
    return true;
}
/**
 * Validates that a button row does not exceed 5 buttons.
 */
function validateButtonCount(count) {
    if (count > 5) {
        throw new Error("[ComponentsV2Builder] An ActionRow cannot contain more than 5 buttons.");
    }
}
/**
 * Validates that a select menu does not exceed 25 options.
 */
function validateSelectMenuOptions(count) {
    if (count > 25) {
        throw new Error("[ComponentsV2Builder] A StringSelectMenu cannot have more than 25 options.");
    }
}
/**
 * Generates a unique custom ID with an optional prefix.
 */
function generateCustomId(prefix) {
    const base = prefix ? `${prefix}_` : "cv2_";
    if (typeof crypto_1.randomUUID === "function") {
        return `${base}${crypto_1.randomUUID()}`;
    }
    return `${base}${Date.now()}_${Math.random().toString(36).slice(2)}`;
}
/**
 * Resolves a color input (hex string, RGB tuple, integer, or preset name) to a 24-bit RGB integer.
 */
function resolveAccentColor(color, fallback) {
    if (color === undefined || color === null || color === "") {
        return fallback !== undefined && fallback !== null ? resolveAccentColor(fallback) : null;
    }
    if (typeof color === "number") {
        if (Number.isInteger(color) && color >= 0 && color <= 0xffffff) {
            return color;
        }
        if (fallback !== undefined && fallback !== null)
            return resolveAccentColor(fallback);
        throw new RangeError(`[ComponentsV2Builder] Accent color integer must be between 0x000000 and 0xffffff (received ${color}).`);
    }
    if (Array.isArray(color) && color.length === 3) {
        const [r, g, b] = color.map(Number);
        if ([r, g, b].every((n) => Number.isInteger(n) && n >= 0 && n <= 255)) {
            return (r << 16) + (g << 8) + b;
        }
        if (fallback !== undefined && fallback !== null)
            return resolveAccentColor(fallback);
        throw new RangeError("[ComponentsV2Builder] RGB tuple must contain 3 integers between 0 and 255.");
    }
    if (typeof color === "string") {
        const trimmed = color.trim();
        const preset = COLOR_PRESETS.get(trimmed.toLowerCase());
        if (preset !== undefined)
            return preset;
        const hex = trimmed.replace(/^(?:#|0x)/i, "");
        if (/^[0-9a-f]{6}$/i.test(hex)) {
            return Number.parseInt(hex, 16);
        }
        if (/^[0-9a-f]{3}$/i.test(hex)) {
            const expanded = hex
                .split("")
                .map((c) => c + c)
                .join("");
            return Number.parseInt(expanded, 16);
        }
    }
    if (fallback !== undefined && fallback !== null) {
        return resolveAccentColor(fallback);
    }
    throw new TypeError(`[ComponentsV2Builder] Invalid accent color: ${String(color)}`);
}
/**
 * Checks whether a URL is valid for Discord media components (http://, https://, attachment://).
 */
function isValidMediaUrl(url) {
    if (typeof url !== "string")
        return false;
    const trimmed = url.trim();
    if (!trimmed || /\s/.test(trimmed))
        return false;
    if (/^attachment:\/\/[^\s/]+$/i.test(trimmed))
        return true;
    if (!/^https?:\/\//i.test(trimmed))
        return false;
    try {
        const parsed = new URL(trimmed);
        return (parsed.protocol === "http:" || parsed.protocol === "https:") && Boolean(parsed.hostname);
    }
    catch {
        return false;
    }
}
/**
 * Checks whether a URL is valid for Discord link buttons (http://, https://, discord://).
 */
function isValidLinkUrl(url) {
    if (typeof url !== "string")
        return false;
    const trimmed = url.trim();
    if (!trimmed || /\s/.test(trimmed))
        return false;
    if (!/^(https?|discord):\/\//i.test(trimmed))
        return false;
    try {
        const parsed = new URL(trimmed);
        return ["http:", "https:", "discord:"].includes(parsed.protocol);
    }
    catch {
        return false;
    }
}
/**
 * Parses an emoji input (unicode string, custom Discord markup `<:name:id>` / `<a:name:id>`,
 * snowflake ID, `name:id`, or `{ id, name, animated }`) into APIMessageComponentEmoji.
 */
function parseEmoji(emoji) {
    if (!emoji)
        return null;
    if (typeof emoji === "object") {
        const parsed = {};
        if (emoji.id)
            parsed.id = String(emoji.id);
        if (emoji.name)
            parsed.name = String(emoji.name);
        if (emoji.animated !== undefined)
            parsed.animated = Boolean(emoji.animated);
        return parsed.id || parsed.name ? parsed : null;
    }
    const raw = String(emoji).trim();
    if (!raw)
        return null;
    const markupMatch = raw.match(/^<(a)?:([a-zA-Z0-9_~]+):(\d{15,22})>$/);
    if (markupMatch) {
        return {
            animated: Boolean(markupMatch[1]),
            name: markupMatch[2],
            id: markupMatch[3],
        };
    }
    const colonMatch = raw.match(/^(?:(a):)?([a-zA-Z0-9_~]+):(\d{15,22})$/);
    if (colonMatch) {
        return {
            animated: Boolean(colonMatch[1]),
            name: colonMatch[2],
            id: colonMatch[3],
        };
    }
    if (/^\d{15,22}$/.test(raw)) {
        return { id: raw };
    }
    return { name: raw };
}
/**
 * Clips text to a maximum length, appending an ellipsis when truncated.
 */
function clipText(text, maxLen = SAFE_V2_TEXT_LENGTH, fallback = "") {
    const str = String(text ?? "").trim();
    if (!str)
        return fallback;
    if (!Number.isFinite(maxLen) || maxLen <= 0)
        return "";
    if (str.length <= maxLen)
        return str;
    if (maxLen <= 1)
        return str.slice(0, maxLen);
    return `${str.slice(0, maxLen - 1)}…`;
}
function toPlainComponent(component) {
    if (!component || typeof component !== "object")
        return component;
    if (typeof component.toJSON === "function")
        return component.toJSON();
    return JSON.parse(JSON.stringify(component));
}
function isV2ComponentType(type) {
    return V2_COMPONENT_TYPES.has(type);
}
function sumTextNode(node) {
    if (!node || typeof node !== "object")
        return 0;
    const data = typeof node.toJSON === "function" ? node.toJSON() : node.data ?? node;
    let total = 0;
    if (data.type === (discord_js_1.ComponentType?.TextDisplay ?? 10) && typeof data.content === "string") {
        total += data.content.length;
    }
    const children = node.components ?? data.components;
    if (Array.isArray(children)) {
        for (const child of children) {
            total += sumTextNode(child);
        }
    }
    const items = node.items ?? data.items;
    if (Array.isArray(items)) {
        for (const item of items) {
            const itemData = item && typeof item.toJSON === "function" ? item.toJSON() : item?.data ?? item;
            if (Array.isArray(itemData?.components)) {
                for (const child of itemData.components) {
                    total += sumTextNode(child);
                }
            }
        }
    }
    return total;
}
/**
 * Counts total characters across all TextDisplay components in a component list.
 */
function countTextLength(components) {
    if (!Array.isArray(components))
        return 0;
    let total = 0;
    for (const comp of components) {
        total += sumTextNode(comp);
    }
    return total;
}
function countComponentNode(node) {
    if (!node || typeof node !== "object")
        return 0;
    const data = typeof node.toJSON === "function" ? node.toJSON() : node.data ?? node;
    const nodeType = data.type ?? node.type;
    let total = 1;
    // Per official Discord docs: Collapsible counts itself + inner components (CollapsibleItems don't count).
    if (nodeType === (discord_js_1.ComponentType?.Collapsible ?? COLLAPSIBLE_TYPE)) {
        const items = node.items ?? data.items;
        if (Array.isArray(items)) {
            for (const item of items) {
                if (!item || typeof item !== "object")
                    continue;
                const itemData = typeof item.toJSON === "function" ? item.toJSON() : item.data ?? item;
                const itemChildren = item.components ?? itemData.components;
                if (Array.isArray(itemChildren)) {
                    for (const child of itemChildren) {
                        total += countComponentNode(child);
                    }
                }
            }
        }
        return total;
    }
    // Per official Discord docs: OverflowMenu counts itself + MenuActionItems (group wrappers don't count).
    if (nodeType === (discord_js_1.ComponentType?.OverflowMenu ?? OVERFLOW_MENU_TYPE)) {
        const groups = node.groups ?? data.groups;
        if (Array.isArray(groups)) {
            for (const group of groups) {
                if (!group || typeof group !== "object")
                    continue;
                const groupChildren = group.components ?? group.items;
                if (Array.isArray(groupChildren)) {
                    for (const item of groupChildren) {
                        total += item && typeof item === "object" ? countComponentNode(item) : 1;
                    }
                }
            }
        }
        return total;
    }
    const children = node.components ?? data.components;
    if (Array.isArray(children)) {
        for (const child of children) {
            total += countComponentNode(child);
        }
    }
    const accessory = node.accessory ?? data.accessory;
    if (accessory && typeof accessory === "object") {
        total += countComponentNode(accessory);
    }
    const items = node.items ?? data.items;
    if (Array.isArray(items)) {
        for (const item of items) {
            total += item && typeof item === "object" ? countComponentNode(item) : 1;
        }
    }
    return total;
}
/**
 * Counts total component nodes (including nested Container, Section, ActionRow, and MediaGallery items).
 */
function countComponents(components) {
    if (!Array.isArray(components))
        return 0;
    let total = 0;
    for (const comp of components) {
        total += countComponentNode(comp);
    }
    return total;
}
function disableNodeInPlace(node, options) {
    if (!node || typeof node !== "object")
        return node;
    const disableButtons = options?.disableButtons !== false;
    const disableSelects = options?.disableSelects !== false;
    const disableLinks = Boolean(options?.disableLinks);
    const disableOverflow = options?.disableOverflow !== false;
    if (node.type === (discord_js_1.ComponentType?.Button ?? 2)) {
        if (disableButtons && (disableLinks || node.style !== discord_js_1.ButtonStyle.Link)) {
            node.disabled = true;
        }
        return node;
    }
    if (SELECT_COMPONENT_TYPES.has(node.type)) {
        if (disableSelects) {
            node.disabled = true;
        }
        return node;
    }
    if (node.type === (discord_js_1.ComponentType?.MenuActionItem ?? MENU_ACTION_ITEM_TYPE)) {
        if (disableOverflow && (disableLinks || node.style !== 3)) {
            node.disabled = true;
        }
        return node;
    }
    if (node.type === (discord_js_1.ComponentType?.Collapsible ?? COLLAPSIBLE_TYPE)) {
        if (Array.isArray(node.items)) {
            node.items = node.items.map((item) => {
                if (!item || typeof item !== "object")
                    return item;
                return {
                    ...item,
                    components: Array.isArray(item.components)
                        ? item.components.map((child) => disableNodeInPlace(child, options))
                        : [],
                };
            });
        }
        return node;
    }
    if (node.type === (discord_js_1.ComponentType?.OverflowMenu ?? OVERFLOW_MENU_TYPE)) {
        // Official API does not allow `disabled` on OverflowMenu (type 25) itself; disable inner items instead.
        if (Array.isArray(node.groups)) {
            node.groups = node.groups.map((group) => {
                if (!group || typeof group !== "object")
                    return group;
                const nextGroup = { ...group };
                if (Array.isArray(group.components)) {
                    nextGroup.components = group.components.map((item) => disableNodeInPlace(item, options));
                }
                if (Array.isArray(group.items)) {
                    nextGroup.items = group.items.map((item) => disableNodeInPlace(item, options));
                }
                return nextGroup;
            });
        }
        if (Array.isArray(node.items)) {
            node.items = node.items.map((item) => disableNodeInPlace(item, options));
        }
        return node;
    }
    if (Array.isArray(node.components)) {
        node.components = node.components.map((child) => disableNodeInPlace(child, options));
    }
    if (node.accessory && typeof node.accessory === "object") {
        node.accessory = disableNodeInPlace(node.accessory, options);
    }
    return node;
}
/**
 * Recursively clones and disables buttons/selects in both V1 ActionRows and V2 Containers/Sections.
 */
function disableComponents(components, options = {}) {
    if (!Array.isArray(components) || !components.length)
        return [];
    return components.map((comp) => disableNodeInPlace(toPlainComponent(comp), options));
}
/**
 * Edits a Discord message to disable all interactive components (V1 or V2) recursively.
 */
async function disableMessageComponents(message, options = {}) {
    if (!message?.editable || !message.components?.length)
        return null;
    const components = disableComponents(message.components, options);
    const isV2 = Boolean(message.flags?.has?.(discord_js_1.MessageFlags?.IsComponentsV2) ||
        components.some((c) => isV2ComponentType(c?.type)));
    const editPayload = { components };
    if (isV2 && discord_js_1.MessageFlags?.IsComponentsV2 !== undefined) {
        editPayload.flags = discord_js_1.MessageFlags.IsComponentsV2;
    }
    return message.edit(editPayload).catch(() => null);
}
//# sourceMappingURL=helpers.js.map