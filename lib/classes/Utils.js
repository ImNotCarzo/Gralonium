"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Utils = void 0;
const prefix_js_1 = require("./routing/prefix.js");
const DJS = require("discord.js");
const types_1 = require("node:util/types");
const Errors = require("./Errors.js");
const Cooldowns_js_1 = require("./Cooldowns.js");
const Plugins_js_1 = require("./Plugins.js");
const V2Adaptive_js_1 = require("./views/V2Adaptive.js");
const interactions_js_1 = require("./routing/interactions.js");
class Utils {
    static noop(_reason) {
        return null;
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
    // Local adapters may use shorter mention IDs. Never send those IDs to Discord.
    static #canFetch(id) {
        return id !== null && id.length >= 15 && id.length <= 25;
    }
    static #findNamed(cache, query) {
        let partial = null;
        const exact = cache.find(target => {
            const name = Utils.#toLower(target.name);
            if (name === query)
                return true;
            if (!partial && name.includes(query))
                partial = target;
            return false;
        });
        return exact ?? partial;
    }
    static async getMember(query, options) {
        if (!query || !options?.guild)
            return null;
        const cleanQuery = Utils.#toLower(query);
        if (!cleanQuery)
            return null;
        const id = Utils.#extractId(query);
        let member = id ? options.guild.members.cache.get(id) : null;
        if (!id) {
            let partial = null;
            member = options.guild.members.cache.find(target => {
                const username = Utils.#toLower(target.user?.username);
                const displayName = Utils.#toLower(target.displayName);
                const globalName = Utils.#toLower(target.user?.globalName);
                if (username === cleanQuery || displayName === cleanQuery || globalName === cleanQuery)
                    return true;
                if (!partial && (username.includes(cleanQuery) || displayName.includes(cleanQuery) || globalName.includes(cleanQuery))) {
                    partial = target;
                }
                return false;
            }) ?? partial;
        }
        if (!member && options.force && Utils.#canFetch(id)) {
            member = (await options.guild.members.fetch(id).catch(Utils.noop)) || null;
        }
        return member ?? null;
    }
    static async getChannel(query, options) {
        if (!query || !options?.guild)
            return null;
        const cleanQuery = Utils.#toLower(query);
        if (!cleanQuery)
            return null;
        const id = Utils.#extractId(query);
        let channel = id ? options.guild.channels.cache.get(id) : null;
        if (!id)
            channel = Utils.#findNamed(options.guild.channels.cache, cleanQuery);
        if (!channel && options.force && Utils.#canFetch(id)) {
            channel = (await options.guild.channels.fetch(id).catch(Utils.noop)) || null;
        }
        return (channel ?? null);
    }
    static async getRole(query, options) {
        if (!query || !options?.guild)
            return null;
        const cleanQuery = Utils.#toLower(query);
        if (!cleanQuery)
            return null;
        const id = Utils.#extractId(query);
        let role = id ? options.guild.roles.cache.get(id) : Utils.#findNamed(options.guild.roles.cache, cleanQuery);
        if (!role && options.force && Utils.#canFetch(id)) {
            role = (await options.guild.roles.fetch(id).catch(Utils.noop)) || null;
        }
        return role ?? null;
    }
    static async getUser(query, bot) {
        if (!query)
            return null;
        const cleanQuery = Utils.#toLower(query);
        if (!cleanQuery)
            return null;
        const id = Utils.#extractId(query);
        const cached = id ? bot.users.cache.get(id) : bot.users.cache.find((user) => {
            const username = Utils.#toLower(user.username);
            const globalName = Utils.#toLower(user.globalName);
            return globalName === cleanQuery || username === cleanQuery || user.id === query;
        }) ||
            null;
        if (cached)
            return cached;
        if (!Utils.#canFetch(id))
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
            if (!/^<@&\d+>$/.test(rawInput)) {
                const memberOrUser = ctx.guild
                    ? await Utils.getMember(rawInput, { guild: ctx.guild, force: true })
                    : await Utils.getUser(rawInput, ctx.bot);
                if (memberOrUser)
                    return { break: false, value: memberOrUser };
            }
            if (ctx.guild && !/^<@!?\d+>$/.test(rawInput)) {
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
            let attachment = null;
            if (attachments?.values) {
                let index = 0;
                for (const item of attachments.values()) {
                    if (index++ === attachmentIndex) {
                        attachment = item;
                        break;
                    }
                }
            }
            if (attachmentIndex === 0)
                attachment ??= attachments?.first?.() ?? null;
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
            if ((0, types_1.isPromise)(plugin)) {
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
        const parent = group?.data;
        const data = command.data;
        if (parent?.userPermissions?.length || parent?.botPermissions?.length || data.userPermissions?.length || data.botPermissions?.length) {
            Utils.#assertRequiredPermissions(ctx, [...(parent?.userPermissions ?? []), ...(data.userPermissions ?? [])], [...(parent?.botPermissions ?? []), ...(data.botPermissions ?? [])]);
        }
        if (command.plugins?.length || ctx.bot.loader.globalPlugins.length) {
            if (!(await Utils.#runPlugins(ctx, command)))
                return false;
        }
        if (parent?.guards?.length || data.guards?.length) {
            if (!(await Utils.#runPredicates(ctx, [...(parent?.guards ?? []), ...(data.guards ?? [])])))
                return false;
        }
        if (data.cooldown?.seconds > 0) {
            await (0, Plugins_js_1.cooldown)(data.cooldown.seconds, data.cooldown.bucket || Cooldowns_js_1.Bucket.User)(ctx);
        }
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
    static async handleMessage(bot, message, isEdit = false) {
        if (!message || message.author?.bot)
            return;
        if (message.partial) {
            try {
                message = (await message.fetch()) ?? message;
            }
            catch {
                return;
            }
        }
        if (!message.content || message.author?.bot)
            return;
        const configured = bot.ops.prefix;
        let ctx;
        if (typeof configured === "function" || bot.ops.restrictions) {
            ctx = bot.getContext(message);
            ctx.isEditedMessage = Boolean(isEdit);
            Utils.#validateContextRestrictions(ctx);
        }
        const prefixes = typeof configured === "function" ? await configured.call(bot.ops, ctx) : configured;
        const prefix = prefixes && (0, prefix_js_1.resolvePrefix)(message.content, prefixes);
        if (!prefix)
            return;
        const body = message.content.slice(prefix.length).trim();
        const resolved = (0, prefix_js_1.resolvePrefixRoute)(bot.loader, body);
        if (!resolved)
            return;
        ctx ??= bot.getContext(message);
        ctx.isEditedMessage = Boolean(isEdit);
        const { argsBody } = resolved;
        const useQuoted = resolved.command.params?.quoted !== false;
        const args = argsBody.length ? Utils.splitArgs(argsBody, useQuoted, false) : [];
        await Utils.executeCommand(ctx, resolved.command, {
            group: resolved.group,
            source: "prefix",
            args,
            prefix,
        });
    }
    static async handleInteraction(bot, rawInteraction) {
        if (!rawInteraction)
            return;
        const interaction = (0, V2Adaptive_js_1.unwrapOverflowFallbackInteraction)(rawInteraction);
        const ctx = bot.ops.restrictions ? bot.getContext(interaction) : null;
        if (ctx)
            Utils.#validateContextRestrictions(ctx);
        if (interaction.isChatInputCommand?.()) {
            const resolved = (0, interactions_js_1.findSlashCommand)(bot.loader, interaction);
            if (!resolved)
                return;
            await Utils.executeCommand(ctx ?? bot.getContext(interaction), resolved.command, {
                group: resolved.group,
                source: "slash",
                interaction,
                prefix: "/",
            });
            return;
        }
        await (0, interactions_js_1.routeComponent)(bot, interaction);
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
        const resolved = (0, interactions_js_1.findSlashCommand)(ctx.bot.loader, interaction);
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
        const regexp = /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|(?:\S|[\r\n])+/gs;
        const clean = removeNewLines ? text.replace(/[\r\n]/g, "") : text.replace(/\r/g, "\n");
        const args = [];
        let match;
        while ((match = regexp.exec(clean))) {
            const token = match[0];
            const quoted = token.length > 1 && (token[0] === '"' || token[0] === "'") && token.at(-1) === token[0];
            const value = quoted ? token.slice(1, -1) : token;
            args.push(value.includes("\\") ? value.replace(/\\(.)/gs, "$1") : value);
        }
        return args;
    }
}
exports.Utils = Utils;
//# sourceMappingURL=Utils.js.map