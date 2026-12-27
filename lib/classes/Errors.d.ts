import { Channel, ChannelType, Guild, PermissionResolvable, User } from "discord.js";
import { BaseParam, ChannelParam } from "./builders/ParamsBuilder.js";
import { Context } from "./Context.js";
declare class GuildOnly extends Error {
    ctx: Context;
    constructor(ctx: Context, message?: string);
    get user(): User;
}
declare class NotOwner extends Error {
    ctx: Context;
    constructor(ctx: Context, message?: string);
    get user(): User;
}
declare class CommandNotFound extends Error {
    ctx: Context;
    provided: string;
    constructor(ctx: Context, provided: string, message?: string);
}
declare class UnknownCommandError extends Error {
    ctx: Context;
    error: any;
    constructor(ctx: Context, error: any, message?: string);
}
declare class MissingRequiredParam extends Error {
    ctx: Context;
    param: BaseParam;
    constructor(ctx: Context, param: BaseParam, message?: string);
}
declare class InvalidParam extends Error {
    ctx: Context;
    metadata: Record<string, any>;
    constructor(ctx: Context, message?: string, metadata?: Record<string, any>);
}
declare class InvalidParamNumber extends Error {
    ctx: Context;
    param: BaseParam;
    constructor(ctx: Context, param: BaseParam, message?: string);
}
declare class InvalidParamBoolean extends Error {
    ctx: Context;
    param: BaseParam;
    constructor(ctx: Context, param: BaseParam, message?: string);
}
declare class InvalidParamChoice extends Error {
    ctx: Context;
    param: BaseParam;
    choices: {
        name: string;
        value: any;
    }[];
    constructor(ctx: Context, param: BaseParam, choices: {
        name: string;
        value: any;
    }[], message?: string);
}
declare class InvalidParamMember extends Error {
    ctx: Context;
    param: BaseParam;
    constructor(ctx: Context, param: BaseParam, message?: string);
}
declare class InvalidParamChannel extends Error {
    ctx: Context;
    param: BaseParam;
    constructor(ctx: Context, param: BaseParam, message?: string);
}
declare class InvalidParamRole extends Error {
    ctx: Context;
    param: BaseParam;
    constructor(ctx: Context, param: BaseParam, message?: string);
}
declare class InvalidChannelType extends Error {
    ctx: Context;
    param: ChannelParam;
    provided: ChannelType;
    expected: ChannelType[];
    constructor(ctx: Context, param: ChannelParam, provided: ChannelType, expected: ChannelType[], message?: string);
}
declare class InvalidParamAttachment extends Error {
    ctx: Context;
    param: BaseParam;
    constructor(ctx: Context, param: BaseParam, message?: string);
}
declare class MissingPermission extends Error {
    ctx: Context;
    permissions: PermissionResolvable[];
    constructor(ctx: Context, permissions: PermissionResolvable[], message?: string);
}
declare class MissingChannelPermission extends Error {
    ctx: Context;
    permissions: PermissionResolvable[];
    channel: Channel;
    constructor(ctx: Context, permissions: PermissionResolvable[], channel: Channel, message?: string);
}
declare class MissingBotPermission extends Error {
    ctx: Context;
    permissions: PermissionResolvable[];
    constructor(ctx: Context, permissions: PermissionResolvable[], message?: string);
}
declare class MissingBotChannelPermission extends Error {
    ctx: Context;
    permissions: PermissionResolvable[];
    channel: Channel;
    constructor(ctx: Context, permissions: PermissionResolvable[], channel: Channel, message?: string);
}
declare class NotNSFW extends Error {
    ctx: Context;
    constructor(ctx: Context, message?: string);
}
declare class NotInChannelType extends Error {
    ctx: Context;
    types: ChannelType[];
    channel: Channel;
    constructor(ctx: Context, types: ChannelType[], channel: Channel, message?: string);
}
declare class OnlyForIDs extends Error {
    ctx: Context;
    snowflakes: string[];
    constructor(ctx: Context, snowflakes: string[], message?: string);
}
declare class CommandInCooldown extends Error {
    ctx: Context;
    timeLeft: number;
    constructor(ctx: Context, timeLeft: number, message?: string);
}
declare class RestrictedUser extends Error {
    ctx: Context;
    user: User;
    constructor(ctx: Context, user: User, message?: string);
}
declare class RestrictedGuild extends Error {
    ctx: Context;
    guild: Guild;
    constructor(ctx: Context, guild: Guild, message?: string);
}
export { GuildOnly, NotOwner, CommandNotFound, UnknownCommandError, MissingRequiredParam, InvalidParam, InvalidParamNumber, InvalidParamBoolean, InvalidParamChoice, InvalidParamMember, InvalidParamChannel, InvalidParamRole, InvalidChannelType, InvalidParamAttachment, MissingPermission, MissingChannelPermission, MissingBotPermission, MissingBotChannelPermission, NotNSFW, NotInChannelType, OnlyForIDs, CommandInCooldown, RestrictedUser, RestrictedGuild };
