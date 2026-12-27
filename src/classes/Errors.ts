import { Channel, ChannelType, Guild, PermissionResolvable, User } from "discord.js";
import { BaseParam, ChannelParam } from "./builders/ParamsBuilder.js";
import { Context } from "./Context.js";
// Errores tipados del ciclo de ejecución de comandos y validación de parámetros.

class GuildOnly extends Error {
  ctx: Context;

  constructor(ctx: Context, message: string = "This command is only available in guilds.") {
    super(message);
    this.name = "GuildOnly";
    this.ctx = ctx;
  }

  get user(): User {
    return this.ctx.author;
  }
}

class NotOwner extends Error {
  ctx: Context;

  constructor(ctx: Context, message: string = "Someone that is not register as owner tried to use this command.") {
    super(message);
    this.name = "NotOwner";
    this.ctx = ctx;
  }

  get user(): User {
    return this.ctx.author;
  }
}

class CommandNotFound extends Error {
  ctx: Context;
  provided: string;

  constructor(ctx: Context, provided: string, message: string = "That command doesn't exist.") {
    super(message);
    this.name = "CommandNotFound";
    this.ctx = ctx;
    this.provided = provided;
  }
}

class UnknownCommandError extends Error {
  ctx: Context;
  error: any;

  constructor(ctx: Context, error: any, message: string = "An unknown error") {
    super(message);
    this.name = "UnknownCommandError";
    this.ctx = ctx;
    this.error = error;
  }
}

class MissingRequiredParam extends Error {
  ctx: Context;
  param: BaseParam;

  constructor(ctx: Context, param: BaseParam, message: string = "You have to provide all required parameters.") {
    super(message);
    this.name = "MissingRequiredParam";
    this.ctx = ctx;
    this.param = param;
  }
}

class InvalidParam extends Error {
  ctx: Context;
  metadata: Record<string, any>;

  constructor(ctx: Context, message: string = "Some parameter is invalid in arguments provided.", metadata: Record<string, any> = {}) {
    super(message);
    this.name = "InvalidParam";
    this.ctx = ctx;
    this.metadata = metadata;
  }
}

class InvalidParamNumber extends Error {
  ctx: Context;
  param: BaseParam;

  constructor(ctx: Context, param: BaseParam, message: string = "Some parameter in that command isn't a valid number.") {
    super(message);
    this.name = "InvalidParamNumber";
    this.ctx = ctx;
    this.param = param;
  }
}

class InvalidParamBoolean extends Error {
  ctx: Context;
  param: BaseParam;

  constructor(ctx: Context, param: BaseParam, message: string = "Some parameter in that command isn't boolean.") {
    super(message);
    this.name = "InvalidParamBoolean";
    this.ctx = ctx;
    this.param = param;
  }
}

class InvalidParamChoice extends Error {
  ctx: Context;
  param: BaseParam;
  choices: { name: string; value: any; }[];

  constructor(ctx: Context, param: BaseParam, choices: { name: string; value: any; }[], message: string = "Some parameter in that command isn't a valid choice.") {
    super(message);
    this.name = "InvalidParamChoice";
    this.ctx = ctx;
    this.param = param;
    this.choices = choices;
  }
}

class InvalidParamMember extends Error {
  ctx: Context;
  param: BaseParam;

  constructor(ctx: Context, param: BaseParam, message: string = "Some parameter in that command isn't a valid member.") {
    super(message);
    this.name = "InvalidParamMember";
    this.ctx = ctx;
    this.param = param;
  }
}

class InvalidParamChannel extends Error {
  ctx: Context;
  param: BaseParam;

  constructor(ctx: Context, param: BaseParam, message: string = "Some parameter in that command isn't a valid channel.") {
    super(message);
    this.name = "InvalidParamChannel";
    this.ctx = ctx;
    this.param = param;
  }
}

class InvalidParamRole extends Error {
  ctx: Context;
  param: BaseParam;

  constructor(ctx: Context, param: BaseParam, message: string = "Some parameter in that command isn't a valid role.") {
    super(message);
    this.name = "InvalidParamRole";
    this.ctx = ctx;
    this.param = param;
  }
}

class InvalidChannelType extends Error {
  ctx: Context;
  param: ChannelParam;
  provided: ChannelType;
  expected: ChannelType[];

  constructor(
    ctx: Context,
    param: ChannelParam,
    provided: ChannelType,
    expected: ChannelType[],
    message: string = "Some parameter in that command isn't a valid channel type allowed."
  ) {
    super(message);
    this.name = "InvalidChannelType";
    this.ctx = ctx;
    this.param = param;
    this.provided = provided;
    this.expected = expected;
  }
}

