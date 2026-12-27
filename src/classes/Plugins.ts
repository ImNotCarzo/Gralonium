import { Context } from "./Context.js";
import { ChannelType, PermissionsString } from "discord.js";
import { Bucket } from "./Cooldowns.js";
import { AsyncFunction } from "./Loader.js";
import * as discord_js_1 from "discord.js";
import * as tslib_1 from "tslib";
import * as Errors from "./Errors.js";
import * as Cooldowns_js_1 from "./Cooldowns.js";

function isGuild(ctx: Context): boolean {
  if (ctx.channel?.type === discord_js_1.ChannelType.DM) throw new Errors.GuildOnly(ctx);
  return true;
}

function isInChannelType(...types?: ChannelType[]): (ctx: Context) => boolean {
  return function (ctx: any) {
    if (ctx.channel && types.includes(ctx.channel.type)) return true;
    throw new Errors.NotInChannelType(ctx, types, ctx.channel);
  };
}

function isNSFW(ctx: Context): boolean {
  if (!ctx.channel || !("nsfw" in ctx.channel) || !ctx.channel.nsfw) {
    throw new Errors.NotNSFW(ctx);
  }

  return true;
}

function isOwner(ctx: Context): boolean {
  if (ctx.bot.ops.owners?.includes(ctx.author.id)) return true;
  throw new Errors.NotOwner(ctx);
}

function hasAnyBotPerms(...permissions?: PermissionsString[]): (ctx: Context) => boolean {
  return function (ctx: any) {
    if (permissions.some((permission: any) => ctx.guild?.members.me?.permissions.has(permission))) return true;
    throw new Errors.MissingBotPermission(ctx, permissions);
  };
}

function hasBotPerms(...permissions?: PermissionsString[]): (ctx: Context) => boolean {
  return function (ctx: any) {
    if (permissions.every((permission: any) => ctx.guild?.members.me?.permissions.has(permission))) return true;
    throw new Errors.MissingBotPermission(ctx, permissions);
  };
}

function hasAnyPerms(...permissions?: PermissionsString[]): (ctx: Context) => boolean {
  return function (ctx: any) {
    if (permissions.some((permission: any) => ctx.member?.permissions?.has?.(permission))) return true;
    throw new Errors.MissingPermission(ctx, permissions);
  };
}

function hasPerms(...permissions?: PermissionsString[]): (ctx: Context) => boolean {
  return function (ctx: any) {
    if (permissions.every((permission: any) => ctx.member?.permissions?.has?.(permission))) return true;
    throw new Errors.MissingPermission(ctx, permissions);
  };
}

function cooldown(seconds: number, bucket: Bucket): (ctx: Context) => Promise<boolean> {
  return async function (ctx: any) {
    const source = Cooldowns_js_1.Cooldowns.resolveSource(ctx, bucket);
    const cooldownInMs = 1000 * seconds;
    const commandKey = Cooldowns_js_1.Cooldowns.resolveKey(ctx.command, ctx.parent);

    const active = await ctx.bot.cooldowns.check(commandKey, source, cooldownInMs, bucket);
    if (active) throw new Errors.CommandInCooldown(ctx, active.left);

    await ctx.bot.cooldowns.setCooldownSource(commandKey, source, bucket, cooldownInMs);
    return true;
  };
}

function check<T = Context>(predicate: AsyncFunction<T, boolean>): AsyncFunction<T, boolean> {
  return predicate;
}

export { isGuild, isInChannelType, isNSFW, isOwner, hasAnyBotPerms, hasBotPerms, hasAnyPerms, hasPerms, cooldown, check };
