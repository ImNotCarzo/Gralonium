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
exports.SelectMenuProxy = void 0;
exports.isOverflowInput = isOverflowInput;
exports.resolveOverflowInput = resolveOverflowInput;
exports.createButton = createButton;
exports.addButton = addButton;
exports.addOverflowMenu = addOverflowMenu;
exports.addButtons = addButtons;
exports.addSelectMenu = addSelectMenu;
exports.addSelectRow = addSelectRow;
exports.addUserSelectMenu = addUserSelectMenu;
exports.addRoleSelectMenu = addRoleSelectMenu;
exports.addChannelSelectMenu = addChannelSelectMenu;
exports.addMentionableSelectMenu = addMentionableSelectMenu;
exports.addComponent = addComponent;
const discord_js_1 = __importStar(require("discord.js"));
const helpers_js_1 = __importStar(require("./helpers.js"));
const overflow_js_1 = __importStar(require("./overflow.js"));
const collapsible_js_1 = __importStar(require("./collapsible.js"));
const StyleMapper_js_1 = __importStar(require("./StyleMapper.js"));
const serializer_js_1 = require("./serializer.js");
const SELECT_TYPE_MAP = {
    string: "string",
    user: "user",
    role: "role",
    channel: "channel",
    mentionable: "mentionable",
};
/**
 * Proxy for configuring a StringSelectMenuBuilder using chained `.addOption(...)`
 * and returning to the parent ComponentsV2Builder with `.end()`.
 */
