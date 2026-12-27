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
exports.Gralonium = void 0;
const discord_js_2 = require("discord.js");
const discord_js_1 = __importStar(require("discord.js"));
const Context_js_1 = __importStar(require("./Context.js"));
const Loader_js_1 = __importStar(require("./Loader.js"));
const Cooldowns_js_1 = __importStar(require("./Cooldowns.js"));
const Utils_js_1 = __importStar(require("./Utils.js"));
const V2Adaptive_js_1 = __importStar(require("./views/V2Adaptive.js"));
const V2PersistentRouter_js_1 = __importStar(require("./views/V2PersistentRouter.js"));
class Gralonium extends discord_js_1.Client {
    static #processHandlersBound = false;
    static #boundClients = new Set();
    cooldowns;
    loader = new Loader_js_1.Loader({ client: this });
    persistentRouters = new Map();
    ops;
    #coreListenersBound = false;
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
        this.cooldowns = new Cooldowns_js_1.Cooldowns(this, {
            store: this.ops.cooldownStore,
            sweepThreshold: this.ops.cooldownSweepThreshold,
        });
        if (this.ops.guildOnly === undefined)
            this.ops.guildOnly = true;
        if (typeof this.ops.debug !== "boolean")
            this.ops.debug = false;
        V2Adaptive_js_1.ensureOverflowInteractionBridge(this);
        if (this.ops.v2Adaptive && typeof this.ops.v2Adaptive === "object") {
            V2Adaptive_js_1.V2Adaptive.configure(this.ops.v2Adaptive);
        }
    }
    createPersistentRouter(namespace, routerOptions = {}) {
        const router = V2PersistentRouter_js_1.createPersistentRouter(namespace, routerOptions);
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
    static #bindProcessHandlers() {
        if (Gralonium.#processHandlersBound)
            return;
        const dispatch = (error) => {
            for (const client of Gralonium.#boundClients) {
                client.handleFrameworkError(error);
            }
        };
        process.on("uncaughtException", dispatch);
        process.on("unhandledRejection", dispatch);
        Gralonium.#processHandlersBound = true;
    }
    #registerAutoSync() {
        if (this.ops.autoSync !== true)
            return;
        this.once(discord_js_2.Events.ClientReady, async () => {
            try {
                const results = await this.sync(this.ops.syncGuildIDs);
                this.#debug(`autoSync synced ${results.length} command payload(s)`);
            }
            catch (error) {
                this.handleFrameworkError(error);
            }
        });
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
        if (this.ops.bindProcessHandlers !== false) {
            Gralonium.#bindProcessHandlers();
            Gralonium.#boundClients.add(this);
        }
        this.#bindCoreListeners();
        this.#registerAutoSync();
        this.#registerHelpCommand();
        if (this.ops.debug) {
            this.rest.on("rateLimited", (details) => {
                this.#debug(`Rate limited: ${JSON.stringify(details)}`);
            });
        }
        return super.login(token);
    }
    async destroy() {
        Gralonium.#boundClients.delete(this);
        await super.destroy();
    }
}
exports.Gralonium = Gralonium;
//# sourceMappingURL=Client.js.map