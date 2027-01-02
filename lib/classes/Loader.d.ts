import { InteractionBuilder } from "./builders/InteractionBuilder.js";
import { Collection, REST } from "discord.js";
import { CommandBuilder } from "./builders/CommandBuilder.js";
import { ParamsBuilder } from "./builders/ParamsBuilder.js";
import { EventBuilder } from "./builders/EventBuilder.js";
import { GroupBuilder } from "./builders/GroupBuilder.js";
import type * as GraloniumPlugins from "./Plugins.js";
import { Context } from "./Context.js";
import type { Gralonium } from "./Client.js";
import { V2PersistentRouter } from "./views/V2PersistentRouter.js";
export interface ModuleData<T extends unknown = unknown, K extends any[] = any[]> {
    data: CommandBuilder | GroupBuilder | InteractionBuilder | EventBuilder | V2PersistentRouter;
    plugins?: T extends CommandBuilder ? (typeof GraloniumPlugins[] | Plugin[]) : never;
    params?: T extends CommandBuilder ? ParamsBuilder : never;
    code?: T extends CommandBuilder ? (ctx: Context) => Promise<void> : T extends InteractionBuilder ? (interaction: any) => Promise<void> : T extends EventBuilder ? (bot: Gralonium, ...args: K) => Promise<void> : undefined;
}
export type AsyncFunction<S, T> = (args: S) => Promise<T>;
export type SyncFunction<S, T> = (args: S) => T;
export type Plugin = AsyncFunction<Context, boolean> | SyncFunction<Context, boolean> | Promise<(ctx: Context) => Promise<boolean>>;
export interface CommandStructures {
    normal: {
        data: CommandBuilder;
        params?: ParamsBuilder;
        plugins?: Plugin[];
        code: (ctx: Context) => Promise<void>;
    };
    group: {
        data: GroupBuilder;
    };
}
export declare enum Types {
    Normal = "normal",
    Group = "group"
}
export type Command<K extends keyof CommandStructures = "normal"> = CommandStructures[K];
interface GraloniumCollected {
    normal: Collection<string, Command<"normal">> | null;
    group: Collection<string, Command<"group">> | null;
}
interface LoaderOptions {
    client: Gralonium;
}
export interface CommandHelpingObject extends Command<Types.Normal> {
    group: Command<Types.Group> | null;
}
export interface GroupHelpingObject {
    data: GroupBuilder;
    subcommands: CommandHelpingObject[];
}
type InteractionTypes = "autocomplete" | "button" | "chatInput" | "messageContextMenu" | "modalSubmit" | "overflowMenu" | "userContextMenu" | "channelSelectMenu" | "roleSelectMenu" | "stringSelectMenu" | "userSelectMenu" | "mentionableSelectMenu" | "anyInteraction";
export type CommandLocalizer = (commandJSON: Record<string, any>) => Record<string, any> | void | Promise<Record<string, any> | void>;
declare class Loader {
    #private;
    client: Gralonium;
    commands: GraloniumCollected;
    interactions: Record<InteractionTypes, Collection<string, ModuleData<InteractionBuilder>>>;
    globalPlugins: Plugin[];
    rest: REST;
    interactionMatchers: Map<string, any[]>;
    localizer: CommandLocalizer | null;
    constructor(options: LoaderOptions);
    /**
     * Registers a global command localization transformer executed before syncing application commands.
     */
    setLocalizer(localizer: CommandLocalizer | null): this;
    /**
     * Resolves a dynamically matched interaction handler (`prefix` or `match`) for a given type and key.
     */
    resolvePatternInteraction(type: InteractionTypes, key: string, interaction?: any): ModuleData<InteractionBuilder> | null;
    load(dir: string, reload?: boolean): Promise<Array<ModuleData<InteractionBuilder | CommandBuilder | EventBuilder | GroupBuilder | V2PersistentRouter, any[]> | V2PersistentRouter>>;
    walkCommands(sorter?: (a: Command<Types>, b: Command<Types>) => number): CommandHelpingObject[];
    /**
     * Builds all application command payloads (ChatInput slash commands + User/Message Context Menus)
     * and applies the configured localization hook if set.
     */
    buildApplicationCommands(): Promise<Record<string, any>[]>;
    sync(guildIDs?: string[]): Promise<Record<string, any>[]>;
}
export { Loader };
