"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isGuild = isGuild;
exports.isInChannelType = isInChannelType;
exports.isNSFW = isNSFW;
exports.isOwner = isOwner;
exports.hasAnyBotPerms = hasAnyBotPerms;
exports.hasBotPerms = hasBotPerms;
exports.hasAnyPerms = hasAnyPerms;
exports.hasPerms = hasPerms;
exports.cooldown = cooldown;
exports.check = check;
const discord_js_1 = require("discord.js");
const Cooldowns_js_1 = require("./Cooldowns.js");
const Errors = require("./Errors.js");
function isGuild(ctx) {
    if (ctx.channel?.type === discord_js_1.ChannelType.DM)
        throw new Errors.GuildOnly(ctx);
    return true;
}
function isInChannelType(...types) {
    return function (ctx) {
        if (ctx.channel && types.includes(ctx.channel.type))
            return true;
        throw new Errors.NotInChannelType(ctx, types, ctx.channel);
    };
}
function isNSFW(ctx) {
    if (!ctx.channel || !("nsfw" in ctx.channel) || !ctx.channel.nsfw) {
        throw new Errors.NotNSFW(ctx);
    }
    return true;
}
function isOwner(ctx) {
    if (ctx.bot.ops.owners?.includes(ctx.author.id))
        return true;
    throw new Errors.NotOwner(ctx);
}
function hasAnyBotPerms(...permissions) {
    return function (ctx) {
        if (permissions.some((permission) => ctx.guild?.members.me?.permissions.has(permission)))
            return true;
        throw new Errors.MissingBotPermission(ctx, permissions);
    };
}
function hasBotPerms(...permissions) {
    return function (ctx) {
        if (permissions.every((permission) => ctx.guild?.members.me?.permissions.has(permission)))
            return true;
        throw new Errors.MissingBotPermission(ctx, permissions);
    };
}
function hasAnyPerms(...permissions) {
    return function (ctx) {
        if (permissions.some((permission) => ctx.member?.permissions?.has?.(permission)))
            return true;
        throw new Errors.MissingPermission(ctx, permissions);
    };
}
function hasPerms(...permissions) {
    return function (ctx) {
        if (permissions.every((permission) => ctx.member?.permissions?.has?.(permission)))
            return true;
        throw new Errors.MissingPermission(ctx, permissions);
    };
}
function cooldown(seconds, bucket) {
    return async function (ctx) {
        const source = Cooldowns_js_1.Cooldowns.resolveSource(ctx, bucket);
        const cooldownInMs = 1000 * seconds;
        const commandKey = Cooldowns_js_1.Cooldowns.resolveKey(ctx.command, ctx.parent);
        const left = await ctx.bot.cooldowns.acquire(commandKey, source, cooldownInMs, bucket);
        if (left > 0)
            throw new Errors.CommandInCooldown(ctx, left);
        return true;
    };
}
function check(predicate) {
    return predicate;
}
//# sourceMappingURL=Plugins.js.map