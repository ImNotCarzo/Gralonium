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
exports.sanitizeAttachmentName = sanitizeAttachmentName;
exports.splitTextIntoChunks = splitTextIntoChunks;
exports.normalizeTextInput = normalizeTextInput;
exports.normalizeSectionTextBuilders = normalizeSectionTextBuilders;
const path_1 = __importStar(require("path"));
const discord_js_1 = __importStar(require("discord.js"));
const helpers_js_1 = __importStar(require("./helpers.js"));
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