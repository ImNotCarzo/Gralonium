"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Loader = exports.Types = void 0;
const InteractionBuilder_js_1 = require("./builders/InteractionBuilder.js");
const discord_js_1 = require("discord.js");
const CommandBuilder_js_1 = require("./builders/CommandBuilder.js");
const EventBuilder_js_1 = require("./builders/EventBuilder.js");
const GroupBuilder_js_1 = require("./builders/GroupBuilder.js");
const V2PersistentRouter_js_1 = require("./views/V2PersistentRouter.js");
const node_path_1 = require("node:path");
const node_crypto_1 = require("node:crypto");
const discovery_js_1 = require("./loader/discovery.js");
const applicationCommands_js_1 = require("./loader/applicationCommands.js");
var Types;
(function (Types) {
    Types["Normal"] = "normal";
    Types["Group"] = "group";
})(Types || (exports.Types = Types = {}));
function contains(parent, child) {
    return parent === child || child.startsWith(parent.endsWith(node_path_1.sep) ? parent : parent + node_path_1.sep);
}
class Loader {
    client;
    commands;
    interactions;
    globalPlugins;
    rest;
    interactionMatchers;
    localizer;
    #eventHandlers;
    #loadedSignature;
    #dirRecords;
    #loading = new Map();
    constructor(options) {
        if (!(options?.client instanceof discord_js_1.Client) || !options.client.ops || typeof options.client.getContext !== "function") {
            throw new SyntaxError("Invalid client provided in options");
        }
        this.client = options.client;
        this.commands = { normal: null, group: null };
        this.interactions = {
            autocomplete: new discord_js_1.Collection(),
            button: new discord_js_1.Collection(),
            chatInput: new discord_js_1.Collection(),
            modalSubmit: new discord_js_1.Collection(),
            overflowMenu: new discord_js_1.Collection(),
            userContextMenu: new discord_js_1.Collection(),
            messageContextMenu: new discord_js_1.Collection(),
            channelSelectMenu: new discord_js_1.Collection(),
            roleSelectMenu: new discord_js_1.Collection(),
            stringSelectMenu: new discord_js_1.Collection(),
            userSelectMenu: new discord_js_1.Collection(),
            mentionableSelectMenu: new discord_js_1.Collection(),
            anyInteraction: new discord_js_1.Collection(),
        };
        this.globalPlugins = [];
        this.rest = this.client.rest;
        this.interactionMatchers = new Map();
        this.localizer = null;
        this.#eventHandlers = new Map();
        this.#loadedSignature = new Set();
        this.#dirRecords = new Map();
    }
    /**
     * Registers a global command localization transformer executed before syncing application commands.
     */
    setLocalizer(localizer) {
        this.localizer = typeof localizer === "function" ? localizer : null;
        return this;
    }
    #moduleSignature(moduleData, file) {
        if (moduleData instanceof V2PersistentRouter_js_1.V2PersistentRouter) {
            return `V2PersistentRouter:${moduleData.namespace}`;
        }
        const data = moduleData?.data;
        if (data instanceof V2PersistentRouter_js_1.V2PersistentRouter) {
            return `V2PersistentRouter:${data.namespace}`;
        }
        const type = data instanceof CommandBuilder_js_1.CommandBuilder ? "CommandBuilder" : data instanceof GroupBuilder_js_1.GroupBuilder ? "GroupBuilder" :
            data instanceof InteractionBuilder_js_1.InteractionBuilder ? "InteractionBuilder" : "EventBuilder";
        if (data instanceof EventBuilder_js_1.EventBuilder) {
            // Several files may listen to the same event name; only the same file loaded twice is a duplicate.
            return `${type}:${data.name}:${file}`;
        }
        if (data instanceof InteractionBuilder_js_1.InteractionBuilder) {
            const kind = data.type || "unknown";
            const patternTag = data.name ||
                (data.prefix ? `prefix:${data.prefix}` : undefined) ||
                (data.match ? `match:${String(data.match)}` : undefined) ||
                `file:${file}`;
            return `${type}:${kind}:${patternTag}`;
        }
        const name = data?.name || "unknown";
        return `${type}:${name}`;
    }
    #assertValidModule(moduleData) {
        if (moduleData instanceof V2PersistentRouter_js_1.V2PersistentRouter ||
            moduleData?.data instanceof V2PersistentRouter_js_1.V2PersistentRouter) {
            return;
        }
        if (!moduleData?.data) {
            throw new Error("Invalid module: missing data builder.");
        }
        const { data } = moduleData;
        if (!(data instanceof GroupBuilder_js_1.GroupBuilder)) {
            if (!(data instanceof CommandBuilder_js_1.CommandBuilder || data instanceof EventBuilder_js_1.EventBuilder || data instanceof InteractionBuilder_js_1.InteractionBuilder)) {
                throw new Error("Invalid module: unsupported data builder.");
            }
            if (typeof moduleData.code !== "function") {
                throw new Error(`Invalid module "${data.name || "unknown"}": missing code function.`);
            }
        }
        if (data instanceof InteractionBuilder_js_1.InteractionBuilder && !Object.hasOwn(this.interactions, data.type)) {
            throw new Error(`Invalid interaction type: ${data.type}.`);
        }
        if (moduleData.data instanceof CommandBuilder_js_1.CommandBuilder) {
            if (!moduleData.data.name)
                throw new Error("Invalid command module: name is required.");
            if (!moduleData.data.description)
                throw new Error(`Invalid command "${moduleData.data.name}": description is required.`);
        }
        if (moduleData.data instanceof GroupBuilder_js_1.GroupBuilder) {
            if (!moduleData.data.name)
                throw new Error("Invalid group module: name is required.");
            if (!Array.isArray(moduleData.data.commands)) {
                throw new Error(`Invalid group "${moduleData.data.name}": commands must be an array.`);
            }
        }
    }
    #attachEvent(moduleData) {
        const eventData = moduleData.data;
        const key = `${eventData.name}:${(0, node_crypto_1.randomUUID)()}`;
        const handler = (...args) => {
            if (eventData.once)
                this.#eventHandlers.delete(key);
            return moduleData.code(this.client, ...args);
        };
        this.#eventHandlers.set(key, { eventName: eventData.name, handler });
        if (eventData.once)
            this.client.once(eventData.name, handler);
        else
            this.client.on(eventData.name, handler);
        return key;
    }
    #detachEvent(key) {
        const entry = this.#eventHandlers.get(key);
        if (!entry)
            return;
        this.client.off(entry.eventName, entry.handler);
        this.#eventHandlers.delete(key);
    }
    #storeInteraction(moduleData) {
        const records = [];
        const interaction = moduleData.data;
        if (interaction.type === InteractionBuilder_js_1.Interactions.AnyInteraction) {
            const key = (0, node_crypto_1.randomUUID)();
            this.interactions.anyInteraction.set(key, moduleData);
            records.push({ type: "anyInteraction", key, moduleData });
            return records;
        }
        const bucket = this.interactions[interaction.type];
        if (!bucket)
            return records;
        if (interaction.name) {
            bucket.set(interaction.name, moduleData);
            records.push({ type: interaction.type, key: interaction.name, moduleData });
        }
        if (typeof interaction.hasPattern === "function" && interaction.hasPattern()) {
            const list = this.interactionMatchers.get(interaction.type) || [];
            list.push(moduleData);
            this.interactionMatchers.set(interaction.type, list);
            records.push({ type: interaction.type, key: "", moduleData });
        }
        return records;
    }
    #unloadDirectory(absoluteDir) {
        const record = this.#dirRecords.get(absoluteDir);
        if (!record)
            return;
        for (const key of record.eventKeys) {
            this.#detachEvent(key);
        }
        const removed = new Set();
        for (const { type, key, moduleData } of record.interactions) {
            if (key) {
                const bucket = this.interactions[type];
                if (bucket && bucket.get(key) === moduleData) {
                    bucket.delete(key);
                }
            }
            else
                removed.add(moduleData);
        }
        if (removed.size) {
            for (const [type, matchers] of this.interactionMatchers) {
                const filtered = matchers.filter(entry => !removed.has(entry));
                if (filtered.length)
                    this.interactionMatchers.set(type, filtered);
                else
                    this.interactionMatchers.delete(type);
            }
        }
        for (const name of record.normal) {
            this.commands.normal?.delete(name);
        }
        for (const name of record.groups) {
            this.commands.group?.delete(name);
        }
        for (const ns of record.routerNamespaces) {
            this.client?.persistentRouters?.delete?.(ns);
        }
        for (const signature of record.signatures) {
            this.#loadedSignature.delete(signature);
        }
        this.#dirRecords.delete(absoluteDir);
    }
    /**
     * Resolves a dynamically matched interaction handler (`prefix` or `match`) for a given type and key.
     */
    resolvePatternInteraction(type, key, interaction) {
        const matchers = this.interactionMatchers.get(type);
        if (!matchers?.length)
            return null;
        for (const moduleData of matchers) {
            if (moduleData.data?.matches?.(key, interaction)) {
                return moduleData;
            }
        }
        return null;
    }
    async load(dir, reload = false) {
        const absoluteDir = (0, node_path_1.resolve)(dir);
        // Serialize overlapping directory trees in request order, not I/O completion order.
        const pending = [];
        for (const [path, done] of this.#loading) {
            if (contains(path, absoluteDir) || contains(absoluteDir, path))
                pending.push(done);
        }
        let release;
        const done = new Promise(resolve => { release = resolve; });
        this.#loading.set(absoluteDir, done);
        try {
            if (pending.length)
                await Promise.all(pending);
            return await this.#loadDirectory(absoluteDir, reload);
        }
        finally {
            if (this.#loading.get(absoluteDir) === done)
                this.#loading.delete(absoluteDir);
            release();
        }
    }
    async #loadDirectory(absoluteDir, reload) {
        if (!reload && this.#dirRecords.has(absoluteDir)) {
            throw new Error(`Directory already loaded: ${absoluteDir}. Pass reload=true to reload it.`);
        }
        const modules = [];
        const { collected, cacheKeys } = await (0, discovery_js_1.collectModules)(absoluteDir, reload);
        // Validate the entire replacement before detaching any live handlers.
        const replaced = new Set();
        const directories = [];
        if (reload) {
            for (const [loadedDir, record] of this.#dirRecords) {
                if (!contains(absoluteDir, loadedDir))
                    continue;
                directories.push(loadedDir);
                for (const signature of record.signatures)
                    replaced.add(signature);
            }
        }
        const signatures = new Set();
        for (const { module, file } of collected) {
            this.#assertValidModule(module);
            const signature = this.#moduleSignature(module, file);
            if (signatures.has(signature) || (this.#loadedSignature.has(signature) && !replaced.has(signature))) {
                throw new Error(`Duplicate module detected for ${signature}.`);
            }
            signatures.add(signature);
        }
        for (const directory of directories) {
            for (const key of this.#dirRecords.get(directory).cacheKeys) {
                if (!cacheKeys.has(key))
                    delete require.cache[key];
            }
            this.#unloadDirectory(directory);
        }
        for (const signature of signatures)
            this.#loadedSignature.add(signature);
        const record = {
            cacheKeys,
            signatures: [...signatures],
            eventKeys: [],
            routerNamespaces: [],
            normal: [],
            groups: [],
            interactions: [],
        };
        for (const { module: moduleData } of collected) {
            if (moduleData instanceof V2PersistentRouter_js_1.V2PersistentRouter ||
                moduleData.data instanceof V2PersistentRouter_js_1.V2PersistentRouter) {
                const router = moduleData instanceof V2PersistentRouter_js_1.V2PersistentRouter ? moduleData : moduleData.data;
                if (typeof this.client.registerPersistentRouter === "function") {
                    this.client.registerPersistentRouter(router);
                }
                else {
                    this.client.persistentRouters?.set?.(router.namespace, router);
                }
                record.routerNamespaces.push(router.namespace);
                modules.push(moduleData);
                continue;
            }
            if (moduleData.data instanceof EventBuilder_js_1.EventBuilder) {
                record.eventKeys.push(this.#attachEvent(moduleData));
                modules.push(moduleData);
                continue;
            }
            if (moduleData.data instanceof InteractionBuilder_js_1.InteractionBuilder) {
                record.interactions.push(...this.#storeInteraction(moduleData));
                modules.push(moduleData);
                continue;
            }
            if (moduleData.data instanceof CommandBuilder_js_1.CommandBuilder) {
                if (!this.commands.normal)
                    this.commands.normal = new discord_js_1.Collection();
                this.commands.normal.set(moduleData.data.name, moduleData);
                record.normal.push(moduleData.data.name);
                modules.push(moduleData);
                continue;
            }
            if (moduleData.data instanceof GroupBuilder_js_1.GroupBuilder) {
                if (!this.commands.group)
                    this.commands.group = new discord_js_1.Collection();
                this.commands.group.set(moduleData.data.name, moduleData);
                record.groups.push(moduleData.data.name);
                modules.push(moduleData);
            }
        }
        this.#dirRecords.set(absoluteDir, record);
        return modules;
    }
    walkCommands(sorter) {
        const output = [];
        for (const command of this.commands.normal?.values() ?? []) {
            output.push({ ...command, group: null });
        }
        if (this.commands.group) {
            for (const group of this.commands.group.values()) {
                for (const command of group.data.commands) {
                    output.push({ ...command, group });
                }
            }
        }
        return sorter ? output.sort(sorter) : output;
    }
    /**
     * Builds all application command payloads (ChatInput slash commands + User/Message Context Menus)
     * and applies the configured localization hook if set.
     */
    async buildApplicationCommands() {
        return (0, applicationCommands_js_1.buildApplicationCommands)(this);
    }
    async sync(guildIDs) {
        if (!this.client.token) {
            throw new Error("Cannot sync application commands before login token is set.");
        }
        if (!this.client.user?.id) {
            throw new Error("Cannot sync application commands before client is ready.");
        }
        this.rest.setToken(this.client.token);
        const payload = await this.buildApplicationCommands();
        if (!guildIDs?.length) {
            await this.rest.put(discord_js_1.Routes.applicationCommands(this.client.user.id), { body: payload });
            return payload;
        }
        await (0, applicationCommands_js_1.syncGuilds)(this.rest, this.client.user.id, guildIDs, payload);
        return payload;
    }
}
exports.Loader = Loader;
//# sourceMappingURL=Loader.js.map