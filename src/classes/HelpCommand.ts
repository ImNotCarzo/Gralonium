import { EmbedBuilder } from "discord.js";
import type { ColorResolvable } from "./builders/ComponentsV2Builder.js";
import type { Context } from "./Context.js";
import type { CommandHelpingObject, GroupHelpingObject, Plugin } from "./Loader.js";
import type { V2ViewThirdPartyMode } from "./views/V2View.js";
import * as discord_js_1 from "discord.js";
import { CommandBuilder } from "./builders/CommandBuilder.js";
import { ParamsBuilder } from "./builders/ParamsBuilder.js";
import { ComponentsV2Builder } from "./builders/ComponentsV2Builder.js";
import { V2Paginator } from "./views/V2Paginator.js";
export interface HelpCommandLabels {
  welcomeTitle?: string;
  welcomeDescription?: string;
  notFound?: string;
  usage?: string;
  arguments?: string;
  noArguments?: string;
  subcommands?: string;
  noSubcommands?: string;
  commandsHeader?: string;
  footerSuffix?: string;
}
export interface HelpCommandOptions {
  useV2?: boolean;
  color?: ColorResolvable;
  errorColor?: ColorResolvable;
  ephemeral?: boolean;
  paginated?: boolean;
  perPage?: number;
  thirdPartyMode?: V2ViewThirdPartyMode;
  closeButton?: boolean | { label?: string; style?: any };
  name?: string;
  aliases?: string[];
  description?: string;
  queryDescription?: string;
  plugins?: Plugin[];
  hiddenCommands?: string[];
  filterCommand?: (command: CommandHelpingObject, ctx: Context) => boolean;
  labels?: HelpCommandLabels;
}
const DEFAULT_LABELS = {
  welcomeTitle: "Help",
  welcomeDescription: "Welcome to my help",
  notFound: "I was unable to find something related to that!",
  usage: "Usage",
  arguments: "Arguments",
  noArguments: "Without arguments.",
  subcommands: "Subcommands",
  noSubcommands: "Without sub commands.",
  commandsHeader: "Available commands",
  footerSuffix: "'s Help",
};

/**
 * Built-in help command supporting both classic Embed mode (default for backwards compatibility)
 * and rich Components V2 mode (`useV2: true`) with optional pagination and custom labels.
 */
class HelpCommand {
  options: HelpCommandOptions;
  labels: Required<HelpCommandLabels>;
  data: CommandBuilder;
  plugins: Plugin[];
  params: ParamsBuilder;

  constructor(options: HelpCommandOptions = {}) {
    this.options = options || {};
    this.labels = { ...DEFAULT_LABELS, ...(this.options.labels || {}) };
    this.plugins = Array.isArray(this.options.plugins) ? this.options.plugins : [];

    this.data = new CommandBuilder({
      name: this.options.name || "help",
      aliases: this.options.aliases || ["h"],
      description: this.options.description || "Shows this command",
    });

    this.params = new ParamsBuilder().addString({
      name: "query",
      description: this.options.queryDescription || "An optional command/group/subcommand name",
      required: false,
      ellipsis: true,
    });
  }

  async code(ctx: Context): Promise<void> {
    const query = ctx.get<string>("query");
    if (!query) {
      return this.sendEmpty(ctx);
    }

    const command = this.getCommand(ctx, query);
    if (command) {
      return this.sendCommand(ctx, command);
    }

    const group = this.getGroup(ctx, query);
    if (group) {
      return this.sendGroup(ctx, group);
    }

    return this.sendNotFound(ctx);
  }

  #getVisibleCommandEntries(ctx: any) {
    const hidden = new Set((this.options.hiddenCommands || []).map((n: any) => this.c(String(n))));
    const prefix = ctx.prefix || "/";
    const commands = ctx.bot.loader.walkCommands();
    const seenGroups = new Set();
    const entries = [];

    for (const entry of commands) {
      const name = entry.group ? `${entry.group.data.name} ${entry.data.name}` : entry.data.name;
      if (hidden.has(this.c(entry.data.name)) || hidden.has(this.c(name))) continue;
      if (typeof this.options.filterCommand === "function" && !this.options.filterCommand(entry, ctx)) {
        continue;
      }

      if (entry.group) {
        const gName = entry.group.data.name;
        if (!seenGroups.has(gName)) {
          seenGroups.add(gName);
          entries.push(`\`${prefix}${gName}\` — ${entry.group.data.description || "..."}`);
        }
      } else {
        entries.push(`\`${prefix}${entry.data.name}\` — ${entry.data.description || "..."}`);
      }
    }

