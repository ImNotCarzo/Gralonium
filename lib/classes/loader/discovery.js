"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.collectModules = collectModules;
const promises_1 = require("node:fs/promises");
const node_module_1 = require("node:module");
const node_path_1 = require("node:path");
const node_url_1 = require("node:url");
const GroupBuilder_js_1 = require("../builders/GroupBuilder.js");
const EventBuilder_js_1 = require("../builders/EventBuilder.js");
const V2PersistentRouter_js_1 = require("../views/V2PersistentRouter.js");
// TypeScript otherwise rewrites import() to require() in CommonJS output.
const importESM = new Function("specifier", "return import(specifier)");
let revision = 0;
async function discover(dir, files) {
    const entries = await (0, promises_1.readdir)(dir, { withFileTypes: true });
    // Preserve deterministic registration/alias precedence across platforms.
    entries.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
    for (const entry of entries) {
        if (entry.isDirectory())
            await discover((0, node_path_1.join)(dir, entry.name), files);
        else if (/\.(?:c|m)?js$/.test(entry.name))
            files.push((0, node_path_1.join)(dir, entry.name));
    }
}
function isDirectModule(item) {
    return item instanceof V2PersistentRouter_js_1.V2PersistentRouter || item?.data instanceof GroupBuilder_js_1.GroupBuilder ||
        (typeof item?.code === "function" && Boolean(item.data || item.name));
}
function normalize(item) {
    if (!item || typeof item !== "object")
        return null;
    if (item instanceof V2PersistentRouter_js_1.V2PersistentRouter)
        return item;
    if (!item.data && typeof item.name === "string" && typeof item.code === "function") {
        return { data: new EventBuilder_js_1.EventBuilder({ name: item.name, once: Boolean(item.once), description: item.description }), code: item.code };
    }
    return item;
}
async function collectModules(dir, reload) {
    const files = [];
    try {
        await discover(dir, files);
    }
    catch (error) {
        if (error.code === "ENOENT")
            throw new Error(`Path not found: ${dir}`);
        throw error;
    }
    // A per-load parent avoids retaining old modules via this file's module.children.
    const load = (0, node_module_1.createRequire)(__filename);
    const cacheKeys = new Set();
    for (const file of files) {
        if (file.endsWith(".mjs"))
            continue;
        const key = load.resolve(file);
        cacheKeys.add(key);
        if (reload)
            delete load.cache[key];
    }
    const suffix = reload ? `?reload=${++revision}` : "";
    const collected = [];
    for (const file of files) {
        const exports = file.endsWith(".mjs") ? await importESM((0, node_url_1.pathToFileURL)(file).href + suffix) : load(file);
        // Support both exports.data = { data, code } and module.exports = { data, code }.
        const exported = exports?.default ?? exports;
        const data = exports?.data ?? exported?.data;
        // Helper files can export arbitrary arrays; only infer a batch for module-shaped entries.
        const direct = Array.isArray(exported)
            ? exported.every(item => isDirectModule(item) || item?.data instanceof V2PersistentRouter_js_1.V2PersistentRouter)
            : isDirectModule(exported);
        const mod = direct ? exported : data;
        if (!mod)
            continue;
        for (const item of Array.isArray(mod) ? mod : [mod]) {
            const module = normalize(item);
            if (module)
                collected.push({ module, file });
        }
    }
    return { collected, cacheKeys };
}
//# sourceMappingURL=discovery.js.map