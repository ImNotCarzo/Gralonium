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
exports.HAS_NATIVE_COLLAPSIBLE = exports.HAS_NATIVE_OVERFLOW = void 0;
exports.createContainerEntry = createContainerEntry;
exports.addComponentToContainer = addComponentToContainer;
exports.ensureContainerAttached = ensureContainerAttached;
exports.flushPendingRow = flushPendingRow;
exports.appendDirect = appendDirect;
exports.appendComponent = appendComponent;
exports.ensureActionRow = ensureActionRow;
exports.nodeContainsOverflow = nodeContainsOverflow;
exports.hasOverflowMenu = hasOverflowMenu;
exports.canAnyOverflowFallback = canAnyOverflowFallback;
exports.resolveUseFallback = resolveUseFallback;
exports.buildMixedActionRowFallback = buildMixedActionRowFallback;
exports.buildMixedActionRowNative = buildMixedActionRowNative;
exports.buildOverflowSectionFallback = buildOverflowSectionFallback;
exports.buildOverflowSectionNative = buildOverflowSectionNative;
exports.wrapRaw = wrapRaw;
exports.createStyledContainer = createStyledContainer;
exports.buildRawContainer = buildRawContainer;
exports.buildComponentsInternal = buildComponentsInternal;
exports.snapshotComponents = snapshotComponents;
exports.buildComponents = buildComponents;
exports.buildToJSON = buildToJSON;
exports.buildPayload = buildPayload;
const discord_js_1 = __importStar(require("discord.js"));
const helpers_js_1 = __importStar(require("./helpers.js"));
const V2Adaptive_js_1 = __importStar(require("../../views/V2Adaptive.js"));
exports.HAS_NATIVE_OVERFLOW = typeof discord_js_1.OverflowMenuBuilder === "function" &&
    typeof discord_js_1.SectionBuilder?.prototype?.setOverflowMenuAccessory === "function";
exports.HAS_NATIVE_COLLAPSIBLE = typeof discord_js_1.CollapsibleBuilder === "function" &&
    typeof discord_js_1.ContainerBuilder?.prototype?.addCollapsibleComponents === "function";
