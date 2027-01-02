"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sanitizeAttachmentName = sanitizeAttachmentName;
exports.splitTextIntoChunks = splitTextIntoChunks;
exports.normalizeTextInput = normalizeTextInput;
exports.normalizeSectionTextBuilders = normalizeSectionTextBuilders;
const path_1 = require("path");
const discord_js_1 = require("discord.js");
const helpers_js_1 = require("./helpers.js");
function sanitizeAttachmentName(name, fallback = "file.bin") {
    const raw = String(name || "").trim();
    if (!raw)
        return fallback;
    const base = path_1.basename(raw).replace(/\s+/g, "_");
    return base || fallback;
}
function splitTextIntoChunks(text, maxChunkSize) {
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
        if (piece.length > 0)
            chunks.push(piece);
        remaining = remaining.slice(sliceAt).replace(/^\n+/, "");
    }
    if (remaining.length > 0) {
        chunks.push(remaining);
    }
    return chunks;
}
function normalizeTextInput(content, options = {}) {
    if (content instanceof discord_js_1.TextDisplayBuilder) {
        return content.data?.content ?? "";
    }
    if (Array.isArray(content)) {
        const lines = content
            .filter((line) => line !== false && line !== null && line !== undefined)
            .map((line) => (line instanceof discord_js_1.TextDisplayBuilder ? line.data?.content ?? "" : String(line)))
            .filter((line) => line.trim().length > 0);
        return lines.join(options.joinWith ?? "\n");
    }
    return content;
}
function normalizeSectionTextBuilders(texts, options = {}) {
    const textBuilders = [];
    if (Array.isArray(texts) && texts.some((item) => item instanceof discord_js_1.TextDisplayBuilder)) {
        for (const item of texts) {
            if (!item)
                continue;
            if (item instanceof discord_js_1.TextDisplayBuilder) {
                textBuilders.push(item);
            }
            else {
                const str = String(item).trim();
                if (str)
                    textBuilders.push(new discord_js_1.TextDisplayBuilder().setContent(str));
            }
        }
    }
    else {
        const normalized = normalizeTextInput(texts, options);
        if (!helpers_js_1.validateTextContent(normalized, options)) {
            return null;
        }
        const finalText = options.maxLength ? helpers_js_1.clipText(normalized, options.maxLength) : String(normalized);
        textBuilders.push(new discord_js_1.TextDisplayBuilder().setContent(finalText));
    }
    if (textBuilders.length === 0) {
        if (options.ignoreEmpty)
            return null;
        throw new Error("[ComponentsV2Builder] Section requires at least one non-empty text display.");
    }
    if (textBuilders.length > 3) {
        const merged = textBuilders.map((tb) => tb.data?.content || "").filter(Boolean).join("\n");
        textBuilders.length = 0;
        textBuilders.push(new discord_js_1.TextDisplayBuilder().setContent(merged));
    }
    return textBuilders;
}
//# sourceMappingURL=text-utils.js.map