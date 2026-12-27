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
exports.Utils = void 0;
const DJS = __importStar(require("discord.js"));
const types_1 = __importStar(require("util/types"));
const Errors = __importStar(require("./Errors.js"));
const Cooldowns_js_1 = __importStar(require("./Cooldowns.js"));
const V2Adaptive_js_1 = __importStar(require("./views/V2Adaptive.js"));
class Utils {
    static noop(n = null) {
        return n;
    }
    static #toLower(value) {
        return String(value || "").toLowerCase().trim();
    }
    static #isBlank(value) {
        return value === undefined || value === null || value === "";
    }
    /**
     * Extracts a Discord snowflake from a raw ID or a mention (`<@123>`, `<@!123>`, `<@&123>`, `<#123>`).
     * Returns `null` when the query is not an ID or a mention, so names like `pepe123` are never fetched as IDs.
     */
    static #extractId(query) {
        const raw = String(query ?? "").trim();
        if (/^\d{15,25}$/.test(raw))
            return raw;
        const mention = raw.match(/^<(?:@!?|@&|#)(\d+)>$/);
        if (mention)
            return mention[1];
        return null;
    }
    static #consumeHeadTokens(text, count) {
        let output = String(text || "").trim();
        for (let index = 0; index < count; index += 1) {
            output = output.replace(/^\S+\s*/u, "");
            if (!output.length)
                return "";
        }
        return output.trimStart();
    }
    static async getMember(query, options) {
        if (!query || !options?.guild)
            return null;
        const cleanQuery = Utils.#toLower(query);
        if (!cleanQuery)
            return null;
        const id = Utils.#extractId(query);
        let member = id ? options.guild.members.cache.get(id) : null;
        const matchesName = (target, allowPartial) => {
            const username = Utils.#toLower(target.user?.username);
            const displayName = Utils.#toLower(target.displayName);
            const globalName = Utils.#toLower(target.user?.globalName);
            if (username === cleanQuery || displayName === cleanQuery || globalName === cleanQuery)
                return true;
            if (!allowPartial)
                return false;
            return username.includes(cleanQuery) || displayName.includes(cleanQuery) || globalName.includes(cleanQuery);
        };
        member =
            member ||
                options.guild.members.cache.find((target) => matchesName(target, false)) ||
                options.guild.members.cache.find((target) => matchesName(target, true)) ||
                null;
        if (!member && id && options.force) {
            member = (await options.guild.members.fetch(id).catch(Utils.noop)) || null;
        }
        return member;
    }
    static async getChannel(query, options) {
        if (!query || !options?.guild)
            return null;
        const cleanQuery = Utils.#toLower(query);
        if (!cleanQuery)
            return null;
        const id = Utils.#extractId(query);
        let channel = id ? options.guild.channels.cache.get(id) : null;
        const matchesName = (target, allowPartial) => {
            const name = Utils.#toLower(target.name);
            if (name === cleanQuery)
                return true;
            return allowPartial && name.includes(cleanQuery);
        };
        channel =
            channel ||
                options.guild.channels.cache.find((target) => matchesName(target, false)) ||
                options.guild.channels.cache.find((target) => matchesName(target, true)) ||
                null;
        if (!channel && id && options.force) {
            channel = (await options.guild.channels.fetch(id).catch(Utils.noop)) || null;
        }
        return channel;
    }
    static async getRole(query, options) {
        if (!query || !options?.guild)
            return null;
        const cleanQuery = Utils.#toLower(query);
        if (!cleanQuery)
            return null;
        const id = Utils.#extractId(query);
        let role = id && options.guild ? options.guild.roles.cache.get(id) : null;
        const matchesName = (target, allowPartial) => {
            const name = Utils.#toLower(target.name);
            if (name === cleanQuery)
                return true;
            return allowPartial && name.includes(cleanQuery);
        };
        role =
            role ||
                options.guild.roles.cache.find((target) => matchesName(target, false)) ||
                options.guild.roles.cache.find((target) => matchesName(target, true)) ||
                null;
        if (!role && id && options.force) {
            role = (await options.guild.roles.fetch(id).catch(Utils.noop)) || null;
        }
        return role;
    }
    static async getUser(query, bot) {
        if (!query)
            return null;
        const cleanQuery = Utils.#toLower(query);
        if (!cleanQuery)
            return null;
        const id = Utils.#extractId(query);
        const cached = (id ? bot.users.cache.get(id) : null) ||
            bot.users.cache.find((user) => {
                const username = Utils.#toLower(user.username);
                const globalName = Utils.#toLower(user.globalName);
                return globalName === cleanQuery || username === cleanQuery || user.id === query;
            }) ||
            null;
        if (cached)
            return cached;
        if (!id)
            return null;
        try {
            return await bot.users.fetch(id);
        }
        catch {
            return null;
        }
    }
    static #assertCommandShape(command) {
        if (!command?.data?.name || typeof command.code !== "function") {
            throw new Error("Invalid command module shape: expected { data: CommandBuilder, code(ctx) }.");
        }
    }
    static #cloneParams(paramsBuilder) {
        if (!paramsBuilder?.params?.length)
            return [];
        return paramsBuilder.params.map((param) => ({ ...param, value: undefined }));
    }
    static async transform(input, param, ctx, seeable = true, attachmentIndex = 0) {
        if (!input && seeable) {
            return { break: false, value: null };
        }
        if (param.choices?.length) {
            const normalizedInput = Utils.#toLower(input);
            const selected = param.choices.find((choice) => Utils.#toLower(choice.name) === normalizedInput || String(choice.value) === String(input));
            if (selected)
                return { break: false, value: selected.value };
            throw new Errors.InvalidParamChoice(ctx, param, param.choices);
        }
        if (param.type === DJS.ApplicationCommandOptionType.String) {
            const value = String(input ?? "");
            const maxLength = typeof param.max_length === "number" ? param.max_length : param.maxLength;
            const minLength = typeof param.min_length === "number" ? param.min_length : param.minLength;
            if (typeof maxLength === "number" && value.length > maxLength) {
                throw new Errors.InvalidParam(ctx, `${param.name} exceeds max length.`, { param });
            }
            if (typeof minLength === "number" && value.length < minLength) {
                throw new Errors.InvalidParam(ctx, `${param.name} is under min length.`, { param });
            }
            return { break: false, value };
        }
        if (param.type === DJS.ApplicationCommandOptionType.Integer || param.type === DJS.ApplicationCommandOptionType.Number) {
            const value = Number(input);
            if (String(input ?? "").trim() === "" || Number.isNaN(value)) {
                throw new Errors.InvalidParamNumber(ctx, param);
            }
            if (param.type === DJS.ApplicationCommandOptionType.Integer && !Number.isInteger(value)) {
                throw new Errors.InvalidParamNumber(ctx, param);
            }
            const maxValue = typeof param.max_value === "number" ? param.max_value : param.maxValue;
            const minValue = typeof param.min_value === "number" ? param.min_value : param.minValue;
            if (typeof maxValue === "number" && value > maxValue) {
                throw new Errors.InvalidParam(ctx, `${param.name} exceeds max value.`, { param });
            }
            if (typeof minValue === "number" && value < minValue) {
                throw new Errors.InvalidParam(ctx, `${param.name} is under min value.`, { param });
            }
            return { break: false, value };
        }
        if (param.type === DJS.ApplicationCommandOptionType.Boolean) {
            const lowered = String(input).toLowerCase().trim();
            if (lowered !== "true" && lowered !== "false")
                throw new Errors.InvalidParamBoolean(ctx, param);
            return { break: false, value: lowered === "true" };
        }
        if (param.type === DJS.ApplicationCommandOptionType.User) {
            const member = ctx.guild ? await Utils.getMember(String(input), { guild: ctx.guild, force: true }) : await Utils.getUser(String(input), ctx.bot);
            if (member)
                return { break: false, value: member };
            throw new Errors.InvalidParamMember(ctx, param);
        }
        if (param.type === DJS.ApplicationCommandOptionType.Mentionable) {
            const rawInput = String(input ?? "").trim();
            if (/^<@&\d+>$/.test(rawInput) && ctx.guild) {
                const role = await Utils.getRole(rawInput, { guild: ctx.guild, force: true });
                if (role)
                    return { break: false, value: role };
            }
            const memberOrUser = ctx.guild
                ? await Utils.getMember(rawInput, { guild: ctx.guild, force: true })
                : await Utils.getUser(rawInput, ctx.bot);
            if (memberOrUser)
                return { break: false, value: memberOrUser };
            if (ctx.guild) {
                const role = await Utils.getRole(rawInput, { guild: ctx.guild, force: true });
                if (role)
                    return { break: false, value: role };
            }
            throw new Errors.InvalidParam(ctx, `${param.name} must resolve to a valid user or role.`, { param });
        }
        if (param.type === DJS.ApplicationCommandOptionType.Channel) {
            const channel = await Utils.getChannel(String(input), { guild: ctx.guild, force: true });
            if (!channel)
                throw new Errors.InvalidParamChannel(ctx, param);
            const channelTypes = param.channel_types ?? param.channelTypes;
            if (channelTypes?.length && !channelTypes.includes(channel.type)) {
                throw new Errors.InvalidChannelType(ctx, param, channel.type, channelTypes);
            }
            return { break: false, value: channel };
        }
        if (param.type === DJS.ApplicationCommandOptionType.Role) {
            const role = await Utils.getRole(String(input), { guild: ctx.guild, force: true });
            if (role)
                return { break: false, value: role };
            throw new Errors.InvalidParamRole(ctx, param);
        }
        if (param.type === DJS.ApplicationCommandOptionType.Attachment) {
            const attachments = ctx.message?.attachments;
            const list = attachments
                ? typeof attachments.values === "function"
                    ? [...attachments.values()]
                    : Array.isArray(attachments)
                        ? attachments
                        : []
                : [];
            const attachment = list[attachmentIndex] ??
                (attachmentIndex === 0 && typeof attachments?.first === "function" ? attachments.first() : null) ??
                null;
            if (!attachment && param.required)
                throw new Errors.InvalidParamAttachment(ctx, param);
            return { break: false, value: attachment };
        }
        return { break: false, value: input ?? null };
    }
    static async #resolvePrefixParams(ctx, command, args) {
        const params = Utils.#cloneParams(command.params);
        if (!params.length) {
            ctx.params = [];
            ctx.args = args;
            return;
        }
        let argIndex = 0;
        let attachmentIndex = 0;
        for (let paramIndex = 0; paramIndex < params.length; paramIndex += 1) {
            const param = params[paramIndex];
            if (param.type === DJS.ApplicationCommandOptionType.Attachment) {
                const transformed = await Utils.transform("", param, ctx, false, attachmentIndex);
                attachmentIndex += 1;
                param.value = transformed.value;
                continue;
            }
            if (param.ellipsis) {
                const remaining = args.slice(argIndex).join(" ").trim();
                if (!remaining && param.required) {
                    throw new Errors.MissingRequiredParam(ctx, param);
                }
                if (remaining) {
                    const transformed = await Utils.transform(remaining, param, ctx);
                    param.value = transformed.value;
                    argIndex = args.length;
                }
                else {
                    param.value = null;
                }
                continue;
            }
            const raw = args[argIndex];
            if (Utils.#isBlank(raw) && param.required) {
                throw new Errors.MissingRequiredParam(ctx, param);
            }
            if (Utils.#isBlank(raw)) {
                param.value = null;
            }
            else {
                const transformed = await Utils.transform(raw, param, ctx);
                param.value = transformed.value;
            }
            argIndex += 1;
        }
        ctx.params = params;
        ctx.args = args;
    }
    static #resolveInteractionParamValue(interaction, param) {
        const name = param.name;
        const required = !!param.required;
        switch (param.type) {
            case DJS.ApplicationCommandOptionType.String:
                return interaction.options.getString(name, required);
            case DJS.ApplicationCommandOptionType.Integer:
                return interaction.options.getInteger(name, required);
            case DJS.ApplicationCommandOptionType.Number:
                return interaction.options.getNumber(name, required);
            case DJS.ApplicationCommandOptionType.Boolean:
                return interaction.options.getBoolean(name, required);
            case DJS.ApplicationCommandOptionType.User:
                return interaction.options.getMember(name) ?? interaction.options.getUser(name, required);
            case DJS.ApplicationCommandOptionType.Mentionable:
                return interaction.options.getMentionable(name, required);
            case DJS.ApplicationCommandOptionType.Channel:
                return interaction.options.getChannel(name, required);
            case DJS.ApplicationCommandOptionType.Role:
                return interaction.options.getRole(name, required);
            case DJS.ApplicationCommandOptionType.Attachment:
                return interaction.options.getAttachment(name, required);
            default:
                return interaction.options.get(name)?.value ?? null;
        }
    }
    static async #resolveInteractionParams(ctx, command, interaction) {
        const params = Utils.#cloneParams(command.params);
        for (const param of params) {
            const value = Utils.#resolveInteractionParamValue(interaction, param);
            if ((value === null || value === undefined) && param.required) {
                throw new Errors.MissingRequiredParam(ctx, param);
            }
            param.value = value ?? null;
        }
        ctx.params = params;
        ctx.args = null;
    }
    static async #runPlugins(ctx, command) {
        const plugins = [...(command.plugins ?? []), ...ctx.bot.loader.globalPlugins];
        for (const plugin of plugins) {
            if (types_1.isPromise(plugin)) {
                const resolved = await plugin;
                if (!(await resolved(ctx)))
                    return false;
                continue;
            }
            if (!(await plugin(ctx)))
                return false;
        }
        return true;
    }
    static async #runPredicates(ctx, predicates) {
        for (const predicate of predicates) {
            if (!predicate)
                continue;
            if (!(await predicate(ctx)))
                return false;
        }
        return true;
    }
    static #getMemberPermissions(ctx) {
        if (!ctx.member)
            return null;
        if (ctx.member.permissions?.has) {
            return ctx.member.permissions;
        }
        if (ctx.member.permissions !== undefined) {
            try {
                return new DJS.PermissionsBitField(ctx.member.permissions);
            }
            catch {
                return null;
            }
        }
        return null;
    }
    static #assertRequiredPermissions(ctx, requiredUserPerms = [], requiredBotPerms = []) {
        if (!ctx.guild)
            return;
        if (requiredUserPerms.length) {
            const memberPermissions = Utils.#getMemberPermissions(ctx);
            if (!memberPermissions?.has(requiredUserPerms)) {
                throw new Errors.MissingPermission(ctx, requiredUserPerms);
            }
        }
        if (requiredBotPerms.length) {
            const botPermissions = ctx.guild.members.me?.permissions;
            if (!botPermissions?.has(requiredBotPerms)) {
                throw new Errors.MissingBotPermission(ctx, requiredBotPerms);
            }
        }
    }
    static async #applyCooldown(ctx, command) {
        const cooldown = command?.data?.cooldown;
        if (!cooldown?.seconds || cooldown.seconds <= 0)
            return;
        const bucket = cooldown.bucket || Cooldowns_js_1.Bucket.User;
        const source = Cooldowns_js_1.Cooldowns.resolveSource(ctx, bucket);
        const cooldownMs = cooldown.seconds * 1000;
        const commandKey = Cooldowns_js_1.Cooldowns.resolveKey(command, ctx.parent);
        const active = await ctx.bot.cooldowns.check(commandKey, source, cooldownMs, bucket);
        if (active)
            throw new Errors.CommandInCooldown(ctx, active.left);
        await ctx.bot.cooldowns.setCooldownSource(commandKey, source, bucket, cooldownMs);
    }
    static #validateContextRestrictions(ctx) {
        if (ctx.guild && ctx.bot.ops.restrictions?.guildIDs?.has(String(ctx.guild.id))) {
            throw new Errors.RestrictedGuild(ctx, ctx.guild);
        }
        if (ctx.bot.ops.restrictions?.userIDs?.has(ctx.author.id)) {
            throw new Errors.RestrictedUser(ctx, ctx.author);
        }
    }
    static #prepareExecutionContext(ctx, command, group, source, prefix = "") {
        ctx.command = command;
        ctx.parent = group;
        ctx.prefix = prefix;
        ctx.args = source === "prefix" ? [] : null;
        ctx.params = [];
    }
    static #assertGuildRestrictions(ctx, command, group) {
        if (ctx.bot.ops.guildOnly && !ctx.guild) {
            throw new Errors.GuildOnly(ctx);
        }
        if (command.data.guildOnly === true && !ctx.guild) {
            throw new Errors.GuildOnly(ctx, "This command is only available in guilds.");
        }
        if (group?.data?.guildOnly === true && !ctx.guild) {
            throw new Errors.GuildOnly(ctx, "This command group is only available in guilds.");
        }
    }
    static async #resolveCommandInput(ctx, command, options) {
        if (options.source === "prefix") {
            await Utils.#resolvePrefixParams(ctx, command, options.args ?? []);
            return;
        }
        if (!options.interaction) {
            throw new Error("Missing interaction for slash execution.");
        }
        await Utils.#resolveInteractionParams(ctx, command, options.interaction);
    }
    static async #runPreExecution(ctx, command, group) {
        Utils.#assertRequiredPermissions(ctx, [...(group?.data?.userPermissions ?? []), ...(command.data?.userPermissions ?? [])], [...(group?.data?.botPermissions ?? []), ...(command.data?.botPermissions ?? [])]);
        const canRunPlugins = await Utils.#runPlugins(ctx, command);
        if (!canRunPlugins)
            return false;
        const canRunGuards = await Utils.#runPredicates(ctx, [...(group?.data?.guards ?? []), ...(command.data?.guards ?? [])]);
        if (!canRunGuards)
            return false;
        await Utils.#applyCooldown(ctx, command);
        return true;
    }
    static async executeCommand(ctx, command, options) {
        Utils.#assertCommandShape(command);
        const { group = null, source, prefix = "" } = options;
        Utils.#prepareExecutionContext(ctx, command, group, source, prefix);
        Utils.#assertGuildRestrictions(ctx, command, group);
        const canProceed = await Utils.#runPreExecution(ctx, command, group);
        if (!canProceed)
            return;
        await Utils.#resolveCommandInput(ctx, command, options);
        if (typeof ctx.bot?.ops?.beforeExecute === "function") {
            const shouldContinue = await ctx.bot.ops.beforeExecute(ctx, command, options);
            if (shouldContinue === false)
                return;
        }
        await command.code(ctx);
        if (typeof ctx.bot?.ops?.afterExecute === "function") {
            await ctx.bot.ops.afterExecute(ctx, command, options);
        }
    }
    static async #resolvePrefix(bot, ctx, message) {
        const loweredContent = message.content.toLowerCase();
        if (typeof bot.ops.prefix === "string") {
            return loweredContent.startsWith(bot.ops.prefix.toLowerCase()) ? bot.ops.prefix : null;
        }
        if (Array.isArray(bot.ops.prefix)) {
            return bot.ops.prefix.find((prefix) => loweredContent.startsWith(prefix.toLowerCase())) || null;
        }
        if (types_1.isAsyncFunction(bot.ops.prefix) || typeof bot.ops.prefix === "function") {
            const resolved = await bot.ops.prefix(ctx);
            if (!resolved)
                return null;
            if (Array.isArray(resolved)) {
                return resolved.find((prefix) => loweredContent.startsWith(String(prefix).toLowerCase())) || null;
            }
            const resolvedStr = String(resolved);
            return loweredContent.startsWith(resolvedStr.toLowerCase()) ? resolvedStr : null;
        }
        return null;
    }
    static #matchAlias(target, value) {
        const lowered = value.toLowerCase();
        return target.data.name.toLowerCase() === lowered || (target.data.aliases || []).some((alias) => alias.toLowerCase() === lowered);
    }
    static #resolvePrefixRoute(bot, body) {
        const routingTokens = body.trim().split(/\s+/g).filter(Boolean);
        const trigger = (routingTokens.shift() || "").toLowerCase();
        if (!trigger)
            return null;
        const normal = bot.loader.commands.normal?.find((command) => Utils.#matchAlias(command, trigger) && command.data.as_prefix) || null;
        const group = bot.loader.commands.group?.find((entry) => Utils.#matchAlias(entry, trigger) && entry.data.as_prefix) || null;
        if (group) {
            const maybeSub = (routingTokens.shift() || "").toLowerCase();
            const sub = group.data.commands.find((command) => Utils.#matchAlias(command, maybeSub) && command.data.as_prefix) ||
                group.data.commands.find((command) => command.data.fallback && command.data.as_prefix) ||
                null;
            if (sub) {
                const consumedTokens = maybeSub ? 2 : 1;
                return { command: sub, group, consumedTokens };
            }
        }
        if (!normal)
            return null;
        return { command: normal, group: null, consumedTokens: 1 };
    }
    static async handleMessage(bot, message, isEdit = false) {
        if (!message || message.author?.bot)
            return;
        if (message.partial) {
            try {
                await message.fetch();
            }
            catch {
                return;
            }
        }
        if (!message.content)
            return;
        const ctx = bot.getContext(message);
        ctx.isEditedMessage = Boolean(isEdit);
        Utils.#validateContextRestrictions(ctx);
        const prefix = await Utils.#resolvePrefix(bot, ctx, message);
        if (!prefix)
            return;
        const body = message.content.slice(prefix.length).trim();
        if (!body.length)
            return;
        const resolved = Utils.#resolvePrefixRoute(bot, body);
        if (!resolved)
            return;
        const argsBody = Utils.#consumeHeadTokens(body, resolved.consumedTokens);
        const useQuoted = resolved.command.params?.quoted !== false;
        const args = argsBody.length ? Utils.splitArgs(argsBody, useQuoted, false) : [];
        await Utils.executeCommand(ctx, resolved.command, {
            group: resolved.group,
            source: "prefix",
            args,
            prefix,
        });
    }
    static #findSlashCommand(bot, interaction) {
        const subCommand = interaction.options.getSubcommand(false);
        if (subCommand) {
            const group = bot.loader.commands.group?.get(interaction.commandName) || null;
            if (!group?.data?.as_slash)
                return null;
            const command = group.data.commands.find((entry) => entry.data.name === subCommand && entry.data.as_slash) ||
                group.data.commands.find((entry) => entry.data.fallback && entry.data.as_slash) ||
                null;
            if (!command)
                return null;
            return { command, group };
        }
        const command = bot.loader.commands.normal?.find((entry) => entry.data.name === interaction.commandName && entry.data.as_slash) || null;
        if (!command)
            return null;
        return { command, group: null };
    }
    static #extractInteractionLookup(interaction) {
        const checks = [
            ["isMenuActionItem", "overflowMenu", "customId"],
            ["isOverflowMenu", "overflowMenu", "customId"],
            ["isAutocomplete", "autocomplete", "commandName"],
            ["isButton", "button", "customId"],
            ["isModalSubmit", "modalSubmit", "customId"],
            ["isMessageContextMenuCommand", "messageContextMenu", "commandName"],
            ["isUserContextMenuCommand", "userContextMenu", "commandName"],
            ["isChannelSelectMenu", "channelSelectMenu", "customId"],
            ["isMentionableSelectMenu", "mentionableSelectMenu", "customId"],
            ["isRoleSelectMenu", "roleSelectMenu", "customId"],
            ["isStringSelectMenu", "stringSelectMenu", "customId"],
            ["isUserSelectMenu", "userSelectMenu", "customId"],
        ];
        for (const [guard, typeKey, prop] of checks) {
            if (typeof interaction[guard] === "function" && interaction[guard]()) {
                return { typeKey, key: interaction[prop] };
            }
        }
        return null;
    }
    static #resolveInteractionModule(bot, interaction) {
        const target = Utils.#extractInteractionLookup(interaction);
        if (!target)
            return null;
        const resolveBucket = (typeKey, lookupKey = target.key) => {
            if (!lookupKey)
                return null;
            const bucket = bot.loader.interactions?.[typeKey];
            const exact = bucket?.get?.(lookupKey);
            if (exact)
                return exact;
            return bot.loader.resolvePatternInteraction?.(typeKey, lookupKey, interaction) || null;
        };
        const direct = resolveBucket(target.typeKey);
        if (direct)
            return direct;
        if (target.typeKey === "overflowMenu") {
            if (interaction.overflowMenuCustomId && interaction.overflowMenuCustomId !== target.key) {
                const parentMatch = resolveBucket("overflowMenu", interaction.overflowMenuCustomId);
                if (parentMatch)
                    return parentMatch;
            }
            return resolveBucket("button");
        }
        return null;
    }
    static async #executeInteractionModule(bot, interaction, moduleData) {
        if (!moduleData?.code)
            return;
        if (moduleData.code.length >= 2) {
            await moduleData.code(bot, interaction);
            return;
        }
        await moduleData.code(interaction);
    }
    static async #runAnyInteractionHooks(bot, interaction) {
        for (const callback of bot.loader.interactions.anyInteraction.values()) {
            if (!callback?.code)
                continue;
            if (callback.code.length >= 2) {
                await callback.code(bot, interaction);
                continue;
            }
            await callback.code(interaction);
        }
    }
    static async handleInteraction(bot, rawInteraction) {
        if (!rawInteraction)
            return;
        const interaction = V2Adaptive_js_1.unwrapOverflowFallbackInteraction(rawInteraction);
        const ctx = bot.getContext(interaction);
        Utils.#validateContextRestrictions(ctx);
        if (interaction.isChatInputCommand?.()) {
            const resolved = Utils.#findSlashCommand(bot, interaction);
            if (!resolved)
                return;
            await Utils.executeCommand(ctx, resolved.command, {
                group: resolved.group,
                source: "slash",
                interaction,
                prefix: "/",
            });
            return;
        }
        if (bot.persistentRouters?.size && typeof interaction.customId === "string") {
            for (const router of bot.persistentRouters.values()) {
                if (router.matches(interaction.customId)) {
                    const handled = await router.handle(interaction, bot);
                    if (handled) {
                        await Utils.#runAnyInteractionHooks(bot, interaction);
                        return;
                    }
                }
            }
        }
        const matched = Utils.#resolveInteractionModule(bot, interaction);
        if (matched) {
            await Utils.#executeInteractionModule(bot, interaction, matched);
        }
        await Utils.#runAnyInteractionHooks(bot, interaction);
    }
    static async runPrefixCommand(ctx, command, args, group) {
        await Utils.executeCommand(ctx, command, {
            group: group || null,
            source: "prefix",
            args,
            prefix: ctx.prefix,
        });
    }
    static async runInteractionCommand(ctx, interaction) {
        const resolved = Utils.#findSlashCommand(ctx.bot, interaction);
        if (!resolved)
            return;
        await Utils.executeCommand(ctx, resolved.command, {
            group: resolved.group,
            source: "slash",
            interaction,
            prefix: "/",
        });
    }
    static splitArgs(text, special = true, removeNewLines = false) {
        if (!special) {
            return text.trim().split(/ +/g).filter(Boolean);
        }
        const regexp = /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[\S]+)/gim;
        const clean = text.replaceAll(/\r|\n/gm, removeNewLines ? "" : "#ER_BREAK_LINE#");
        const args = [];
        let match;
        while ((match = regexp.exec(clean))) {
            args.push(match[0].replace(/^(['"])(.*)\1$/, "$2").replace(/\\(.)/gim, "$1"));
        }
        return args.map((arg) => arg.replaceAll("#ER_BREAK_LINE#", "\n"));
    }
}
exports.Utils = Utils;
//# sourceMappingURL=Utils.js.map