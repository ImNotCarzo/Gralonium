"use strict";
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.Gralonium = void 0;
const discord_js_1 = require("discord.js");
const Context_js_1 = require("./Context.js");
const Loader_js_1 = require("./Loader.js");
const Cooldowns_js_1 = require("./Cooldowns.js");
const V2PersistentRouter_js_1 = require("./views/V2PersistentRouter.js");
const Utils_js_1 = require("./Utils.js");
const V2Adaptive_js_1 = require("./views/V2Adaptive.js");
class Gralonium extends discord_js_1.Client {
    static #boundClients = new Set();
    cooldowns;
    loader;
    persistentRouters = new Map();
    ops;
    #coreListenersBound = false;
    #loggingIn = false;
    constructor(options) {
        if (!options || typeof options !== "object") {
            throw new TypeError("Client options are required.");
        }
        if (options.intents === undefined) {
            throw new TypeError("Missing required client option: intents.");
        }
        if (!("prefix" in options)) {
            throw new TypeError("Missing required framework option: prefix.");
        }
        super(options);
        this.ops = options;
        this.loader = new Loader_js_1.Loader({ client: this });
        this.cooldowns = new Cooldowns_js_1.Cooldowns(this, {
            store: this.ops.cooldownStore,
            sweepThreshold: this.ops.cooldownSweepThreshold,
        });
        if (this.ops.guildOnly === undefined)
            this.ops.guildOnly = true;
        if (typeof this.ops.debug !== "boolean")
            this.ops.debug = false;
        (0, V2Adaptive_js_1.ensureOverflowInteractionBridge)(this);
        if (this.ops.v2Adaptive && typeof this.ops.v2Adaptive === "object") {
            V2Adaptive_js_1.V2Adaptive.configure(this.ops.v2Adaptive);
        }
    }
    createPersistentRouter(namespace, routerOptions = {}) {
        const router = (0, V2PersistentRouter_js_1.createPersistentRouter)(namespace, routerOptions);
        this.persistentRouters.set(router.namespace, router);
        return router;
    }
    registerPersistentRouter(router) {
        if (!(router instanceof V2PersistentRouter_js_1.V2PersistentRouter)) {
            throw new TypeError("[Gralonium] registerPersistentRouter() requires a V2PersistentRouter instance.");
        }
        this.persistentRouters.set(router.namespace, router);
        return router;
    }
    addGlobalPlugins(plugins) {
        this.loader.globalPlugins.push(...plugins);
        return this;
    }
    getContext(data) {
        return new (this.ops.context || Context_js_1.Context)(this, data);
    }
    async load(dir, reload = false) {
        if (!dir)
            throw new SyntaxError("Missing module path in Gralonium#load!");
        return this.loader.load(dir, reload);
    }
    async sync(guildIDs) {
        return this.loader.sync(guildIDs);
    }
    #debug(message) {
        if (!this.ops.debug)
            return;
        this.emit("debug", `[gralonium] ${message}`);
    }
    handleFrameworkError(error, ctx = null) {
        const normalized = error instanceof Error ? error : new Error(String(error));
        const summary = `${normalized.name}: ${normalized.message}`;
        this.#debug(summary);
        this.emit("frameworkError", normalized, ctx);
        if (this.listenerCount("error") > 0) {
            this.emit("error", normalized);
        }
    }
    #bindCoreListeners() {
        if (this.#coreListenersBound)
            return;
        this.on("messageCreate", async (message) => {
            try {
                await Utils_js_1.Utils.handleMessage(this, message, false);
            }
            catch (error) {
                this.handleFrameworkError(error, error?.ctx ?? null);
            }
        });
        if (this.ops.replyOnEdit === true) {
            this.on("messageUpdate", async (_oldMessage, newMessage) => {
                try {
                    await Utils_js_1.Utils.handleMessage(this, newMessage, true);
                }
                catch (error) {
                    this.handleFrameworkError(error, error?.ctx ?? null);
                }
            });
        }
        this.on("interactionCreate", async (interaction) => {
            try {
                await Utils_js_1.Utils.handleInteraction(this, interaction);
            }
            catch (error) {
                this.handleFrameworkError(error, error?.ctx ?? null);
            }
        });
        this.#coreListenersBound = true;
    }
    static #dispatch = (error) => {
        // A frameworkError listener can reconnect and reinsert its client during dispatch.
        for (const client of [..._a.#boundClients])
            client.handleFrameworkError(error);
    };
    #autoSync = async () => {
        try {
            const results = await this.sync(this.ops.syncGuildIDs);
            this.#debug(`autoSync synced ${results.length} command payload(s)`);
        }
        catch (error) {
            this.handleFrameworkError(error);
        }
    };
    #rateLimited = (details) => this.#debug(`Rate limited: ${JSON.stringify(details)}`);
    #unbindSession() {
        this.off(discord_js_1.Events.ClientReady, this.#autoSync);
        this.rest.off("rateLimited", this.#rateLimited);
        if (_a.#boundClients.delete(this) && !_a.#boundClients.size) {
            process.off("uncaughtException", _a.#dispatch);
            process.off("unhandledRejection", _a.#dispatch);
        }
    }
    #registerHelpCommand() {
        if (!this.ops.helpCommand)
            return;
        const help = new this.ops.helpCommand(this.ops.helpCommandOptions);
        if (!this.loader.commands.normal)
            this.loader.commands.normal = new discord_js_1.Collection();
        this.loader.commands.normal.set("help", {
            data: help.data,
            params: help.params,
            plugins: help.plugins,
            code: help.code.bind(help),
        });
    }
    async login(token) {
        // discord.js calls this.destroy() on connection failure, so sessions must not overlap.
        if (this.#loggingIn)
            throw new Error("[Gralonium] Login already in progress.");
        this.#loggingIn = true;
        try {
            this.#unbindSession();
            this.#bindCoreListeners();
            this.#registerHelpCommand();
            if (this.ops.autoSync === true)
                this.once(discord_js_1.Events.ClientReady, this.#autoSync);
            if (this.ops.debug)
                this.rest.on("rateLimited", this.#rateLimited);
            if (this.ops.bindProcessHandlers !== false) {
                if (!_a.#boundClients.size) {
                    process.on("uncaughtException", _a.#dispatch);
                    process.on("unhandledRejection", _a.#dispatch);
                }
                _a.#boundClients.add(this);
            }
            return await super.login(token);
        }
        catch (error) {
            this.#unbindSession();
            throw error;
        }
        finally {
            this.#loggingIn = false;
        }
    }
    async destroy() {
        this.#unbindSession();
        await super.destroy();
    }
}
exports.Gralonium = Gralonium;
_a = Gralonium;
//# sourceMappingURL=Client.js.map