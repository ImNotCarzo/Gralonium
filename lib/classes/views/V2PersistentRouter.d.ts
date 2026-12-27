import type { Client, Guild, GuildMember, Message, MessageComponentInteraction, PermissionResolvable, TextBasedChannel, User } from "discord.js";
import type { ComponentsV2Builder, V2BuiltPayload, V2PayloadOptions } from "../builders/ComponentsV2Builder.js";
import type { ContextSendOptions } from "../Context.js";
export type V2PersistentLockScope = "action" | "message" | "user" | "customId" | "none" | false | ((ctx: V2PersistentContext<any>) => string | null | undefined);
export interface V2PersistentArgSpec {
    name: string;
    type?: "string" | "snowflake" | "id" | "int" | "integer" | "number" | "float" | "bool" | "boolean" | "rest";
    optional?: boolean;
    default?: unknown;
}
export type V2PersistentSchema = Array<string | V2PersistentArgSpec>;
export interface V2PersistentMessages {
    guildOnly?: string;
    notOwner?: string;
    missingUserPerms?: string;
    missingBotPerms?: string;
    selfTarget?: string;
    guildOwnerTarget?: string;
    userHierarchy?: string;
    botHierarchy?: string;
    memberNotFound?: string;
    invalidArgs?: string;
    inFlight?: string;
    error?: string;
}
export interface V2PersistentContext<A = Record<string, any>> {
    bot: any;
    client: any;
    interaction: MessageComponentInteraction | any;
    router: V2PersistentRouter;
    namespace: string;
    action: string;
    customId: string;
    parts: string[];
    args: A;
    values: string[];
    guild: Guild | null;
    channel: TextBasedChannel | null;
    member: GuildMember | any;
    user: User | any;
    targetMember: GuildMember | null;
    id: (action: string, ...args: Array<string | number>) => string;
    reply: (payload: ComponentsV2Builder | V2BuiltPayload | Record<string, any> | string, opts?: V2PayloadOptions & ContextSendOptions) => Promise<Message<boolean> | any>;
    replyEphemeral: (payload: ComponentsV2Builder | V2BuiltPayload | Record<string, any> | string, opts?: V2PayloadOptions & ContextSendOptions) => Promise<Message<boolean> | any>;
}
export type V2PersistentRouteHandler<A = Record<string, any>> = (ctx: V2PersistentContext<A>) => unknown | Promise<unknown>;
export interface V2PersistentRouteConfig<A = Record<string, any>> {
    schema?: V2PersistentSchema;
    guildOnly?: boolean;
    ownerOnly?: boolean;
    userPermissions?: PermissionResolvable;
    permissions?: PermissionResolvable;
    botPermissions?: PermissionResolvable;
    hierarchy?: boolean | string | ((ctx: V2PersistentContext<A>) => string | GuildMember | null | undefined | Promise<string | GuildMember | null | undefined>);
    allowSelf?: boolean;
    requireMemberInGuild?: boolean;
    checkBotHierarchy?: boolean;
    inFlight?: V2PersistentLockScope;
    inFlightSilent?: boolean;
    inFlightMessage?: string;
    filter?: (ctx: V2PersistentContext<A>) => boolean | Promise<boolean>;
    handler?: V2PersistentRouteHandler<A>;
}
export interface V2PersistentRouterOptions {
    separator?: string;
    inFlight?: V2PersistentLockScope;
    inFlightSilent?: boolean;
    inFlightMessage?: string;
    guildOnly?: boolean;
    messages?: V2PersistentMessages;
    onError?: (error: unknown, ctx: V2PersistentContext<any>) => unknown | Promise<unknown>;
}
/**
 * Memory-light stateless router for persistent component customIds (`namespace:action:...`),
 * providing typed argument parsing, anti-double-click in-flight locking, and declarative
 * permission and role-hierarchy checks.
 */
declare class V2PersistentRouter {
    #private;
    constructor(namespace: string, options?: V2PersistentRouterOptions);
    get namespace(): string;
    get separator(): string;
    get size(): number;
    get activeLocks(): number;
    /**
     * Builds a persistent customId prefixed with this router's namespace.
     */
    id(action: string, ...args: Array<string | number>): string;
    scopedId(action: string, ...args: Array<string | number>): string;
    matches(customId: string): boolean;
    parse(customId: string): {
        action: string;
        parts: string[];
    } | null;
    on<A = Record<string, any>>(action: string, configOrHandler: V2PersistentRouteConfig<A>, maybeHandler?: V2PersistentRouteHandler<A>): this;
    route<A = Record<string, any>>(action: string, configOrHandler: V2PersistentRouteConfig<A>, maybeHandler?: V2PersistentRouteHandler<A>): this;
    action<A = Record<string, any>>(action: string, configOrHandler: V2PersistentRouteConfig<A>, maybeHandler?: V2PersistentRouteHandler<A>): this;
    handle(rawInteraction: unknown, bot?: any): Promise<boolean>;
    attach(client: Client | Record<string, any>): () => void;
}
declare function createPersistentRouter(namespace: string, options?: V2PersistentRouterOptions): V2PersistentRouter;
export { V2PersistentRouter, createPersistentRouter };
