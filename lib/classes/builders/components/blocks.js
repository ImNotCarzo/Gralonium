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
exports.setColor = setColor;
exports.setSpoiler = setSpoiler;
exports.addContainer = addContainer;
exports.outside = outside;
exports.inside = inside;
exports.addText = addText;
exports.addFields = addFields;
exports.addSectionBlock = addSectionBlock;
exports.addQuote = addQuote;
exports.addSmartText = addSmartText;
exports.addSection = addSection;
exports.addOverflowSection = addOverflowSection;
exports.addCollapsible = addCollapsible;
exports.addGallery = addGallery;
exports.addAttachment = addAttachment;
exports.addFile = addFile;
exports.addSeparator = addSeparator;
const discord_js_1 = __importStar(require("discord.js"));
const helpers_js_1 = __importStar(require("./helpers.js"));
const overflow_js_1 = __importStar(require("./overflow.js"));
const collapsible_js_1 = __importStar(require("./collapsible.js"));
const text_utils_js_1 = __importStar(require("./text-utils.js"));
const serializer_js_1 = __importStar(require("./serializer.js"));
const interactions_js_1 = __importStar(require("./interactions.js"));
const text_js_1 = __importStar(require("./text.js"));
const path_1 = __importStar(require("path"));
const ComponentsV2Builder_js_1 = require("../ComponentsV2Builder.js");
function setColor(builder, state, color) {
    if (color === null) {
        state.activeContainerEntry.builder.clearAccentColor();
        return builder;
    }
    const resolved = helpers_js_1.resolveAccentColor(color);
    if (resolved !== null) {
        state.activeContainerEntry.builder.setAccentColor(resolved);
    }
    return builder;
}
function setSpoiler(builder, state, spoiler = true) {
    state.activeContainerEntry.builder.setSpoiler(Boolean(spoiler));
    return builder;
}
function addContainer(builder, state, options = {}) {
    serializer_js_1.flushPendingRow(state);
    const nextEntry = serializer_js_1.createContainerEntry(options);
    if (!state.activeContainerEntry.hasContent &&
        !state.activeContainerEntry.attached &&
        state.topLevel.length === 0) {
        state.activeContainerEntry = nextEntry;
    }
    else {
        state.activeContainerEntry = nextEntry;
        serializer_js_1.ensureContainerAttached(state, nextEntry);
    }
    state.placement = "inside";
    state.lastKindByTarget.inside = null;
    return builder;
}
function outside(builder, state) {
    serializer_js_1.flushPendingRow(state);
    state.placement = "outside";
    return builder;
}
function inside(builder, state, options = {}) {
    serializer_js_1.flushPendingRow(state);
    if (options?.new || options?.newContainer) {
        return builder.addContainer(options);
    }
    state.placement = "inside";
    if (options && (options.color !== undefined || options.accentColor !== undefined)) {
        builder.setColor((options.color !== undefined ? options.color : options.accentColor));
    }
    if (options?.spoiler !== undefined) {
        builder.setSpoiler(options.spoiler);
    }
    return builder;
}
function addText(builder, state, content, options = {}) {
    if (content instanceof discord_js_1.TextDisplayBuilder) {
        serializer_js_1.appendComponent(state, content, "text");
        return builder;
    }
    const normalized = text_utils_js_1.normalizeTextInput(content, options);
    if (!helpers_js_1.validateTextContent(normalized, options)) {
        return builder;
    }
    const finalText = options.maxLength ? helpers_js_1.clipText(normalized, options.maxLength) : String(normalized);
    if (!helpers_js_1.validateTextContent(finalText, options)) {
        return builder;
    }
    const textComponent = new discord_js_1.TextDisplayBuilder().setContent(finalText);
    serializer_js_1.appendComponent(state, textComponent, "text");
    return builder;
}
function addFields(builder, rows, options = {}) {
    const formatted = text_js_1.V2Text.fields(rows, options);
    if (!formatted)
        return builder;
    return builder.addText(formatted, options);
}
function addSectionBlock(builder, state, heading, rows, options = {}) {
    const formatted = text_js_1.V2Text.sectionBlock(heading, rows, options);
    if (!formatted)
        return builder;
    const targetHasContent = state.placement === "outside"
        ? state.topLevel.some((e) => e.kind !== "container")
        : state.activeContainerEntry.hasContent;
    const wantsSeparator = options.separator !== false;
    const lastKind = state.lastKindByTarget[state.placement];
    if (targetHasContent && wantsSeparator && lastKind !== "separator") {
        const spacing = typeof options.separator === "string" ? options.separator : "small";
        builder.addSeparator(spacing, true);
    }
    return builder.addText(formatted, options);
}
function addQuote(builder, text, options = {}) {
    if (options.ignoreEmpty && (text === undefined || text === null || String(text).trim() === "")) {
        return builder;
    }
    const quoted = text_js_1.V2Text.quote(text, options.maxLength, options.fallback);
    if (!quoted)
        return builder;
    return builder.addText(quoted, options);
}
function addSmartText(builder, state, text, options = {}) {
    const raw = String(text ?? "");
    if (raw.trim().length === 0) {
        if (options.ignoreEmpty)
            return builder;
        helpers_js_1.validateTextContent(raw, options);
    }
    const budgetLeft = builder.remainingChars;
    const hardLimit = options.maxLength ?? helpers_js_1.SAFE_V2_TEXT_LENGTH;
    const effectiveLimit = Math.max(0, Math.min(hardLimit, budgetLeft));
    const candidate = options.codeBlock ? `\`\`\`${options.codeBlock}\n${raw}\n\`\`\`` : raw;
    if (candidate.length <= effectiveLimit && effectiveLimit > 0) {
        return builder.addText(candidate);
    }
    const overflow = options.overflow || "file";
    if (overflow === "clip") {
        if (effectiveLimit <= 0)
            return builder;
        const clipped = helpers_js_1.clipText(raw, effectiveLimit);
        return builder.addText(clipped, { ignoreEmpty: true });
    }
    if (overflow === "split") {
        const chunkSize = Math.min(options.chunkSize ?? 1900, helpers_js_1.SAFE_V2_TEXT_LENGTH);
        const chunks = text_utils_js_1.splitTextIntoChunks(raw, chunkSize);
        const overflowChunks = [];
        for (const chunk of chunks) {
            const canFitChars = builder.remainingChars;
            const canFitComponents = builder.remainingComponents;
            if (chunk.length <= canFitChars && canFitComponents >= 2) {
                builder.addText(chunk);
            }
            else {
                overflowChunks.push(chunk);
            }
        }
        if (overflowChunks.length > 0) {
            const leftover = overflowChunks.join("\n\n");
            if (options.fallbackToFile !== false) {
                builder.addFile(Buffer.from(raw, "utf8"), {
                    name: options.filename || "output.txt",
                    description: options.fileDescription,
                    spoiler: options.spoiler,
                });
            }
            else if (builder.remainingChars > 10) {
                builder.addText(helpers_js_1.clipText(leftover, builder.remainingChars), { ignoreEmpty: true });
            }
        }
        return builder;
    }
    // overflow === "file"
    const filename = options.filename || "output.txt";
    const notice = options.overflowNotice ?? `-# Contenido completo adjunto en \`${text_utils_js_1.sanitizeAttachmentName(filename, "output.txt")}\`.`;
    if (options.preview !== false) {
        const codePrefix = options.codeBlock ? `\`\`\`${options.codeBlock}\n` : "";
        const codeSuffix = options.codeBlock ? "\n```" : "";
        const overhead = codePrefix.length + codeSuffix.length + (notice ? notice.length + 2 : 0);
        const maxPreviewLen = Math.min(options.previewLimit ?? 600, Math.max(0, effectiveLimit - overhead));
        if (maxPreviewLen >= 40) {
            const clippedPreview = helpers_js_1.clipText(raw, maxPreviewLen);
            const body = `${codePrefix}${clippedPreview}${codeSuffix}${notice ? `\n${notice}` : ""}`;
            builder.addText(body, { ignoreEmpty: true });
        }
        else if (notice && notice.length <= effectiveLimit) {
            builder.addText(notice, { ignoreEmpty: true });
        }
    }
    return builder.addFile(Buffer.from(raw, "utf8"), {
        name: filename,
        description: options.fileDescription,
        spoiler: options.spoiler,
    });
}
function addSection(builder, state, texts, accessoryOrOptions = {}) {
    let options = {};
    let thumbnailAccessory = null;
    let buttonAccessory = null;
    let overflowBuilder = null;
    if (accessoryOrOptions instanceof discord_js_1.ThumbnailBuilder) {
        thumbnailAccessory = accessoryOrOptions;
    }
    else if (accessoryOrOptions instanceof discord_js_1.ButtonBuilder) {
        buttonAccessory = accessoryOrOptions;
    }
    else if (interactions_js_1.isOverflowInput(accessoryOrOptions)) {
        overflowBuilder = interactions_js_1.resolveOverflowInput(builder, accessoryOrOptions);
    }
    else if (accessoryOrOptions && typeof accessoryOrOptions === "object") {
        options = accessoryOrOptions;
        if (options.thumbnail instanceof discord_js_1.ThumbnailBuilder) {
            thumbnailAccessory = options.thumbnail;
        }
        else if (options.thumbnail) {
            const thumbCfg = typeof options.thumbnail === "string" ? { url: options.thumbnail } : options.thumbnail;
            if (thumbCfg && helpers_js_1.isValidMediaUrl(thumbCfg.url)) {
                thumbnailAccessory = new discord_js_1.ThumbnailBuilder().setURL(thumbCfg.url.trim());
                const desc = thumbCfg.description ?? options.thumbnailDescription;
                if (desc)
                    thumbnailAccessory.setDescription(String(desc));
                const spoiler = thumbCfg.spoiler ?? options.thumbnailSpoiler;
                if (spoiler !== undefined)
                    thumbnailAccessory.setSpoiler(Boolean(spoiler));
                const rawSize = thumbCfg.size ?? options.thumbnailSize;
                if (rawSize !== undefined && rawSize !== null) {
                    const resolvedSize = helpers_js_1.resolveThumbnailSize(rawSize);
                    if (resolvedSize !== null) {
                        if (typeof thumbnailAccessory.setSize === "function") {
                            thumbnailAccessory.setSize(resolvedSize);
                        }
                        else {
                            thumbnailAccessory.data.size = resolvedSize;
                        }
                    }
                }
            }
        }
        if (!thumbnailAccessory && options.button) {
            buttonAccessory = interactions_js_1.createButton(options.button);
        }
        if (options.overflow !== undefined && options.overflow !== null) {
            overflowBuilder = interactions_js_1.resolveOverflowInput(builder, options.overflow, options);
        }
    }
    const textBuilders = text_utils_js_1.normalizeSectionTextBuilders(texts, options);
    if (!textBuilders)
        return builder;
    if (overflowBuilder) {
        const descriptor = {
            textBuilders,
            overflowBuilder,
            fallbackConfig: options.overflowFallback === undefined ? "select" : options.overflowFallback,
            fallbackPlaceholder: options.overflowPlaceholder ?? options.placeholder,
            thumbnailAccessory,
            buttonAccessory,
        };
        serializer_js_1.appendComponent(state, descriptor, "overflowSection");
        return builder;
    }
    if (!thumbnailAccessory && !buttonAccessory) {
        if (options.fallbackToText !== false) {
            for (const tb of textBuilders) {
                serializer_js_1.appendComponent(state, tb, "text");
            }
            return builder;
        }
        throw new Error("[ComponentsV2Builder] Section requires a valid thumbnail URL, button, or overflow accessory.");
    }
    const section = new discord_js_1.SectionBuilder().addTextDisplayComponents(...textBuilders);
    if (thumbnailAccessory) {
        section.setThumbnailAccessory(thumbnailAccessory);
    }
    else if (buttonAccessory) {
        section.setButtonAccessory(buttonAccessory);
    }
    serializer_js_1.appendComponent(state, section, "section");
    return builder;
}
function addOverflowSection(builder, state, texts, options = {}) {
    const textBuilders = text_utils_js_1.normalizeSectionTextBuilders(texts, options);
    const menu = new overflow_js_1.V2OverflowMenuBuilder({
        id: options.id,
        customId: options.customId,
        disabled: options.disabled,
        placeholder: options.overflowPlaceholder ?? options.placeholder,
    });
    if (textBuilders) {
        serializer_js_1.appendComponent(state, {
            textBuilders,
            overflowBuilder: menu,
            fallbackConfig: options.overflowFallback === undefined ? "select" : options.overflowFallback,
            fallbackPlaceholder: options.overflowPlaceholder ?? options.placeholder,
            thumbnailAccessory: null,
            buttonAccessory: null,
        }, "overflowSection");
    }
    return new overflow_js_1.OverflowMenuProxy(builder, menu);
}
function addCollapsible(builder, state, itemsOrCallbackOrBuilder, options = {}) {
    if (state.disallowCollapsible) {
        throw new RangeError("[ComponentsV2Builder] A Collapsible cannot be placed inside another Collapsible.");
    }
    const subBuilderFactory = () => {
        const sub = new ComponentsV2Builder_js_1.ComponentsV2Builder({
            safeMentions: state.defaultSafeMentions,
            disallowCollapsible: true,
        });
        sub.outside();
        return sub;
    };
    const onFiles = (files) => {
        state.files.push(...files);
    };
    if (itemsOrCallbackOrBuilder === undefined) {
        const collapsible = new collapsible_js_1.V2CollapsibleBuilder({
            id: options.id,
            subBuilderFactory,
            onFiles,
        });
        serializer_js_1.appendComponent(state, collapsible, "collapsible");
        return new collapsible_js_1.CollapsibleProxy(builder, collapsible);
    }
    let collapsible;
    if (itemsOrCallbackOrBuilder instanceof collapsible_js_1.V2CollapsibleBuilder) {
        collapsible = itemsOrCallbackOrBuilder;
    }
    else if (typeof itemsOrCallbackOrBuilder === "function") {
        collapsible = new collapsible_js_1.V2CollapsibleBuilder({
            id: options.id,
            subBuilderFactory,
            onFiles,
        });
        itemsOrCallbackOrBuilder(collapsible);
    }
    else if (Array.isArray(itemsOrCallbackOrBuilder)) {
        collapsible = new collapsible_js_1.V2CollapsibleBuilder({
            id: options.id,
            items: itemsOrCallbackOrBuilder,
            subBuilderFactory,
            onFiles,
        });
    }
    else if ((typeof discord_js_1.CollapsibleBuilder === "function" &&
        itemsOrCallbackOrBuilder instanceof discord_js_1.CollapsibleBuilder) ||
        typeof itemsOrCallbackOrBuilder?.toJSON === "function") {
        collapsible = collapsible_js_1.V2CollapsibleBuilder.from(itemsOrCallbackOrBuilder, {
            subBuilderFactory,
            onFiles,
        });
    }
    else {
        throw new TypeError("[ComponentsV2Builder] Invalid argument passed to addCollapsible().");
    }
    serializer_js_1.appendComponent(state, collapsible, "collapsible");
    return builder;
}
function addGallery(builder, state, itemsOrUrl, options = {}) {
    if (itemsOrUrl instanceof discord_js_1.MediaGalleryBuilder) {
        serializer_js_1.appendComponent(state, itemsOrUrl, "gallery");
        return builder;
    }
    const rawList = Array.isArray(itemsOrUrl) ? itemsOrUrl : [itemsOrUrl];
    const validItems = [];
    for (const entry of rawList) {
        if (!entry) {
            if (options.ignoreEmpty || options.ignoreInvalid)
                continue;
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
            if (options.ignoreInvalid)
                continue;
            throw new Error(`[ComponentsV2Builder] Invalid media URL for MediaGallery: ${String(url)}`);
        }
        const item = new discord_js_1.MediaGalleryItemBuilder().setURL(url.trim());
        const desc = cfg.description ?? options.description;
        if (desc)
            item.setDescription(String(desc));
        const spoiler = cfg.spoiler ?? options.spoiler;
        if (spoiler !== undefined)
            item.setSpoiler(Boolean(spoiler));
        validItems.push(item);
    }
    if (validItems.length === 0) {
        if (options.ignoreEmpty || options.ignoreInvalid)
            return builder;
        throw new Error("[ComponentsV2Builder] MediaGallery requires at least one valid media item.");
    }
    if (validItems.length > 10 && !options.autoSplit) {
        throw new Error("[ComponentsV2Builder] A MediaGallery cannot contain more than 10 items.");
    }
    for (let i = 0; i < validItems.length; i += 10) {
        const slice = validItems.slice(i, i + 10);
        const gallery = new discord_js_1.MediaGalleryBuilder().addItems(...slice);
        serializer_js_1.appendComponent(state, gallery, "gallery");
    }
    return builder;
}
function addAttachment(state, source, options = {}) {
    if (source instanceof discord_js_1.AttachmentBuilder) {
        if (options.name)
            source.setName(text_utils_js_1.sanitizeAttachmentName(options.name));
        if (options.description)
            source.setDescription(String(options.description));
        state.files.push(source);
        return;
    }
    const defaultName = typeof source === "string" ? path_1.basename(source) : "file.bin";
    const filename = text_utils_js_1.sanitizeAttachmentName(options.name || defaultName);
    const attachmentOptions = { name: filename };
    if (options.description)
        attachmentOptions.description = String(options.description);
    const attachment = new discord_js_1.AttachmentBuilder(source, attachmentOptions);
    state.files.push(attachment);
}
function addFile(builder, state, source, options = {}) {
    if (source instanceof discord_js_1.FileBuilder) {
        serializer_js_1.appendComponent(state, source, "file");
        return builder;
    }
    let attachmentUrl;
    if (typeof source === "string" && /^attachment:\/\/[^\s/]+$/i.test(source.trim())) {
        attachmentUrl = source.trim();
        if (options.attachment) {
            builder.addAttachment(options.attachment, options);
        }
    }
    else if (source instanceof discord_js_1.AttachmentBuilder) {
        const name = text_utils_js_1.sanitizeAttachmentName(options.name || source.name || "file.bin");
        if (!source.name)
            source.setName(name);
        builder.addAttachment(source, { ...options, name });
        attachmentUrl = `attachment://${source.name}`;
    }
    else {
        const defaultName = typeof source === "string" ? path_1.basename(source) : "file.bin";
        const name = text_utils_js_1.sanitizeAttachmentName(options.name || defaultName);
        builder.addAttachment(source, { ...options, name });
        attachmentUrl = `attachment://${name}`;
    }
    const fileBuilder = new discord_js_1.FileBuilder().setURL(attachmentUrl);
    if (options.spoiler !== undefined) {
        fileBuilder.setSpoiler(Boolean(options.spoiler));
    }
    serializer_js_1.appendComponent(state, fileBuilder, "file");
    return builder;
}
function addSeparator(builder, state, spacing = "small", divider = true) {
    let spacingArg = spacing;
    let dividerArg = divider;
    if (spacing && typeof spacing === "object") {
        spacingArg = spacing.spacing ?? "small";
        dividerArg = spacing.divider !== undefined ? Boolean(spacing.divider) : true;
    }
    const size = spacingArg === "large" || spacingArg === discord_js_1.SeparatorSpacingSize.Large
        ? discord_js_1.SeparatorSpacingSize.Large
        : discord_js_1.SeparatorSpacingSize.Small;
    const separator = new discord_js_1.SeparatorBuilder().setSpacing(size).setDivider(Boolean(dividerArg));
    serializer_js_1.appendComponent(state, separator, "separator");
    return builder;
}
//# sourceMappingURL=blocks.js.map