function createContainerEntry(options = {}) {
    const container = new discord_js_1.ContainerBuilder();
    const colorInput = options.color !== undefined ? options.color : options.accentColor;
    if (colorInput !== undefined && colorInput !== null) {
        const resolved = helpers_js_1.resolveAccentColor(colorInput);
        if (resolved !== null)
            container.setAccentColor(resolved);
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
function addComponentToContainer(c, kind, component) {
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
            if (exports.HAS_NATIVE_COLLAPSIBLE && typeof c.addCollapsibleComponents === "function") {
                c.addCollapsibleComponents(component);
            }
            else {
                throw new TypeError("[ComponentsV2Builder] Native CollapsibleBuilder requires discord.js >= 14.29.0.");
            }
            break;
        default:
            throw new TypeError(`[ComponentsV2Builder] Unsupported component kind: ${String(kind)}`);
    }
}
function ensureContainerAttached(state, entry) {
    if (!entry.attached) {
        state.topLevel.push(entry);
        entry.attached = true;
    }
}
function flushPendingRow(state) {
    if (!state.currentRowItems.length) {
        state.currentRowItems = [];
        state.currentRowPlacement = null;
        return;
    }
    const placement = state.currentRowPlacement || "inside";
    const items = [...state.currentRowItems];
    const hasOverflow = items.some((it) => it.kind === "overflow");
    state.currentRowItems = [];
    state.currentRowPlacement = null;
    if (hasOverflow) {
        appendDirect(state, { items }, "mixedActionRow", placement);
        return;
    }
    const row = new discord_js_1.ActionRowBuilder();
    for (const item of items) {
        row.addComponents(item.component);
    }
    appendDirect(state, row, "actionRow", placement);
}
function appendDirect(state, component, kind, placement = state.placement) {
    if (placement === "outside") {
        if (kind === "overflowSection") {
            state.topLevel.push({ kind: "outsideOverflowSection", descriptor: component });
        }
        else if (kind === "mixedActionRow") {
            state.topLevel.push({ kind: "outsideMixedActionRow", descriptor: component });
        }
        else if (kind === "collapsible") {
            state.topLevel.push({ kind: "outsideCollapsible", collapsible: component });
        }
        else {
            state.topLevel.push({ kind: "outside", component });
        }
        state.lastKindByTarget.outside = kind;
        return;
    }
    const entry = state.activeContainerEntry;
    ensureContainerAttached(state, entry);
    entry.hasContent = true;
    if (kind === "overflowSection") {
        entry.hasOverflow = true;
        entry.items.push({ kind: "overflowSection", descriptor: component });
        state.lastKindByTarget.inside = kind;
        return;
    }
    if (kind === "mixedActionRow") {
        entry.hasOverflow = true;
        entry.items.push({ kind: "mixedActionRow", descriptor: component });
        state.lastKindByTarget.inside = kind;
        return;
    }
    if (kind === "collapsible") {
        entry.hasCollapsible = true;
        entry.items.push({ kind: "collapsible", component });
        state.lastKindByTarget.inside = kind;
        return;
    }
    if (Array.isArray(entry.items)) {
        entry.items.push({ kind, component });
    }
    addComponentToContainer(entry.builder, kind, component);
    state.lastKindByTarget.inside = kind;
}
function appendComponent(state, component, kind) {
    flushPendingRow(state);
    appendDirect(state, component, kind, state.placement);
}
function ensureActionRow(state) {
    if (state.currentRowPlacement && state.currentRowPlacement !== state.placement) {
        flushPendingRow(state);
    }
    if (state.currentRowItems.length >= 5) {
        flushPendingRow(state);
    }
    if (!state.currentRowPlacement) {
        state.currentRowPlacement = state.placement;
    }
}
function nodeContainsOverflow(node) {
    if (!node || typeof node !== "object")
        return false;
    const raw = typeof node.toJSON === "function" ? (() => { try {
        return node.toJSON({ validate: false });
    }
    catch {
        return null;
    } })() : node.data ?? node;
    if (!raw || typeof raw !== "object")
        return false;
    if (raw.type === helpers_js_1.OVERFLOW_MENU_TYPE)
        return true;
    if (raw.accessory && nodeContainsOverflow(raw.accessory))
        return true;
    if (Array.isArray(raw.components) && raw.components.some((c) => nodeContainsOverflow(c)))
        return true;
    if (Array.isArray(raw.items) && raw.items.some((it) => Array.isArray(it?.components) && it.components.some((c) => nodeContainsOverflow(c)))) {
        return true;
    }
    return false;
}
function hasOverflowMenu(state) {
    for (const entry of state.topLevel) {
        if (entry.kind === "outsideOverflowSection" || entry.kind === "outsideMixedActionRow")
            return true;
        if (entry.kind === "outsideCollapsible" && nodeContainsOverflow(entry.collapsible))
            return true;
        if (entry.kind === "container") {
            if (entry.hasOverflow)
                return true;
            if (entry.hasCollapsible && Array.isArray(entry.items)) {
                if (entry.items.some((it) => it.kind === "collapsible" && nodeContainsOverflow(it.component)))
                    return true;
            }
        }
    }
    if (state.currentRowItems.some((it) => it.kind === "overflow"))
        return true;
    return false;
}
function canAnyOverflowFallback(state) {
    for (const entry of state.topLevel) {
        if (entry.kind === "outsideOverflowSection") {
            if (entry.descriptor.fallbackConfig !== false && entry.descriptor.fallbackConfig !== "none") {
                return true;
            }
        }
        if (entry.kind === "outsideMixedActionRow") {
            if (entry.descriptor.items.some((it) => it.kind === "overflow" && it.fallbackConfig !== false && it.fallbackConfig !== "none")) {
                return true;
            }
        }
        if (entry.kind === "container" && entry.hasOverflow && Array.isArray(entry.items)) {
            for (const item of entry.items) {
                if (item.kind === "overflowSection" &&
                    item.descriptor.fallbackConfig !== false &&
                    item.descriptor.fallbackConfig !== "none") {
                    return true;
                }
                if (item.kind === "mixedActionRow" &&
                    item.descriptor.items.some((it) => it.kind === "overflow" && it.fallbackConfig !== false && it.fallbackConfig !== "none")) {
                    return true;
                }
            }
        }
    }
    return false;
}
function resolveUseFallback(buildOptions = {}) {
    if (buildOptions.forceNativeOverflow)
        return false;
    if (buildOptions.forceOverflowFallback)
        return true;
    return !V2Adaptive_js_1.V2Adaptive.isOverflowAvailable();
}
function buildMixedActionRowFallback(descriptor, validate = true) {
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
        }
        else if (item.kind === "overflow") {
            flushButtons();
            if (item.fallbackConfig !== false && item.fallbackConfig !== "none") {
                const cfg = typeof item.fallbackConfig === "object"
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
function buildMixedActionRowNative(descriptor, validate = true) {
    return {
        type: discord_js_1.ComponentType?.ActionRow ?? 1,
        components: descriptor.items.map((item) => item.kind === "overflow"
            ? item.overflowBuilder.toJSON({ validate })
            : typeof item.component?.toJSON === "function"
                ? item.component.toJSON()
                : item.component),
    };
}
function buildOverflowSectionFallback(descriptor, validate = true) {
    const out = [];
    if (descriptor.thumbnailAccessory || descriptor.buttonAccessory) {
        const section = new discord_js_1.SectionBuilder().addTextDisplayComponents(...descriptor.textBuilders);
        if (descriptor.thumbnailAccessory) {
            section.setThumbnailAccessory(descriptor.thumbnailAccessory);
        }
        else if (descriptor.buttonAccessory) {
            section.setButtonAccessory(descriptor.buttonAccessory);
        }
        out.push({ kind: "section", component: section });
    }
    else {
        for (const tb of descriptor.textBuilders) {
            out.push({ kind: "text", component: tb });
        }
    }
    if (descriptor.fallbackConfig !== false && descriptor.fallbackConfig !== "none") {
        const cfg = typeof descriptor.fallbackConfig === "object"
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
function buildOverflowSectionNative(descriptor, validate = true) {
    if (validate && exports.HAS_NATIVE_OVERFLOW) {
        try {
            return new discord_js_1.SectionBuilder()
                .addTextDisplayComponents(...descriptor.textBuilders)
                .setOverflowMenuAccessory(descriptor.overflowBuilder.toNativeBuilder({ validate }))
                .toJSON();
        }
        catch {
            // Fall through to plain JSON if Shapeshift rejects custom lint test payloads.
        }
    }
    return {
        type: discord_js_1.ComponentType?.Section ?? 9,
        components: descriptor.textBuilders.map((tb) => tb.toJSON()),
        accessory: descriptor.overflowBuilder.toJSON({ validate }),
    };
}
function wrapRaw(raw) {
    return {
        ...raw,
        data: raw,
        toJSON() {
            return raw;
        },
    };
}
// Creates a ContainerBuilder preserving the accent color and spoiler of the original container.
function createStyledContainer(entry) {
    const container = new discord_js_1.ContainerBuilder();
    if (entry.builder.data?.accent_color !== undefined && entry.builder.data?.accent_color !== null) {
        container.setAccentColor(entry.builder.data.accent_color);
    }
    if (entry.builder.data?.spoiler !== undefined) {
        container.setSpoiler(Boolean(entry.builder.data.spoiler));
    }
    return container;
}
// Builds a raw JSON container preserving accent color and spoiler.
function buildRawContainer(entry, components) {
    return {
        type: discord_js_1.ComponentType?.Container ?? 17,
        ...(entry.builder.data?.accent_color !== undefined && entry.builder.data?.accent_color !== null
            ? { accent_color: entry.builder.data.accent_color }
            : {}),
        ...(entry.builder.data?.spoiler !== undefined ? { spoiler: Boolean(entry.builder.data.spoiler) } : {}),
        components,
    };
}
function buildComponentsInternal(state, buildOptions = {}, includePendingRow = false) {
    const useFallback = resolveUseFallback(buildOptions);
    const validate = buildOptions.validate !== false;
    const result = [];
    for (const entry of state.topLevel) {
        if (entry.kind === "container") {
            if (!entry.hasContent)
                continue;
            if ((!entry.hasOverflow && !entry.hasCollapsible) || !Array.isArray(entry.items)) {
                result.push(entry.builder);
                continue;
            }
            if (!entry.hasOverflow &&
                entry.hasCollapsible &&
                exports.HAS_NATIVE_COLLAPSIBLE &&
                !entry.items.some((it) => it.kind === "collapsible" && nodeContainsOverflow(it.component))) {
                const nativeContainer = createStyledContainer(entry);
                let allNative = true;
                for (const item of entry.items) {
                    if (item.kind === "collapsible") {
                        const builtCollapsible = item.component.toNativeBuilder({ validate });
                        if (builtCollapsible instanceof discord_js_1.CollapsibleBuilder) {
                            addComponentToContainer(nativeContainer, "collapsible", builtCollapsible);
                        }
                        else {
                            allNative = false;
                            break;
                        }
                    }
                    else {
                        addComponentToContainer(nativeContainer, item.kind, item.component);
                    }
                }
                if (allNative) {
                    result.push(nativeContainer);
                    continue;
                }
            }
            if (useFallback) {
                const fallbackContainer = createStyledContainer(entry);
                let canStayNativeContainer = true;
                const expandedItems = [];
                for (const item of entry.items) {
                    if (item.kind === "overflowSection") {
                        expandedItems.push(...buildOverflowSectionFallback(item.descriptor, validate));
                    }
                    else if (item.kind === "mixedActionRow") {
                        expandedItems.push(...buildMixedActionRowFallback(item.descriptor, validate));
                    }
                    else if (item.kind === "collapsible") {
                        if (exports.HAS_NATIVE_COLLAPSIBLE && !nodeContainsOverflow(item.component)) {
                            expandedItems.push({ kind: "collapsible", component: item.component.toNativeBuilder({ validate }) });
                        }
                        else {
                            canStayNativeContainer = false;
                            expandedItems.push(item);
                        }
                    }
                    else {
                        expandedItems.push(item);
                    }
                }
                if (canStayNativeContainer) {
                    for (const expanded of expandedItems) {
                        addComponentToContainer(fallbackContainer, expanded.kind, expanded.component);
                    }
                    result.push(fallbackContainer);
                }
                else {
                    const rawChildren = expandedItems.map((expanded) => {
                        if (expanded.kind === "collapsible")
                            return expanded.component.toJSON({ validate });
                        return typeof expanded.component?.toJSON === "function"
                            ? expanded.component.toJSON()
                            : expanded.component;
                    });
                    result.push(wrapRaw(buildRawContainer(entry, rawChildren)));
                }
                continue;
            }
            const serializedChildren = [];
            for (const item of entry.items) {
                if (item.kind === "overflowSection") {
                    serializedChildren.push(buildOverflowSectionNative(item.descriptor, validate));
                }
                else if (item.kind === "mixedActionRow") {
                    serializedChildren.push(buildMixedActionRowNative(item.descriptor, validate));
                }
                else if (item.kind === "collapsible") {
                    serializedChildren.push(item.component.toJSON({ validate }));
                }
                else {
                    serializedChildren.push(typeof item.component?.toJSON === "function" ? item.component.toJSON() : item.component);
                }
            }
            result.push(wrapRaw(buildRawContainer(entry, serializedChildren)));
            continue;
        }
        if (entry.kind === "outsideOverflowSection") {
            if (useFallback) {
                for (const expanded of buildOverflowSectionFallback(entry.descriptor, validate)) {
                    result.push(expanded.component);
                }
            }
            else {
                result.push(wrapRaw(buildOverflowSectionNative(entry.descriptor, validate)));
            }
            continue;
        }
        if (entry.kind === "outsideMixedActionRow") {
            if (useFallback) {
                for (const expanded of buildMixedActionRowFallback(entry.descriptor, validate)) {
                    result.push(expanded.component);
                }
            }
            else {
                result.push(wrapRaw(buildMixedActionRowNative(entry.descriptor, validate)));
            }
            continue;
        }
        if (entry.kind === "outsideCollapsible") {
            if (exports.HAS_NATIVE_COLLAPSIBLE && !nodeContainsOverflow(entry.collapsible)) {
                result.push(entry.collapsible.toNativeBuilder({ validate }));
            }
            else {
                result.push(wrapRaw(entry.collapsible.toJSON({ validate })));
            }
            continue;
        }
        result.push(entry.component);
    }
    if (includePendingRow && state.currentRowItems.length) {
        const hasOverflow = state.currentRowItems.some((it) => it.kind === "overflow");
        if (hasOverflow) {
            if (useFallback) {
                for (const expanded of buildMixedActionRowFallback({ items: state.currentRowItems }, false)) {
                    result.push(expanded.component);
                }
            }
            else {
                result.push(wrapRaw(buildMixedActionRowNative({ items: state.currentRowItems }, false)));
            }
        }
        else {
            const pendingRow = new discord_js_1.ActionRowBuilder();
            for (const it of state.currentRowItems)
                pendingRow.addComponents(it.component);
            result.push(pendingRow);
        }
    }
    return result;
}
function snapshotComponents(state) {
    return buildComponentsInternal(state, { validate: false }, true);
}
function buildComponents(state, options = {}) {
    flushPendingRow(state);
    const result = buildComponentsInternal(state, options, false);
    if (result.length === 0 && state.topLevel.length === 0) {
        return [state.activeContainerEntry.builder];
    }
    return result;
}
function buildToJSON(state, options = {}) {
    return buildComponents(state, options).map((comp) => (typeof comp?.toJSON === "function" ? comp.toJSON() : comp));
}
function buildPayload(builder, state, options = {}) {
    const useFallback = resolveUseFallback(options);
    const components = builder.build({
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
    const mergedFiles = [...state.files, ...extraFiles];
    const payload = {
        components,
        flags,
    };
    if (mergedFiles.length > 0) {
        payload.files = mergedFiles;
    }
    const useSafeMentions = options.safeMentions !== undefined ? options.safeMentions : state.defaultSafeMentions;
    if (options.allowedMentions !== undefined) {
        payload.allowedMentions = options.allowedMentions;
    }
    else if (useSafeMentions) {
        payload.allowedMentions = { parse: [], repliedUser: false };
    }
    if (hasOverflowMenu(state)) {
        V2Adaptive_js_1.V2Adaptive.attachOverflowSource(payload, {
            builder,
            options,
            usedNativeOverflow: !useFallback,
            canFallback: canAnyOverflowFallback(state),
        });
    }
    return payload;
}
//# sourceMappingURL=serializer.js.map