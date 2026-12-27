import { Command, Types } from "../classes/Loader.js";
import * as P from "./builders/ParamsBuilder.js";
import { Context } from "./Context.js";
import { Gralonium } from "./Client.js";
import * as DJS from "discord.js";
import * as tslib_1 from "tslib";
import * as types_1 from "util/types";
import * as Errors from "./Errors.js";
import * as Cooldowns_js_1 from "./Cooldowns.js";
import * as V2Adaptive_js_1 from "./views/V2Adaptive.js";

class Utils {
  static noop(n: null = null): null {
    return n;
  }

  static #toLower(value: any) {
    return String(value || "").toLowerCase().trim();
  }

  static #isBlank(value: any) {
    return value === undefined || value === null || value === "";
  }

  /**
   * Extracts a Discord snowflake from a raw ID or a mention (`<@123>`, `<@!123>`, `<@&123>`, `<#123>`).
   * Returns `null` when the query is not an ID or a mention, so names like `pepe123` are never fetched as IDs.
   */
  static #extractId(query: any): string | null {
    const raw = String(query ?? "").trim();
    if (/^\d{15,25}$/.test(raw)) return raw;
    const mention = raw.match(/^<(?:@!?|@&|#)(\d+)>$/);
    if (mention) return mention[1];
    return null;
  }

  static #consumeHeadTokens(text: any, count: any) {
    let output = String(text || "").trim();
    for (let index = 0; index < count; index += 1) {
      output = output.replace(/^\S+\s*/u, "");
      if (!output.length) return "";
    }
    return output.trimStart();
  }

  static async getMember(query: string, options: { guild: DJS.Guild; force: boolean }): Promise<DJS.GuildMember | null> {
    if (!query || !options?.guild) return null;

    const cleanQuery = Utils.#toLower(query);
    if (!cleanQuery) return null;
    const id = Utils.#extractId(query);
    let member = id ? options.guild.members.cache.get(id) : null;

    const matchesName = (target: any, allowPartial: boolean) => {
      const username = Utils.#toLower(target.user?.username);
      const displayName = Utils.#toLower(target.displayName);
      const globalName = Utils.#toLower(target.user?.globalName);
      if (username === cleanQuery || displayName === cleanQuery || globalName === cleanQuery) return true;
      if (!allowPartial) return false;
      return username.includes(cleanQuery) || displayName.includes(cleanQuery) || globalName.includes(cleanQuery);
    };

    member =
      member ||
      options.guild.members.cache.find((target: any) => matchesName(target, false)) ||
      options.guild.members.cache.find((target: any) => matchesName(target, true)) ||
      null;

    if (!member && id && options.force) {
      member = (await options.guild.members.fetch(id).catch(Utils.noop)) || null;
    }

    return member;
  }

  static async getChannel<T = DJS.Channel>(query: string, options: { guild: DJS.Guild | null; force?: boolean }): Promise<T | null> {
    if (!query || !options?.guild) return null;

    const cleanQuery = Utils.#toLower(query);
    if (!cleanQuery) return null;
    const id = Utils.#extractId(query);
    let channel = id ? options.guild.channels.cache.get(id) : null;

    const matchesName = (target: any, allowPartial: boolean) => {
      const name = Utils.#toLower(target.name);
      if (name === cleanQuery) return true;
      return allowPartial && name.includes(cleanQuery);
    };

    channel =
      channel ||
      options.guild.channels.cache.find((target: any) => matchesName(target, false)) ||
      options.guild.channels.cache.find((target: any) => matchesName(target, true)) ||
      null;

    if (!channel && id && options.force) {
      channel = (await options.guild.channels.fetch(id).catch(Utils.noop)) || null;
    }

    return channel as T | null;
  }

  static async getRole(query: string, options: { guild: DJS.Guild | null; force?: boolean }): Promise<DJS.Role | null> {
    if (!query || !options?.guild) return null;

    const cleanQuery = Utils.#toLower(query);
    if (!cleanQuery) return null;
    const id = Utils.#extractId(query);
    let role = id && options.guild ? options.guild.roles.cache.get(id) : null;

    const matchesName = (target: any, allowPartial: boolean) => {
      const name = Utils.#toLower(target.name);
      if (name === cleanQuery) return true;
      return allowPartial && name.includes(cleanQuery);
    };

    role =
      role ||
      options.guild.roles.cache.find((target: any) => matchesName(target, false)) ||
      options.guild.roles.cache.find((target: any) => matchesName(target, true)) ||
      null;

    if (!role && id && options.force) {
      role = (await options.guild.roles.fetch(id).catch(Utils.noop)) || null;
    }

    return role;
  }

  static async getUser(query: string, bot: Gralonium): Promise<DJS.User | null> {
    if (!query) return null;

    const cleanQuery = Utils.#toLower(query);
    if (!cleanQuery) return null;
    const id = Utils.#extractId(query);

    const cached =
      (id ? bot.users.cache.get(id) : null) ||
      bot.users.cache.find((user: any) => {
        const username = Utils.#toLower(user.username);
        const globalName = Utils.#toLower(user.globalName);
        return globalName === cleanQuery || username === cleanQuery || user.id === query;
      }) ||
      null;

    if (cached) return cached;
    if (!id) return null;

    try {
      return await bot.users.fetch(id);
    } catch {
      return null;
    }
  }

  static #assertCommandShape(command: any) {
    if (!command?.data?.name || typeof command.code !== "function") {
      throw new Error("Invalid command module shape: expected { data: CommandBuilder, code(ctx) }.");
    }
  }

  static #cloneParams(paramsBuilder: any) {
    if (!paramsBuilder?.params?.length) return [];
    return paramsBuilder.params.map((param: any) => ({ ...param, value: undefined }));
  }

  static async transform(input: string, param: any, ctx: Context, seeable: boolean = true, attachmentIndex: number = 0): Promise<{ break: boolean; value: any }> {
    if (!input && seeable) {
      return { break: false, value: null };
    }

    if (param.choices?.length) {
      const normalizedInput = Utils.#toLower(input);
      const selected = param.choices.find(
        (choice: any) => Utils.#toLower(choice.name) === normalizedInput || String(choice.value) === String(input)
      );
      if (selected) return { break: false, value: selected.value };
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
      if (lowered !== "true" && lowered !== "false") throw new Errors.InvalidParamBoolean(ctx, param);
      return { break: false, value: lowered === "true" };
    }

    if (param.type === DJS.ApplicationCommandOptionType.User) {
      const member = ctx.guild ? await Utils.getMember(String(input), { guild: ctx.guild, force: true }) : await Utils.getUser(String(input), ctx.bot);
      if (member) return { break: false, value: member };
      throw new Errors.InvalidParamMember(ctx, param);
    }

    if (param.type === DJS.ApplicationCommandOptionType.Mentionable) {
      const rawInput = String(input ?? "").trim();
      if (/^<@&\d+>$/.test(rawInput) && ctx.guild) {
        const role = await Utils.getRole(rawInput, { guild: ctx.guild, force: true });
        if (role) return { break: false, value: role };
      }

      const memberOrUser = ctx.guild
        ? await Utils.getMember(rawInput, { guild: ctx.guild, force: true })
        : await Utils.getUser(rawInput, ctx.bot);
      if (memberOrUser) return { break: false, value: memberOrUser };

      if (ctx.guild) {
        const role = await Utils.getRole(rawInput, { guild: ctx.guild, force: true });
        if (role) return { break: false, value: role };
      }

      throw new Errors.InvalidParam(ctx, `${param.name} must resolve to a valid user or role.`, { param });
    }

    if (param.type === DJS.ApplicationCommandOptionType.Channel) {
      const channel = await Utils.getChannel(String(input), { guild: ctx.guild, force: true });
      if (!channel) throw new Errors.InvalidParamChannel(ctx, param);

      const channelTypes = param.channel_types ?? param.channelTypes;
      if (channelTypes?.length && !channelTypes.includes(channel.type)) {
        throw new Errors.InvalidChannelType(ctx, param, channel.type, channelTypes);
      }

      return { break: false, value: channel };
    }

    if (param.type === DJS.ApplicationCommandOptionType.Role) {
      const role = await Utils.getRole(String(input), { guild: ctx.guild, force: true });
      if (role) return { break: false, value: role };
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
      const attachment =
        list[attachmentIndex] ??
        (attachmentIndex === 0 && typeof attachments?.first === "function" ? attachments.first() : null) ??
        null;
      if (!attachment && param.required) throw new Errors.InvalidParamAttachment(ctx, param);
      return { break: false, value: attachment };
    }

    return { break: false, value: input ?? null };
  }

  static async #resolvePrefixParams(ctx: any, command: any, args: any) {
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
        } else {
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
      } else {
        const transformed = await Utils.transform(raw, param, ctx);
        param.value = transformed.value;
      }

      argIndex += 1;
    }

    ctx.params = params;
    ctx.args = args;
  }

  static #resolveInteractionParamValue(interaction: any, param: any) {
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

  static async #resolveInteractionParams(ctx: any, command: any, interaction: any) {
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

  static async #runPlugins(ctx: any, command: any) {
    const plugins = [...(command.plugins ?? []), ...ctx.bot.loader.globalPlugins];
    for (const plugin of plugins) {
      if (types_1.isPromise(plugin)) {
        const resolved = await (plugin as Promise<any>);
        if (!(await resolved(ctx))) return false;
        continue;
      }

      if (!(await plugin(ctx))) return false;
    }

    return true;
  }

  static async #runPredicates(ctx: any, predicates: any) {
    for (const predicate of predicates) {
      if (!predicate) continue;
      if (!(await predicate(ctx))) return false;
    }
    return true;
  }

  static #getMemberPermissions(ctx: any) {
    if (!ctx.member) return null;

    if (ctx.member.permissions?.has) {
      return ctx.member.permissions;
    }

    if (ctx.member.permissions !== undefined) {
      try {
        return new DJS.PermissionsBitField(ctx.member.permissions);
      } catch {
        return null;
      }
    }

    return null;
  }

  static #assertRequiredPermissions(ctx: any, requiredUserPerms: any = [], requiredBotPerms: any = []) {
    if (!ctx.guild) return;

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

  static async #applyCooldown(ctx: any, command: any) {
    const cooldown = command?.data?.cooldown;
    if (!cooldown?.seconds || cooldown.seconds <= 0) return;

    const bucket = cooldown.bucket || Cooldowns_js_1.Bucket.User;
    const source = Cooldowns_js_1.Cooldowns.resolveSource(ctx, bucket);
    const cooldownMs = cooldown.seconds * 1000;
    const commandKey = Cooldowns_js_1.Cooldowns.resolveKey(command, ctx.parent);

    const active = await ctx.bot.cooldowns.check(commandKey, source, cooldownMs, bucket);
    if (active) throw new Errors.CommandInCooldown(ctx, active.left);

    await ctx.bot.cooldowns.setCooldownSource(commandKey, source, bucket, cooldownMs);
  }

  static #validateContextRestrictions(ctx: any) {
    if (ctx.guild && ctx.bot.ops.restrictions?.guildIDs?.has(String(ctx.guild.id))) {
      throw new Errors.RestrictedGuild(ctx, ctx.guild);
    }

    if (ctx.bot.ops.restrictions?.userIDs?.has(ctx.author.id)) {
      throw new Errors.RestrictedUser(ctx, ctx.author);
    }
  }

  static #prepareExecutionContext(ctx: any, command: any, group: any, source: any, prefix: any = "") {
    ctx.command = command;
    ctx.parent = group;
    ctx.prefix = prefix;
    ctx.args = source === "prefix" ? [] : null;
    ctx.params = [];
  }

  static #assertGuildRestrictions(ctx: any, command: any, group: any) {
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

  static async #resolveCommandInput(ctx: any, command: any, options: any) {
    if (options.source === "prefix") {
      await Utils.#resolvePrefixParams(ctx, command, options.args ?? []);
      return;
    }

    if (!options.interaction) {
      throw new Error("Missing interaction for slash execution.");
    }

    await Utils.#resolveInteractionParams(ctx, command, options.interaction);
  }

  static async #runPreExecution(ctx: any, command: any, group: any) {
    Utils.#assertRequiredPermissions(
      ctx,
      [...(group?.data?.userPermissions ?? []), ...(command.data?.userPermissions ?? [])],
      [...(group?.data?.botPermissions ?? []), ...(command.data?.botPermissions ?? [])]
    );

    const canRunPlugins = await Utils.#runPlugins(ctx, command);
    if (!canRunPlugins) return false;

    const canRunGuards = await Utils.#runPredicates(ctx, [...(group?.data?.guards ?? []), ...(command.data?.guards ?? [])]);
    if (!canRunGuards) return false;

    await Utils.#applyCooldown(ctx, command);
    return true;
  }

  static async executeCommand(ctx: Context, command: Command<Types.Normal>, options: { group?: Command<Types.Group> | null; source: "prefix" | "slash"; args?: string[] | null; interaction?: DJS.ChatInputCommandInteraction | null; prefix?: string }): Promise<void> {
    Utils.#assertCommandShape(command);

    const { group = null, source, prefix = "" } = options;
    Utils.#prepareExecutionContext(ctx, command, group, source, prefix);
    Utils.#assertGuildRestrictions(ctx, command, group);

    const canProceed = await Utils.#runPreExecution(ctx, command, group);
    if (!canProceed) return;

    await Utils.#resolveCommandInput(ctx, command, options);

    if (typeof ctx.bot?.ops?.beforeExecute === "function") {
      const shouldContinue = await ctx.bot.ops.beforeExecute(ctx, command, options);
      if (shouldContinue === false) return;
    }

    await command.code(ctx);

    if (typeof ctx.bot?.ops?.afterExecute === "function") {
      await ctx.bot.ops.afterExecute(ctx, command, options);
    }
  }

  static async #resolvePrefix(bot: any, ctx: any, message: any) {
    const loweredContent = message.content.toLowerCase();

    if (typeof bot.ops.prefix === "string") {
      return loweredContent.startsWith(bot.ops.prefix.toLowerCase()) ? bot.ops.prefix : null;
    }

    if (Array.isArray(bot.ops.prefix)) {
      return bot.ops.prefix.find((prefix: any) => loweredContent.startsWith(prefix.toLowerCase())) || null;
    }

    if (types_1.isAsyncFunction(bot.ops.prefix) || typeof bot.ops.prefix === "function") {
      const resolved = await bot.ops.prefix(ctx);
      if (!resolved) return null;

      if (Array.isArray(resolved)) {
        return resolved.find((prefix: any) => loweredContent.startsWith(String(prefix).toLowerCase())) || null;
      }

      const resolvedStr = String(resolved);
      return loweredContent.startsWith(resolvedStr.toLowerCase()) ? resolvedStr : null;
    }

    return null;
  }

  static #matchAlias(target: any, value: any) {
    const lowered = value.toLowerCase();
    return target.data.name.toLowerCase() === lowered || (target.data.aliases || []).some((alias: any) => alias.toLowerCase() === lowered);
  }

  static #resolvePrefixRoute(bot: any, body: any) {
    const routingTokens = body.trim().split(/\s+/g).filter(Boolean);
    const trigger = (routingTokens.shift() || "").toLowerCase();
    if (!trigger) return null;

    const normal =
      bot.loader.commands.normal?.find((command: any) => Utils.#matchAlias(command, trigger) && command.data.as_prefix) || null;

    const group = bot.loader.commands.group?.find((entry: any) => Utils.#matchAlias(entry, trigger) && entry.data.as_prefix) || null;

    if (group) {
      const maybeSub = (routingTokens.shift() || "").toLowerCase();
      const sub =
        group.data.commands.find((command: any) => Utils.#matchAlias(command, maybeSub) && command.data.as_prefix) ||
        group.data.commands.find((command: any) => command.data.fallback && command.data.as_prefix) ||
        null;

      if (sub) {
        const consumedTokens = maybeSub ? 2 : 1;
        return { command: sub, group, consumedTokens };
      }
    }

    if (!normal) return null;
    return { command: normal, group: null, consumedTokens: 1 };
  }

  static async handleMessage(bot: Gralonium, message: DJS.Message, isEdit: boolean = false): Promise<void> {
    if (!message || message.author?.bot) return;

    if (message.partial) {
      try {
        await message.fetch();
      } catch {
        return;
      }
    }

    if (!message.content) return;

    const ctx = bot.getContext(message);
    ctx.isEditedMessage = Boolean(isEdit);
    Utils.#validateContextRestrictions(ctx);

    const prefix = await Utils.#resolvePrefix(bot, ctx, message);
    if (!prefix) return;

    const body = message.content.slice(prefix.length).trim();
    if (!body.length) return;

    const resolved = Utils.#resolvePrefixRoute(bot, body);
    if (!resolved) return;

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

  static #findSlashCommand(bot: any, interaction: any) {
    const subCommand = interaction.options.getSubcommand(false);

    if (subCommand) {
      const group = bot.loader.commands.group?.get(interaction.commandName) || null;
      if (!group?.data?.as_slash) return null;

      const command =
        group.data.commands.find((entry: any) => entry.data.name === subCommand && entry.data.as_slash) ||
        group.data.commands.find((entry: any) => entry.data.fallback && entry.data.as_slash) ||
        null;

      if (!command) return null;
      return { command, group };
    }

    const command = bot.loader.commands.normal?.find((entry: any) => entry.data.name === interaction.commandName && entry.data.as_slash) || null;
    if (!command) return null;

    return { command, group: null };
  }

  static #extractInteractionLookup(interaction: any) {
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

  static #resolveInteractionModule(bot: any, interaction: any) {
    const target = Utils.#extractInteractionLookup(interaction);
    if (!target) return null;

    const resolveBucket = (typeKey: any, lookupKey: any = target.key) => {
      if (!lookupKey) return null;
      const bucket = bot.loader.interactions?.[typeKey];
      const exact = bucket?.get?.(lookupKey);
      if (exact) return exact;
      return bot.loader.resolvePatternInteraction?.(typeKey, lookupKey, interaction) || null;
    };

    const direct = resolveBucket(target.typeKey);
    if (direct) return direct;

    if (target.typeKey === "overflowMenu") {
      if (interaction.overflowMenuCustomId && interaction.overflowMenuCustomId !== target.key) {
        const parentMatch = resolveBucket("overflowMenu", interaction.overflowMenuCustomId);
        if (parentMatch) return parentMatch;
      }
      return resolveBucket("button");
    }

    return null;
  }

  static async #executeInteractionModule(bot: any, interaction: any, moduleData: any) {
    if (!moduleData?.code) return;

    if (moduleData.code.length >= 2) {
      await moduleData.code(bot, interaction);
      return;
    }

    await moduleData.code(interaction);
  }

  static async #runAnyInteractionHooks(bot: any, interaction: any) {
    for (const callback of bot.loader.interactions.anyInteraction.values()) {
      if (!callback?.code) continue;

      if (callback.code.length >= 2) {
        await callback.code(bot, interaction);
        continue;
      }

      await callback.code(interaction);
    }
  }

  static async handleInteraction(bot: Gralonium, rawInteraction: DJS.Interaction): Promise<void> {
    if (!rawInteraction) return;

    const interaction: any = V2Adaptive_js_1.unwrapOverflowFallbackInteraction(rawInteraction as any);
    const ctx = bot.getContext(interaction);
    Utils.#validateContextRestrictions(ctx);

    if (interaction.isChatInputCommand?.()) {
      const resolved = Utils.#findSlashCommand(bot, interaction);
      if (!resolved) return;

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

  static async runPrefixCommand(ctx: Context, command: Command<Types.Normal>, args: string[], group?: Command<Types.Group>): Promise<void> {
    await Utils.executeCommand(ctx, command, {
      group: group || null,
      source: "prefix",
      args,
      prefix: ctx.prefix,
    });
  }

  static async runInteractionCommand(ctx: Context, interaction: DJS.ChatInputCommandInteraction): Promise<void> {
    const resolved = Utils.#findSlashCommand(ctx.bot, interaction);
    if (!resolved) return;

    await Utils.executeCommand(ctx, resolved.command, {
      group: resolved.group,
      source: "slash",
      interaction,
      prefix: "/",
    });
  }

  static splitArgs(text: string, special: boolean = true, removeNewLines: boolean = false): string[] {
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

    return args.map((arg: any) => arg.replaceAll("#ER_BREAK_LINE#", "\n"));
  }
}

export { Utils };
