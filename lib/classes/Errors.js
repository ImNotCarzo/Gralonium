"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RestrictedGuild = exports.RestrictedUser = exports.CommandInCooldown = exports.OnlyForIDs = exports.NotInChannelType = exports.NotNSFW = exports.MissingBotChannelPermission = exports.MissingBotPermission = exports.MissingChannelPermission = exports.MissingPermission = exports.InvalidParamAttachment = exports.InvalidChannelType = exports.InvalidParamRole = exports.InvalidParamChannel = exports.InvalidParamMember = exports.InvalidParamChoice = exports.InvalidParamBoolean = exports.InvalidParamNumber = exports.InvalidParam = exports.MissingRequiredParam = exports.UnknownCommandError = exports.CommandNotFound = exports.NotOwner = exports.GuildOnly = void 0;
// Errores tipados del ciclo de ejecución de comandos y validación de parámetros.
class GuildOnly extends Error {
    ctx;
    constructor(ctx, message = "This command is only available in guilds.") {
        super(message);
        this.name = "GuildOnly";
        this.ctx = ctx;
    }
    get user() {
        return this.ctx.author;
    }
}
exports.GuildOnly = GuildOnly;
class NotOwner extends Error {
    ctx;
    constructor(ctx, message = "Someone that is not register as owner tried to use this command.") {
        super(message);
        this.name = "NotOwner";
        this.ctx = ctx;
    }
    get user() {
        return this.ctx.author;
    }
}
exports.NotOwner = NotOwner;
class CommandNotFound extends Error {
    ctx;
    provided;
    constructor(ctx, provided, message = "That command doesn't exist.") {
        super(message);
        this.name = "CommandNotFound";
        this.ctx = ctx;
        this.provided = provided;
    }
}
exports.CommandNotFound = CommandNotFound;
class UnknownCommandError extends Error {
    ctx;
    error;
    constructor(ctx, error, message = "An unknown error") {
        super(message);
        this.name = "UnknownCommandError";
        this.ctx = ctx;
        this.error = error;
    }
}
exports.UnknownCommandError = UnknownCommandError;
class MissingRequiredParam extends Error {
    ctx;
    param;
    constructor(ctx, param, message = "You have to provide all required parameters.") {
        super(message);
        this.name = "MissingRequiredParam";
        this.ctx = ctx;
        this.param = param;
    }
}
exports.MissingRequiredParam = MissingRequiredParam;
class InvalidParam extends Error {
    ctx;
    metadata;
    constructor(ctx, message = "Some parameter is invalid in arguments provided.", metadata = {}) {
        super(message);
        this.name = "InvalidParam";
        this.ctx = ctx;
        this.metadata = metadata;
    }
}
exports.InvalidParam = InvalidParam;
class InvalidParamNumber extends Error {
    ctx;
    param;
    constructor(ctx, param, message = "Some parameter in that command isn't a valid number.") {
        super(message);
        this.name = "InvalidParamNumber";
        this.ctx = ctx;
        this.param = param;
    }
}
exports.InvalidParamNumber = InvalidParamNumber;
class InvalidParamBoolean extends Error {
    ctx;
    param;
    constructor(ctx, param, message = "Some parameter in that command isn't boolean.") {
        super(message);
        this.name = "InvalidParamBoolean";
        this.ctx = ctx;
        this.param = param;
    }
}
exports.InvalidParamBoolean = InvalidParamBoolean;
class InvalidParamChoice extends Error {
    ctx;
    param;
    choices;
    constructor(ctx, param, choices, message = "Some parameter in that command isn't a valid choice.") {
        super(message);
        this.name = "InvalidParamChoice";
        this.ctx = ctx;
        this.param = param;
        this.choices = choices;
    }
}
exports.InvalidParamChoice = InvalidParamChoice;
class InvalidParamMember extends Error {
    ctx;
    param;
    constructor(ctx, param, message = "Some parameter in that command isn't a valid member.") {
        super(message);
        this.name = "InvalidParamMember";
        this.ctx = ctx;
        this.param = param;
    }
}
exports.InvalidParamMember = InvalidParamMember;
class InvalidParamChannel extends Error {
    ctx;
    param;
    constructor(ctx, param, message = "Some parameter in that command isn't a valid channel.") {
        super(message);
        this.name = "InvalidParamChannel";
        this.ctx = ctx;
        this.param = param;
    }
}
exports.InvalidParamChannel = InvalidParamChannel;
class InvalidParamRole extends Error {
    ctx;
    param;
    constructor(ctx, param, message = "Some parameter in that command isn't a valid role.") {
        super(message);
        this.name = "InvalidParamRole";
        this.ctx = ctx;
        this.param = param;
    }
}
exports.InvalidParamRole = InvalidParamRole;
class InvalidChannelType extends Error {
    ctx;
    param;
    provided;
    expected;
    constructor(ctx, param, provided, expected, message = "Some parameter in that command isn't a valid channel type allowed.") {
        super(message);
        this.name = "InvalidChannelType";
        this.ctx = ctx;
        this.param = param;
        this.provided = provided;
        this.expected = expected;
    }
}
exports.InvalidChannelType = InvalidChannelType;
class InvalidParamAttachment extends Error {
    ctx;
    param;
    constructor(ctx, param, message = "Some parameter in that command isn't a valid attachment.") {
        super(message);
        this.name = "InvalidParamAttachment";
        this.ctx = ctx;
        this.param = param;
    }
}
exports.InvalidParamAttachment = InvalidParamAttachment;
class MissingPermission extends Error {
    ctx;
    permissions;
    constructor(ctx, permissions, message = "The command author doesn't have permissions enough to execute this command.") {
        super(message);
        this.name = "MissingPermission";
        this.ctx = ctx;
        this.permissions = permissions;
    }
}
exports.MissingPermission = MissingPermission;
class MissingChannelPermission extends Error {
    ctx;
    permissions;
    channel;
    constructor(ctx, permissions, channel, message = "The command author doesn't have permissions enough in a channel to execute this command.") {
        super(message);
        this.name = "MissingChannelPermission";
        this.ctx = ctx;
        this.permissions = permissions;
        this.channel = channel;
    }
}
exports.MissingChannelPermission = MissingChannelPermission;
class MissingBotPermission extends Error {
    ctx;
    permissions;
    constructor(ctx, permissions, message = "I don't have permissions enough to execute this command.") {
        super(message);
        this.name = "MissingBotPermission";
        this.ctx = ctx;
        this.permissions = permissions;
    }
}
exports.MissingBotPermission = MissingBotPermission;
class MissingBotChannelPermission extends Error {
    ctx;
    permissions;
    channel;
    constructor(ctx, permissions, channel, message = "I don't have permissions enough in that channel to execute this command.") {
        super(message);
        this.name = "MissingBotChannelPermission";
        this.ctx = ctx;
        this.permissions = permissions;
        this.channel = channel;
    }
}
exports.MissingBotChannelPermission = MissingBotChannelPermission;
class NotNSFW extends Error {
    ctx;
    constructor(ctx, message = "This command can only be executed in a NSFW channel.") {
        super(message);
        this.name = "NotNSFW";
        this.ctx = ctx;
    }
}
exports.NotNSFW = NotNSFW;
class NotInChannelType extends Error {
    ctx;
    types;
    channel;
    constructor(ctx, types, channel, message = "This command can only be executed in certain channel types.") {
        super(message);
        this.name = "NotInChannelType";
        this.ctx = ctx;
        this.types = types;
        this.channel = channel;
    }
}
exports.NotInChannelType = NotInChannelType;
class OnlyForIDs extends Error {
    ctx;
    snowflakes;
    constructor(ctx, snowflakes, message = "This command can only be used by specified users.") {
        super(message);
        this.name = "OnlyForIDs";
        this.ctx = ctx;
        this.snowflakes = snowflakes;
    }
}
exports.OnlyForIDs = OnlyForIDs;
class CommandInCooldown extends Error {
    ctx;
    timeLeft;
    constructor(ctx, timeLeft, message = "This command is in cooldown.") {
        super(message);
        this.name = "CommandInCooldown";
        this.ctx = ctx;
        this.timeLeft = timeLeft;
    }
}
exports.CommandInCooldown = CommandInCooldown;
class RestrictedUser extends Error {
    ctx;
    user;
    constructor(ctx, user, message = "Looks like this user is restricted from bot.") {
        super(message);
        this.name = "RestrictedUser";
        this.ctx = ctx;
        this.user = user;
    }
}
exports.RestrictedUser = RestrictedUser;
class RestrictedGuild extends Error {
    ctx;
    guild;
    constructor(ctx, guild, message = "Looks like this guild is restricted from bot.") {
        super(message);
        this.name = "RestrictedGuild";
        this.ctx = ctx;
        this.guild = guild;
    }
}
exports.RestrictedGuild = RestrictedGuild;
//# sourceMappingURL=Errors.js.map