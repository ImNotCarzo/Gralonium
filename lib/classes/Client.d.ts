import { ClientOptions, CommandInteraction, Message, Snowflake } from "discord.js";
import { Context } from "./Context.js";
import { CommandLocalizer, Loader, Plugin } from "./Loader.js";
import { HelpCommand, HelpCommandOptions } from "./HelpCommand.js";
import { CooldownStore, Cooldowns } from "./Cooldowns.js";
import type { V2AdaptiveConfigureOptions } from "./views/V2Adaptive.js";
import { V2PersistentRouter, V2PersistentRouterOptions } from "./views/V2PersistentRouter.js";
import * as discord_js_1 from "discord.js";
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
declare class Gralonium extends discord_js_1.Client {
    #private;
    cooldowns: Cooldowns;
    loader: Loader;
    persistentRouters: Map<string, V2PersistentRouter>;
    ops: GraloniumOptions;
    constructor(options: GraloniumOptions);
    createPersistentRouter(namespace: string, routerOptions?: V2PersistentRouterOptions): V2PersistentRouter;
    registerPersistentRouter(router: V2PersistentRouter): V2PersistentRouter;
    addGlobalPlugins(plugins: Plugin[]): this;
    getContext(data: CommandInteraction | Message): Context;
    load(dir: string, reload?: boolean): Promise<Array<import("./Loader.js").ModuleData<import("./builders/InteractionBuilder.js").InteractionBuilder | import("./builders/CommandBuilder.js").CommandBuilder | import("./builders/EventBuilder.js").EventBuilder | import("./builders/GroupBuilder.js").GroupBuilder | V2PersistentRouter, any[]> | V2PersistentRouter>>;
    sync(guildIDs?: string[]): Promise<Record<string, any>[]>;
    handleFrameworkError(error: unknown, ctx?: Context | null): void;
    login(token: string): Promise<string>;
    destroy(): Promise<void>;
}
export { Gralonium };