class InvalidParamAttachment extends Error {
  ctx: Context;
  param: BaseParam;

  constructor(ctx: Context, param: BaseParam, message: string = "Some parameter in that command isn't a valid attachment.") {
    super(message);
    this.name = "InvalidParamAttachment";
    this.ctx = ctx;
    this.param = param;
  }
}

class MissingPermission extends Error {
  ctx: Context;
  permissions: PermissionResolvable[];

  constructor(ctx: Context, permissions: PermissionResolvable[], message: string = "The command author doesn't have permissions enough to execute this command.") {
    super(message);
    this.name = "MissingPermission";
    this.ctx = ctx;
    this.permissions = permissions;
  }
}

class MissingChannelPermission extends Error {
  ctx: Context;
  permissions: PermissionResolvable[];
  channel: Channel;

  constructor(
    ctx: Context,
    permissions: PermissionResolvable[],
    channel: Channel,
    message: string = "The command author doesn't have permissions enough in a channel to execute this command."
  ) {
    super(message);
    this.name = "MissingChannelPermission";
    this.ctx = ctx;
    this.permissions = permissions;
    this.channel = channel;
  }
}

class MissingBotPermission extends Error {
  ctx: Context;
  permissions: PermissionResolvable[];

  constructor(ctx: Context, permissions: PermissionResolvable[], message: string = "I don't have permissions enough to execute this command.") {
    super(message);
    this.name = "MissingBotPermission";
    this.ctx = ctx;
    this.permissions = permissions;
  }
}

class MissingBotChannelPermission extends Error {
  ctx: Context;
  permissions: PermissionResolvable[];
  channel: Channel;

  constructor(
    ctx: Context,
    permissions: PermissionResolvable[],
    channel: Channel,
    message: string = "I don't have permissions enough in that channel to execute this command."
  ) {
    super(message);
    this.name = "MissingBotChannelPermission";
    this.ctx = ctx;
    this.permissions = permissions;
    this.channel = channel;
  }
}

class NotNSFW extends Error {
  ctx: Context;

  constructor(ctx: Context, message: string = "This command can only be executed in a NSFW channel.") {
    super(message);
    this.name = "NotNSFW";
    this.ctx = ctx;
  }
}

class NotInChannelType extends Error {
  ctx: Context;
  types: ChannelType[];
  channel: Channel;

  constructor(ctx: Context, types: ChannelType[], channel: Channel, message: string = "This command can only be executed in certain channel types.") {
    super(message);
    this.name = "NotInChannelType";
    this.ctx = ctx;
    this.types = types;
    this.channel = channel;
  }
}

class OnlyForIDs extends Error {
  ctx: Context;
  snowflakes: string[];

  constructor(ctx: Context, snowflakes: string[], message: string = "This command can only be used by specified users.") {
    super(message);
    this.name = "OnlyForIDs";
    this.ctx = ctx;
    this.snowflakes = snowflakes;
  }
}

class CommandInCooldown extends Error {
  ctx: Context;
  timeLeft: number;

  constructor(ctx: Context, timeLeft: number, message: string = "This command is in cooldown.") {
    super(message);
    this.name = "CommandInCooldown";
    this.ctx = ctx;
    this.timeLeft = timeLeft;
  }
}

class RestrictedUser extends Error {
  ctx: Context;
  user: User;

  constructor(ctx: Context, user: User, message: string = "Looks like this user is restricted from bot.") {
    super(message);
    this.name = "RestrictedUser";
    this.ctx = ctx;
    this.user = user;
  }
}

class RestrictedGuild extends Error {
  ctx: Context;
  guild: Guild;

  constructor(ctx: Context, guild: Guild, message: string = "Looks like this guild is restricted from bot.") {
    super(message);
    this.name = "RestrictedGuild";
    this.ctx = ctx;
    this.guild = guild;
  }
}

export { GuildOnly, NotOwner, CommandNotFound, UnknownCommandError, MissingRequiredParam, InvalidParam, InvalidParamNumber, InvalidParamBoolean, InvalidParamChoice, InvalidParamMember, InvalidParamChannel, InvalidParamRole, InvalidChannelType, InvalidParamAttachment, MissingPermission, MissingChannelPermission, MissingBotPermission, MissingBotChannelPermission, NotNSFW, NotInChannelType, OnlyForIDs, CommandInCooldown, RestrictedUser, RestrictedGuild };