class SelectMenuProxy {
    #parent;
    #menu;
    constructor(parent, menu) {
        this.#parent = parent;
        this.#menu = menu;
    }
    /**
     * Adds an option to the select menu.
     * Supports positional args `(label, value, description?, emoji?, isDefault?)`
     * or an option object `{ label, value, description, emoji, default }`.
     */
    addOption(labelOrOption, value, description, emoji, isDefault) {
        const currentCount = this.#menu.options ? this.#menu.options.length : 0;
        helpers_js_1.validateSelectMenuOptions(currentCount + 1);
        let optionBuilder;
        if (labelOrOption instanceof discord_js_1.StringSelectMenuOptionBuilder) {
            optionBuilder = labelOrOption;
        }
        else {
            const cfg = labelOrOption && typeof labelOrOption === "object"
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
                if (parsedEmoji)
                    optionBuilder.setEmoji(parsedEmoji);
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
    addOptions(options) {
        if (!Array.isArray(options))
            return this;
        for (const item of options) {
            if (!item)
                continue;
            if (Array.isArray(item)) {
                this.addOption(item[0], item[1], item[2], item[3], item[4]);
            }
            else {
                this.addOption(item);
            }
        }
        return this;
    }
    setPlaceholder(placeholder) {
        this.#menu.setPlaceholder(String(placeholder));
        return this;
    }
    setMinValues(min) {
        this.#menu.setMinValues(Number(min));
        return this;
    }
    setMaxValues(max) {
        this.#menu.setMaxValues(Number(max));
        return this;
    }
    setDisabled(disabled = true) {
        this.#menu.setDisabled(Boolean(disabled));
        return this;
    }
    /**
     * Finishes configuring the select menu and returns to the parent ComponentsV2Builder.
     */
    end() {
        return this.#parent;
    }
}
exports.SelectMenuProxy = SelectMenuProxy;
function isOverflowInput(item) {
    if (!item || typeof item !== "object")
        return false;
    if (item instanceof overflow_js_1.V2OverflowMenuBuilder)
        return true;
    if (typeof discord_js_1.OverflowMenuBuilder === "function" && item instanceof discord_js_1.OverflowMenuBuilder) {
        return true;
    }
    if (item?.data?.type === helpers_js_1.OVERFLOW_MENU_TYPE)
        return true;
    return item.type === "overflow" || item.type === helpers_js_1.OVERFLOW_MENU_TYPE || item.overflow !== undefined;
}
function resolveOverflowInput(builder, input, options = {}) {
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
        const proxy = new overflow_js_1.OverflowMenuProxy(builder, menu);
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
            return resolveOverflowInput(builder, payload, { ...options, ...input });
        }
        if (payload instanceof overflow_js_1.V2OverflowMenuBuilder)
            return payload;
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
function createButton(input, customIdArg, styleArg, urlArg, extraArg) {
    if (input instanceof discord_js_1.ButtonBuilder) {
        return input;
    }
    const cfg = input && typeof input === "object"
        ? input
        : {
            label: input,
            customId: customIdArg,
            style: styleArg,
            url: urlArg,
            ...(extraArg && typeof extraArg === "object" ? extraArg : {}),
        };
    const button = new discord_js_1.ButtonBuilder();
    const resolvedStyle = cfg.style !== undefined && cfg.style !== null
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
    }
    else if (isPremium) {
        if (!cfg.skuId) {
            throw new Error("[ComponentsV2Builder] Premium buttons require a valid skuId.");
        }
        button.setSKUId(String(cfg.skuId));
    }
    else {
        const id = cfg.customId ?? cfg.id ?? helpers_js_1.generateCustomId("btn");
        button.setCustomId(String(id));
    }
    if (cfg.disabled !== undefined) {
        button.setDisabled(Boolean(cfg.disabled));
    }
    return button;
}
function addButton(builder, state, labelOrConfig, customId, style, url, extraOptions) {
    const button = createButton(labelOrConfig, customId, style, url, extraOptions);
    (0, serializer_js_1.ensureActionRow)(state);
    state.currentRowItems.push({ kind: "button", component: button });
    return builder;
}
function addOverflowMenu(builder, state, menuOrCallbackOrConfig, options = {}) {
    const overflowBuilder = resolveOverflowInput(builder, menuOrCallbackOrConfig, options);
    (0, serializer_js_1.ensureActionRow)(state);
    state.currentRowItems.push({
        kind: "overflow",
        overflowBuilder,
        fallbackConfig: options.overflowFallback === undefined ? "select" : options.overflowFallback,
        fallbackPlaceholder: options.overflowPlaceholder ?? options.placeholder,
    });
    return builder;
}
function addButtons(builder, state, buttons, options = {}) {
    (0, serializer_js_1.flushPendingRow)(state);
    const list = (Array.isArray(buttons) ? buttons : []).filter(Boolean);
    if (list.length === 0)
        return builder;
    if (!options.autoWrap) {
        helpers_js_1.validateButtonCount(list.length);
    }
    for (let i = 0; i < list.length; i += 5) {
        const chunk = list.slice(i, i + 5);
        const rowItems = [];
        let hasOverflow = false;
        for (const item of chunk) {
            const entryItem = item;
            if (isOverflowInput(item)) {
                hasOverflow = true;
                rowItems.push({
                    kind: "overflow",
                    overflowBuilder: resolveOverflowInput(builder, item, options),
                    fallbackConfig: entryItem.overflowFallback !== undefined
                        ? entryItem.overflowFallback
                        : options.overflowFallback === undefined
                            ? "select"
                            : options.overflowFallback,
                    fallbackPlaceholder: entryItem.overflowPlaceholder ?? options.overflowPlaceholder ?? entryItem.placeholder ?? options.placeholder,
                });
            }
            else if (Array.isArray(item)) {
                rowItems.push({ kind: "button", component: createButton(item[0], item[1], item[2], item[3], item[4]) });
            }
            else {
                rowItems.push({ kind: "button", component: createButton(item) });
            }
        }
        if (hasOverflow) {
            (0, serializer_js_1.appendDirect)(state, { items: rowItems }, "mixedActionRow", state.placement);
        }
        else {
            const row = new discord_js_1.ActionRowBuilder();
            for (const entry of rowItems)
                row.addComponents(entry.component);
            (0, serializer_js_1.appendDirect)(state, row, "actionRow", state.placement);
        }
    }
    return builder;
}
function addSelectMenu(builder, state, customIdOrConfig, placeholder = "Select an option") {
    if (customIdOrConfig && typeof customIdOrConfig === "object") {
        return builder.addSelectRow(customIdOrConfig);
    }
    (0, serializer_js_1.flushPendingRow)(state);
    const select = new discord_js_1.StringSelectMenuBuilder()
        .setCustomId(String(customIdOrConfig || helpers_js_1.generateCustomId("select")))
        .setPlaceholder(String(placeholder));
    const row = new discord_js_1.ActionRowBuilder().addComponents(select);
    (0, serializer_js_1.appendDirect)(state, row, "actionRow", state.placement);
    return new SelectMenuProxy(builder, select);
}
function addSelectRow(builder, state, config = {}) {
    (0, serializer_js_1.flushPendingRow)(state);
    const type = SELECT_TYPE_MAP[String(config.type || "string").toLowerCase()] || "string";
    const customId = String(config.customId ?? config.id ?? helpers_js_1.generateCustomId("select"));
    let menu;
    switch (type) {
        case "user":
            menu = new discord_js_1.UserSelectMenuBuilder();
            if (Array.isArray(config.defaultUsers) && config.defaultUsers.length > 0) {
                menu.setDefaultUsers(config.defaultUsers);
            }
            else if (Array.isArray(config.defaultValues) && config.defaultValues.length > 0) {
                menu.setDefaultUsers(config.defaultValues);
            }
            break;
        case "role":
            menu = new discord_js_1.RoleSelectMenuBuilder();
            if (Array.isArray(config.defaultRoles) && config.defaultRoles.length > 0) {
                menu.setDefaultRoles(config.defaultRoles);
            }
            else if (Array.isArray(config.defaultValues) && config.defaultValues.length > 0) {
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
            }
            else if (Array.isArray(config.defaultValues) && config.defaultValues.length > 0) {
                menu.setDefaultChannels(config.defaultValues);
            }
            break;
        case "mentionable":
            menu = new discord_js_1.MentionableSelectMenuBuilder();
            if (Array.isArray(config.defaultValues) && config.defaultValues.length > 0) {
                menu.setDefaultValues(config.defaultValues);
            }
            else {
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
            const proxy = new SelectMenuProxy(builder, menu);
            if (Array.isArray(config.options) && config.options.length > 0) {
                proxy.addOptions(config.options);
            }
            break;
        }
    }
    menu.setCustomId(customId);
    if (config.placeholder)
        menu.setPlaceholder(String(config.placeholder));
    if (config.minValues !== undefined)
        menu.setMinValues(Number(config.minValues));
    if (config.maxValues !== undefined)
        menu.setMaxValues(Number(config.maxValues));
    if (config.disabled !== undefined)
        menu.setDisabled(Boolean(config.disabled));
    const row = new discord_js_1.ActionRowBuilder().addComponents(menu);
    (0, serializer_js_1.appendDirect)(state, row, "actionRow", state.placement);
    return builder;
}
function addUserSelectMenu(builder, configOrCustomId, options = {}) {
    const cfg = typeof configOrCustomId === "string" ? { ...options, customId: configOrCustomId } : { ...configOrCustomId };
    return builder.addSelectRow({ ...cfg, type: "user" });
}
function addRoleSelectMenu(builder, configOrCustomId, options = {}) {
    const cfg = typeof configOrCustomId === "string" ? { ...options, customId: configOrCustomId } : { ...configOrCustomId };
    return builder.addSelectRow({ ...cfg, type: "role" });
}
function addChannelSelectMenu(builder, configOrCustomId, options = {}) {
    const cfg = typeof configOrCustomId === "string" ? { ...options, customId: configOrCustomId } : { ...configOrCustomId };
    return builder.addSelectRow({ ...cfg, type: "channel" });
}
function addMentionableSelectMenu(builder, configOrCustomId, options = {}) {
    const cfg = typeof configOrCustomId === "string" ? { ...options, customId: configOrCustomId } : { ...configOrCustomId };
    return builder.addSelectRow({ ...cfg, type: "mentionable" });
}
function addComponent(builder, state, component) {
    if (!component)
        return builder;
    (0, serializer_js_1.flushPendingRow)(state);
    if (component instanceof discord_js_1.ContainerBuilder) {
        state.topLevel.push({ kind: "container", builder: component, hasContent: true, attached: true });
        return builder;
    }
    const type = component?.data?.type;
    if (component instanceof discord_js_1.TextDisplayBuilder || type === (discord_js_1.ComponentType?.TextDisplay ?? 10)) {
        (0, serializer_js_1.appendDirect)(state, component, "text", state.placement);
    }
    else if (component instanceof discord_js_1.SeparatorBuilder || type === (discord_js_1.ComponentType?.Separator ?? 14)) {
        (0, serializer_js_1.appendDirect)(state, component, "separator", state.placement);
    }
    else if (component instanceof discord_js_1.SectionBuilder || type === (discord_js_1.ComponentType?.Section ?? 9)) {
        (0, serializer_js_1.appendDirect)(state, component, "section", state.placement);
    }
    else if (component instanceof discord_js_1.MediaGalleryBuilder || type === (discord_js_1.ComponentType?.MediaGallery ?? 12)) {
        (0, serializer_js_1.appendDirect)(state, component, "gallery", state.placement);
    }
    else if (component instanceof discord_js_1.FileBuilder || type === (discord_js_1.ComponentType?.File ?? 13)) {
        (0, serializer_js_1.appendDirect)(state, component, "file", state.placement);
    }
    else if (component instanceof collapsible_js_1.V2CollapsibleBuilder ||
        (typeof discord_js_1.CollapsibleBuilder === "function" && component instanceof discord_js_1.CollapsibleBuilder) ||
        type === helpers_js_1.COLLAPSIBLE_TYPE) {
        if (state.disallowCollapsible) {
            throw new RangeError("[ComponentsV2Builder] A Collapsible cannot be placed inside another Collapsible.");
        }
        const wrapped = component instanceof collapsible_js_1.V2CollapsibleBuilder
            ? component
            : collapsible_js_1.V2CollapsibleBuilder.from(component);
        (0, serializer_js_1.appendDirect)(state, wrapped, "collapsible", state.placement);
    }
    else if (component instanceof discord_js_1.ActionRowBuilder || type === (discord_js_1.ComponentType?.ActionRow ?? 1)) {
        (0, serializer_js_1.appendDirect)(state, component, "actionRow", state.placement);
    }
    else {
        state.topLevel.push({ kind: "outside", component });
    }
    return builder;
}
//# sourceMappingURL=interactions.js.map