import { Client, ClientOptions, Collection, CommandInteraction, Events, Message, Snowflake } from "discord.js";
import { Context } from "./Context.js";
import { CommandLocalizer, Loader, Plugin } from "./Loader.js";
import { HelpCommand, HelpCommandOptions } from "./HelpCommand.js";
import { CooldownStore, Cooldowns } from "./Cooldowns.js";
import type { V2AdaptiveConfigureOptions } from "./views/V2Adaptive.js";
import { V2PersistentRouter, V2PersistentRouterOptions, createPersistentRouter } from "./views/V2PersistentRouter.js";
import { Utils } from "./Utils.js";
import { ensureOverflowInteractionBridge, V2Adaptive } from "./views/V2Adaptive.js";

export interface GraloniumRestrictions {
  userIDs: Set<Snowflake>;
  guildIDs: Set<Snowflake>;
}
type MaybePromise<T> = T | Promise<T>;
export interface GraloniumOptions extends ClientOptions {
  autoSync?: boolean;
  syncGuildIDs?: Snowflake[];
  context?: typeof Context;
  guildOnly?: boolean;
  owners?: Snowflake[];
  prefix: string | string[] | ((ctx: Context) => MaybePromise<string | string[]>);
  replyOnEdit?: boolean;
  replyOnPrefix?: boolean;
  helpCommand?: typeof HelpCommand;
  helpCommandOptions?: HelpCommandOptions;
  restrictions?: GraloniumRestrictions;
  debug?: boolean;
  bindProcessHandlers?: boolean;
  retryOnRateLimit?: boolean;
  defaultLocale?: string;
  localizeCommand?: CommandLocalizer;
  beforeExecute?: (ctx: Context, command: any, options: any) => boolean | void | Promise<boolean | void>;
  afterExecute?: (ctx: Context, command: any, options: any) => void | Promise<void>;
  cooldownStore?: CooldownStore;
  cooldownSweepThreshold?: number;
  v2Adaptive?: V2AdaptiveConfigureOptions;
}
class Gralonium extends Client {
  static #boundClients = new Set<Gralonium>();

  cooldowns: Cooldowns;
  loader: Loader;
  persistentRouters: Map<string, V2PersistentRouter> = new Map();
  ops: GraloniumOptions;
  #coreListenersBound = false;
  #loggingIn = false;

  constructor(options: GraloniumOptions) {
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
    this.loader = new Loader({ client: this });
    this.cooldowns = new Cooldowns(this, {
      store: this.ops.cooldownStore,
      sweepThreshold: this.ops.cooldownSweepThreshold,
    });

    if (this.ops.guildOnly === undefined) this.ops.guildOnly = true;
    if (typeof this.ops.debug !== "boolean") this.ops.debug = false;

    ensureOverflowInteractionBridge(this);
    if (this.ops.v2Adaptive && typeof this.ops.v2Adaptive === "object") {
      V2Adaptive.configure(this.ops.v2Adaptive);
    }
  }

  createPersistentRouter(namespace: string, routerOptions: V2PersistentRouterOptions = {}): V2PersistentRouter {
    const router = createPersistentRouter(namespace, routerOptions);
    this.persistentRouters.set(router.namespace, router);
    return router;
  }

  registerPersistentRouter(router: V2PersistentRouter): V2PersistentRouter {
    if (!(router instanceof V2PersistentRouter)) {
      throw new TypeError("[Gralonium] registerPersistentRouter() requires a V2PersistentRouter instance.");
    }
    this.persistentRouters.set(router.namespace, router);
    return router;
  }

  addGlobalPlugins(plugins: Plugin[]): this {
    this.loader.globalPlugins.push(...plugins);
    return this;
  }

  getContext(data: CommandInteraction | Message): Context {
    return new (this.ops.context || Context)(this, data);
  }

  async load(dir: string, reload: boolean = false): Promise<Array<import("./Loader.js").ModuleData<import("./builders/InteractionBuilder.js").InteractionBuilder | import("./builders/CommandBuilder.js").CommandBuilder | import("./builders/EventBuilder.js").EventBuilder | import("./builders/GroupBuilder.js").GroupBuilder | V2PersistentRouter, any[]> | V2PersistentRouter>> {
    if (!dir) throw new SyntaxError("Missing module path in Gralonium#load!");
    return this.loader.load(dir, reload);
  }

