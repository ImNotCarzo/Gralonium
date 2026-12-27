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

/** Map of locale code (e.g. `en`, `es`, `es-ES`) to its partial label overrides. */
export type HelpCommandLabelsByLocale = Record<string, HelpCommandLabels>;

/** Resolves labels for a locale; returning `undefined` falls back to the defaults. */
export type HelpCommandLabelResolver = (locale: string) => HelpCommandLabels | undefined;

/**
 * Accepted shapes for `HelpCommandOptions.labels`:
 * - a flat `HelpCommandLabels` map (legacy, applies to every locale);
 * - a map keyed by locale (`{ en: {...}, es: {...} }`);
 * - a resolver function `(locale) => labels`.
 */
export type HelpCommandLabelsInput = HelpCommandLabels | HelpCommandLabelsByLocale | HelpCommandLabelResolver;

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
  labels?: HelpCommandLabelsInput;
  /** Locale used when the context carries no `guildLocale`/`locale`. Defaults to `"en"`. */
  defaultLocale?: string;
}

const DEFAULT_LABELS: Required<HelpCommandLabels> = {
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

const LABEL_KEYS: Array<keyof HelpCommandLabels> = [
  "welcomeTitle",
  "welcomeDescription",
  "notFound",
  "usage",
  "arguments",
  "noArguments",
  "subcommands",
  "noSubcommands",
  "commandsHeader",
  "footerSuffix",
];

function isResolver(value: unknown): value is HelpCommandLabelResolver {
  return typeof value === "function";
}

function isFlatLabels(value: unknown): value is HelpCommandLabels {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return LABEL_KEYS.some((key) => typeof record[key] === "string");
}

function isLocaleMap(value: unknown): value is HelpCommandLabelsByLocale {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  const entries = Object.entries(record);
  if (entries.length === 0) return false;
  return entries.every(([key, val]) => !(LABEL_KEYS as string[]).includes(key) && !!val && typeof val === "object");
}

/**
 * Built-in help command supporting both classic Embed mode (default for backwards compatibility)
 * and rich Components V2 mode (`useV2: true`) with optional pagination and localized labels.
 */
class HelpCommand {
  options: HelpCommandOptions;
  /** Base labels resolved with `defaultLocale` (kept for backwards compatibility). */
  labels: Required<HelpCommandLabels>;
  data: CommandBuilder;
  plugins: Plugin[];
  params: ParamsBuilder;

  constructor(options: HelpCommandOptions = {}) {
    this.options = options || {};
    this.plugins = Array.isArray(this.options.plugins) ? this.options.plugins : [];

    this.defaultLocale = this.options.defaultLocale || "en";
    this.labels = this.resolveLabelsFor(this.defaultLocale);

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

  defaultLocale: string;

  /** Resolves the locale that applies to a context: guildLocale, then locale, then defaultLocale. */
  resolveLocale(ctx: Partial<Context> | null | undefined): string {
    const guildLocale = (ctx as any)?.guildLocale;
    if (typeof guildLocale === "string" && guildLocale) return guildLocale;
    const locale = (ctx as any)?.locale;
    if (typeof locale === "string" && locale) return locale;
    return this.defaultLocale;
  }

  /** Labels for the locale carried by `ctx` (with fallback to defaults). */
  labelsFor(ctx: Partial<Context> | null | undefined): Required<HelpCommandLabels> {
    return this.resolveLabelsFor(this.resolveLocale(ctx));
  }

  /** Internal: computes labels for an explicit locale. */
  resolveLabelsFor(locale: string): Required<HelpCommandLabels> {
    const input = this.options.labels;
    let raw: HelpCommandLabels | undefined;

    if (isResolver(input)) {
      raw = input(locale);
      if (!raw && locale !== this.defaultLocale) raw = input(this.defaultLocale);
    } else if (isLocaleMap(input)) {
      raw = this.#pickLocale(input, locale);
    } else if (isFlatLabels(input)) {
      raw = input;
    }

    return { ...DEFAULT_LABELS, ...(raw || {}) };
  }

  #pickLocale(map: HelpCommandLabelsByLocale, locale: string): HelpCommandLabels | undefined {
    const normalized = String(locale || "");
    const lower = normalized.toLowerCase();
    const candidates = [
      normalized,
      lower,
      lower.split(/[-_]/)[0],
      this.defaultLocale,
      this.defaultLocale.toLowerCase(),
      this.defaultLocale.toLowerCase().split(/[-_]/)[0],
      "en",
    ];
    for (const candidate of candidates) {
      if (!candidate) continue;
      const exact = map[candidate];
      if (exact) return exact;
      const matchKey = Object.keys(map).find((key) => key.toLowerCase() === candidate);
      if (matchKey) return map[matchKey];
    }
    return undefined;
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
      const groupName = entry.group ? entry.group.data?.name : null;
      const name = groupName ? `${groupName} ${entry.data.name}` : entry.data.name;
      if (
        hidden.has(this.c(entry.data.name)) ||
        hidden.has(this.c(name)) ||
        (groupName && hidden.has(this.c(groupName)))
      ) {
        continue;
      }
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
    const labels = this.labelsFor(ctx);
    if (!this.options.useV2) {
      await ctx.send({ embeds: [this.doEmbed(ctx).setDescription(labels.welcomeDescription)] });
      return;
    }

    const items = this.#getVisibleCommandEntries(ctx);
    const botName = ctx.bot.user?.username || "Bot";
    const cardColor = this.options.color ?? "Blurple";
    const perPage = Math.max(1, Number(this.options.perPage) || 8);

    if (items.length === 0) {
      const card = ComponentsV2Builder.card({
        color: cardColor,
        title: labels.welcomeTitle,
        description: labels.welcomeDescription,
        thumbnail: ctx.bot.user?.displayAvatarURL?.(),
        footer: `${botName}${labels.footerSuffix}`,
      });
      await ctx.send(card, { ephemeral: this.options.ephemeral });
      return;
    }

    if (this.options.paginated !== false && items.length > perPage) {
      const paginator = new V2Paginator({
        author: ctx.author,
        color: cardColor,
        title: labels.welcomeTitle,
        subtitle: labels.welcomeDescription,
        thumbnail: ctx.bot.user?.displayAvatarURL?.(),
        items,
        perPage,
        footer: `${botName}${labels.footerSuffix}`,
        thirdPartyMode: this.options.thirdPartyMode || "reject",
        closeButton: this.options.closeButton,
      });
      await paginator.send(ctx, { ephemeral: this.options.ephemeral });
      return;
    }

    const list = ComponentsV2Builder.list({
      color: cardColor,
      title: labels.welcomeTitle,
      subtitle: labels.welcomeDescription,
      thumbnail: ctx.bot.user?.displayAvatarURL?.(),
      items,
      footer: `${botName}${labels.footerSuffix}`,
    });
    await ctx.send(list, { ephemeral: this.options.ephemeral });
  }

  async sendNotFound(ctx: Context): Promise<void> {
    const labels = this.labelsFor(ctx);
    if (!this.options.useV2) {
      await ctx.send(labels.notFound);
      return;
    }

    const card = ComponentsV2Builder.card({
      color: this.options.errorColor ?? "danger",
      description: labels.notFound,
    });
    await ctx.send(card, { ephemeral: this.options.ephemeral ?? true });
  }

  async sendCommand(ctx: Context, command: CommandHelpingObject): Promise<void> {
    const labels = this.labelsFor(ctx);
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
            .addFields({ name: labels.usage, value: usageStr })
            .addFields({ name: labels.arguments, value: argsDetails || labels.noArguments }),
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
        [labels.usage, `\`${usageStr}\``],
        [labels.arguments, argsDetails || labels.noArguments],
      ],
      footer: `${botName}${labels.footerSuffix}`,
    });
    await ctx.send(card, { ephemeral: this.options.ephemeral });
  }

  async sendGroup(ctx: Context, group: GroupHelpingObject): Promise<void> {
    const labels = this.labelsFor(ctx);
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
            .addFields({ name: labels.subcommands, value: subList.length ? subList.join("\n") : labels.noSubcommands }),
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
      fields: [[labels.subcommands, subList.length ? subList.join("\n") : labels.noSubcommands]],
      footer: `${botName}${labels.footerSuffix}`,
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

  doEmbed(ctx: Context): discord_js_1.EmbedBuilder {
    const labels = this.labelsFor(ctx);
    return new discord_js_1.EmbedBuilder()
      .setAuthor({ name: ctx.author.username, iconURL: ctx.author.displayAvatarURL() })
      .setTimestamp()
      .setColor((this.options.color ?? "Blurple") as discord_js_1.ColorResolvable)
      .setFooter({ text: `${ctx.bot.user?.username}${labels.footerSuffix}`, iconURL: ctx.bot.user?.displayAvatarURL?.() });
  }

  c(str: string): string {
    return String(str).toLowerCase().trim();
  }
}

export { HelpCommand };
