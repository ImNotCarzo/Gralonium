import type { Context } from "./Context.js";
import { ChannelType, type PermissionsString } from "discord.js";
import { Bucket, Cooldowns } from "./Cooldowns.js";
import type { AsyncFunction } from "./Loader.js";
import * as Errors from "./Errors.js";

function isGuild(ctx: Context): boolean {
  if (ctx.channel?.type === ChannelType.DM) throw new Errors.GuildOnly(ctx);
  return true;
}

function isInChannelType(...types: ChannelType[]): (ctx: Context) => boolean {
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

function hasAnyBotPerms(...permissions: PermissionsString[]): (ctx: Context) => boolean {
  return function (ctx: any) {
    if (permissions.some((permission: any) => ctx.guild?.members.me?.permissions.has(permission))) return true;
    throw new Errors.MissingBotPermission(ctx, permissions);
  };
}

function hasBotPerms(...permissions: PermissionsString[]): (ctx: Context) => boolean {
  return function (ctx: any) {
    if (permissions.every((permission: any) => ctx.guild?.members.me?.permissions.has(permission))) return true;
    throw new Errors.MissingBotPermission(ctx, permissions);
  };
}

function hasAnyPerms(...permissions: PermissionsString[]): (ctx: Context) => boolean {
  return function (ctx: any) {
    if (permissions.some((permission: any) => ctx.member?.permissions?.has?.(permission))) return true;
    throw new Errors.MissingPermission(ctx, permissions);
  };
}

function hasPerms(...permissions: PermissionsString[]): (ctx: Context) => boolean {
  return function (ctx: any) {
    if (permissions.every((permission: any) => ctx.member?.permissions?.has?.(permission))) return true;
    throw new Errors.MissingPermission(ctx, permissions);
  };
}

function cooldown(seconds: number, bucket: Bucket): (ctx: Context) => Promise<boolean> {
  return async function (ctx: any) {
    const source = Cooldowns.resolveSource(ctx, bucket);
    const cooldownInMs = 1000 * seconds;
    const commandKey = Cooldowns.resolveKey(ctx.command, ctx.parent);

    const left = await ctx.bot.cooldowns.acquire(commandKey, source, cooldownInMs, bucket);
    if (left > 0) throw new Errors.CommandInCooldown(ctx, left);
    return true;
  };
}

function check<T = Context>(predicate: AsyncFunction<T, boolean>): AsyncFunction<T, boolean> {
  return predicate;
}

export { isGuild, isInChannelType, isNSFW, isOwner, hasAnyBotPerms, hasBotPerms, hasAnyPerms, hasPerms, cooldown, check };