  async sync(guildIDs?: string[]): Promise<Record<string, any>[]> {
    return this.loader.sync(guildIDs);
  }

  #debug(message: any) {
    if (!this.ops.debug) return;
    this.emit("debug", `[gralonium] ${message}`);
  }

  handleFrameworkError(error: unknown, ctx: Context | null = null): void {
    const normalized = error instanceof Error ? error : new Error(String(error));
    const summary = `${normalized.name}: ${normalized.message}`;
    this.#debug(summary);

    this.emit("frameworkError", normalized, ctx);
    if (this.listenerCount("error") > 0) {
      this.emit("error", normalized);
    }
  }

  #bindCoreListeners() {
    if (this.#coreListenersBound) return;

    this.on("messageCreate", async (message: any) => {
      try {
        await Utils.handleMessage(this, message, false);
      } catch (error: any) {
        this.handleFrameworkError(error, error?.ctx ?? null);
      }
    });

    if (this.ops.replyOnEdit === true) {
      this.on("messageUpdate", async (_oldMessage: any, newMessage: any) => {
        try {
          await Utils.handleMessage(this, newMessage, true);
        } catch (error: any) {
          this.handleFrameworkError(error, error?.ctx ?? null);
        }
      });
    }

    this.on("interactionCreate", async (interaction: any) => {
      try {
        await Utils.handleInteraction(this, interaction);
      } catch (error: any) {
        this.handleFrameworkError(error, error?.ctx ?? null);
      }
    });

    this.#coreListenersBound = true;
  }

  static #dispatch = (error: unknown) => {
    // A frameworkError listener can reconnect and reinsert its client during dispatch.
    for (const client of [...Gralonium.#boundClients]) client.handleFrameworkError(error);
  };

  #autoSync = async () => {
    try {
      const results = await this.sync(this.ops.syncGuildIDs);
      this.#debug(`autoSync synced ${results.length} command payload(s)`);
    } catch (error) {
      this.handleFrameworkError(error);
    }
  };

  #rateLimited = (details: unknown) => this.#debug(`Rate limited: ${JSON.stringify(details)}`);

  #unbindSession() {
    this.off(Events.ClientReady, this.#autoSync);
    this.rest.off("rateLimited", this.#rateLimited);
    if (Gralonium.#boundClients.delete(this) && !Gralonium.#boundClients.size) {
      process.off("uncaughtException", Gralonium.#dispatch);
      process.off("unhandledRejection", Gralonium.#dispatch);
    }
  }

  #registerHelpCommand() {
    if (!this.ops.helpCommand) return;

    const help = new this.ops.helpCommand(this.ops.helpCommandOptions);
    if (!this.loader.commands.normal) this.loader.commands.normal = new Collection();

    this.loader.commands.normal.set("help", {
      data: help.data,
      params: help.params,
      plugins: help.plugins,
      code: help.code.bind(help),
    });
  }

  async login(token: string): Promise<string> {
    // discord.js calls this.destroy() on connection failure, so sessions must not overlap.
    if (this.#loggingIn) throw new Error("[Gralonium] Login already in progress.");
    this.#loggingIn = true;
    try {
      this.#unbindSession();
      this.#bindCoreListeners();
      this.#registerHelpCommand();
      if (this.ops.autoSync === true) this.once(Events.ClientReady, this.#autoSync);
      if (this.ops.debug) this.rest.on("rateLimited", this.#rateLimited);
      if (this.ops.bindProcessHandlers !== false) {
        if (!Gralonium.#boundClients.size) {
          process.on("uncaughtException", Gralonium.#dispatch);
          process.on("unhandledRejection", Gralonium.#dispatch);
        }
        Gralonium.#boundClients.add(this);
      }
      return await super.login(token);
    } catch (error) {
      this.#unbindSession();
      throw error;
    } finally {
      this.#loggingIn = false;
    }
  }

  async destroy(): Promise<void> {
    this.#unbindSession();
    await super.destroy();
  }
}

export { Gralonium };