    return entries;
  }

  async sendEmpty(ctx: Context): Promise<void> {
    if (!this.options.useV2) {
      await ctx.send({ embeds: [this.doEmbed(ctx).setDescription(this.labels.welcomeDescription)] });
      return;
    }

    const items = this.#getVisibleCommandEntries(ctx);
    const botName = ctx.bot.user?.username || "Bot";
    const cardColor = this.options.color ?? "Blurple";
    const perPage = Math.max(1, Number(this.options.perPage) || 8);

    if (items.length === 0) {
      const card = ComponentsV2Builder.card({
        color: cardColor,
        title: this.labels.welcomeTitle,
        description: this.labels.welcomeDescription,
        thumbnail: ctx.bot.user?.displayAvatarURL?.(),
        footer: `${botName}${this.labels.footerSuffix}`,
      });
      await ctx.send(card, { ephemeral: this.options.ephemeral });
      return;
    }

    if (this.options.paginated !== false && items.length > perPage) {
      const paginator = new V2Paginator({
        author: ctx.author,
        color: cardColor,
        title: this.labels.welcomeTitle,
        subtitle: this.labels.welcomeDescription,
        thumbnail: ctx.bot.user?.displayAvatarURL?.(),
        items,
        perPage,
        footer: `${botName}${this.labels.footerSuffix}`,
        thirdPartyMode: this.options.thirdPartyMode || "reject",
        closeButton: this.options.closeButton,
      });
      await paginator.send(ctx, { ephemeral: this.options.ephemeral });
      return;
    }

    const list = ComponentsV2Builder.list({
      color: cardColor,
      title: this.labels.welcomeTitle,
      subtitle: this.labels.welcomeDescription,
      thumbnail: ctx.bot.user?.displayAvatarURL?.(),
      items,
      footer: `${botName}${this.labels.footerSuffix}`,
    });
    await ctx.send(list, { ephemeral: this.options.ephemeral });
  }

  async sendNotFound(ctx: Context): Promise<void> {
    if (!this.options.useV2) {
      await ctx.send(this.labels.notFound);
      return;
    }

    const card = ComponentsV2Builder.card({
      color: this.options.errorColor ?? "danger",
      description: this.labels.notFound,
    });
    await ctx.send(card, { ephemeral: this.options.ephemeral ?? true });
  }

  async sendCommand(ctx: Context, command: CommandHelpingObject): Promise<void> {
    const cmdName = command.data.aliases?.length
      ? `[${[command.data.name].concat(command.data.aliases).join("|")}]`
      : command.data.name;

    const groupName = command.group
      ? command.group.data.aliases?.length
        ? `[${[command.group.data.name].concat(command.group.data.aliases).join("|")}] `
        : `${command.group.data.name} `
      : "";

    const argsDetails = command.params?.params?.length
      ? command.params.params.map((p: any) => `**${p.name}**${p.required ? "*" : "?"} :: ${p.description}`).join("\n")
      : null;

    const argsUsage = command.params?.params?.length
      ? command.params.params.map((p: any) => `${p.name}${p.required ? "*" : "?"}`).join(" ")
      : "";

    const usageStr = `${ctx.prefix}${groupName}${cmdName}${argsUsage ? ` ${argsUsage}` : ""}`.trim();

    if (!this.options.useV2) {
      await ctx.send({
        embeds: [
          this.doEmbed(ctx)
            .setTitle(command.data.name)
            .setDescription(command.data.description)
            .addFields({ name: this.labels.usage, value: usageStr })
            .addFields({ name: this.labels.arguments, value: argsDetails || this.labels.noArguments }),
        ],
      });
      return;
    }

    const botName = ctx.bot.user?.username || "Bot";
    const card = ComponentsV2Builder.card({
      color: this.options.color ?? "Blurple",
      title: `### ${command.data.name}`,
      subtitle: command.data.description,
      thumbnail: ctx.bot.user?.displayAvatarURL?.(),
      fields: [
        [this.labels.usage, `\`${usageStr}\``],
        [this.labels.arguments, argsDetails || this.labels.noArguments],
      ],
      footer: `${botName}${this.labels.footerSuffix}`,
    });
    await ctx.send(card, { ephemeral: this.options.ephemeral });
  }

  async sendGroup(ctx: Context, group: GroupHelpingObject): Promise<void> {
    const groupTitle = group.data.aliases?.length
      ? `[${[group.data.name].concat(group.data.aliases).join("|")}] `
      : group.data.name;

    const subList = group.subcommands.map((sub: any) => `\`${group.data.name} ${sub.data.name}\` :: ${sub.data.description}`);

    if (!this.options.useV2) {
      await ctx.send({
        embeds: [
          this.doEmbed(ctx)
            .setTitle(groupTitle)
            .setDescription(group.data.description)
            .addFields({ name: this.labels.subcommands, value: subList.length ? subList.join("\n") : this.labels.noSubcommands }),
        ],
      });
      return;
    }

    const botName = ctx.bot.user?.username || "Bot";
    const card = ComponentsV2Builder.card({
      color: this.options.color ?? "Blurple",
      title: `### ${groupTitle.trim()}`,
      subtitle: group.data.description,
      thumbnail: ctx.bot.user?.displayAvatarURL?.(),
      sections: [
        {
          heading: this.labels.subcommands,
          text: subList.length ? subList.join("\n") : this.labels.noSubcommands,
        },
      ],
      footer: `${botName}${this.labels.footerSuffix}`,
    });
    await ctx.send(card, { ephemeral: this.options.ephemeral });
  }

  // Comprueba si una cadena coincide con el nombre o algún alias de un comando o grupo.
  #matchesNameOrAlias(target: any, normalizedToken: any) {
    if (!target?.data) return false;
    if (this.c(target.data.name) === normalizedToken) return true;
    const aliases = target.data.aliases;
    return Array.isArray(aliases) && aliases.some((alias: any) => this.c(alias) === normalizedToken);
  }

  getCommand(ctx: Context, query: string): CommandHelpingObject | null {
    const all = ctx.bot.loader.walkCommands();
    const normalized = this.c(query);
    if (!normalized) return null;

    const rootMatch = all.find((cmd: any) => !cmd.group && this.#matchesNameOrAlias(cmd, normalized));
    if (rootMatch) return rootMatch;

    // Coincidencia segura por tokens para evitar inyección de regex cuando hay ?, +, . en nombres o alias.
    const tokens = normalized.split(/\s+/);
    if (tokens.length < 2) return null;

    const groupToken = tokens[0];
    const subToken = tokens.slice(1).join(" ");

    return (
      all.find(
        (cmd: any) =>
          cmd.group &&
          this.#matchesNameOrAlias(cmd.group, groupToken) &&
          this.#matchesNameOrAlias(cmd, subToken)
      ) || null
    );
  }

  getGroup(ctx: Context, query: string): GroupHelpingObject | null {
    const normalized = this.c(query);
    if (!normalized) return null;

    // Una sola llamada a walkCommands() para localizar el grupo y recolectar todos sus subcomandos.
    const all = ctx.bot.loader.walkCommands();
    const matchedGroup =
      all.find((cmd: any) => cmd.group && this.#matchesNameOrAlias(cmd.group, normalized))?.group || null;
    if (!matchedGroup) return null;

    const subcommands = all
      .filter((cmd: any) => cmd.group && cmd.group.data.name === matchedGroup.data.name)
      .map((cmd: any) => ({ ...cmd }));

    return { ...matchedGroup, subcommands };
  }

  doEmbed(ctx: Context): EmbedBuilder {
    return new discord_js_1.EmbedBuilder()
      .setAuthor({ name: ctx.author.username, iconURL: ctx.author.displayAvatarURL() })
      .setTimestamp()
      .setColor("Blurple")
      .setFooter({ text: `${ctx.bot.user?.username}${this.labels.footerSuffix}`, iconURL: ctx.bot.user?.displayAvatarURL?.() });
  }

  c(str: string): string {
    return String(str).toLowerCase().trim();
  }
}

export { HelpCommand };
