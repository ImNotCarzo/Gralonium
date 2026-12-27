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
const discord_js_1 = __importStar(require("discord.js"));
const Errors = __importStar(require("./Errors.js"));
const Cooldowns_js_1 = __importStar(require("./Cooldowns.js"));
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
        const active = await ctx.bot.cooldowns.check(commandKey, source, cooldownInMs, bucket);
        if (active)
            throw new Errors.CommandInCooldown(ctx, active.left);
        await ctx.bot.cooldowns.setCooldownSource(commandKey, source, bucket, cooldownInMs);
        return true;
    };
}
function check(predicate) {
    return predicate;
}
//# sourceMappingURL=Plugins.js.map