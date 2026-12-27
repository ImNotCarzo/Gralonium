import { describe, it, expect, vi } from "vitest";
import { ApplicationCommandOptionType, Collection, MessageFlags } from "discord.js";
import {
  CommandBuilder,
  Gralonium,
  GroupBuilder,
  HelpCommand,
  Loader,
  ParamsBuilder,
} from "../lib/main.js";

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

function makeBot() {
  const bot = new Gralonium({ intents: [], prefix: "!", bindProcessHandlers: false });
  bot.user = {
    id: "bot_1",
    username: "TestBot",
    displayAvatarURL: () => "https://example.com/bot.png",
  };
  bot.loader = new Loader({ client: bot });

  const ping = {
    data: new CommandBuilder({ name: "ping", aliases: ["p"], description: "Check latency" }),
    params: null,
    code: async () => {},
  };
  const info = {
    data: new CommandBuilder({ name: "info", description: "Show user info" }),
    params: new ParamsBuilder().addUser({ name: "target", description: "Target user" }),
    code: async () => {},
  };
  const groupData = new GroupBuilder({ name: "user", description: "User tools", aliases: ["u"] });
  groupData.addCommand(info);
  const group = { data: groupData };

  bot.loader.commands.normal = new Collection([["ping", ping]]);
  bot.loader.commands.group = new Collection([["user", group]]);
  return bot;
}

function makeCtx(bot, { query = null, guildLocale, locale } = {}) {
  const sent = [];
  const ctx = {
    bot,
    prefix: "!",
    author: { username: "Bob", displayAvatarURL: () => "https://example.com/bob.png" },
    guildLocale,
    locale,
    get: (key) => (key === "query" ? query : null),
    send: vi.fn(async (payload, options) => {
      const entry = payload && typeof payload.toPayload === "function" ? payload.toPayload(options) : payload;
      sent.push(entry);
      return entry;
    }),
  };
  return { ctx, sent };
}

describe("HelpCommand labels and locales", () => {
  it("keeps backwards-compatible defaults and flat labels", () => {
    const help = new HelpCommand();
    expect(help.data.toJSON().name).toBe("help");
    expect(help.data.aliases).toEqual(["h"]);
    expect(help.data.toJSON().description).toBe("Shows this command");
    const queryParam = help.params.toJSON()[0];
    expect(queryParam).toMatchObject({
      name: "query",
      type: ApplicationCommandOptionType.String,
      required: false,
    });
    expect("ellipsis" in queryParam).toBe(false);

    expect(help.labels).toEqual(DEFAULT_LABELS);
    expect(help.defaultLocale).toBe("en");
    expect(help.labels.welcomeTitle).toBe("Help");

    const flat = new HelpCommand({ labels: { welcomeTitle: "Ayuda", welcomeDescription: "Bienvenido" } });
    expect(flat.labels.welcomeTitle).toBe("Ayuda");
    expect(flat.labels.welcomeDescription).toBe("Bienvenido");
    // Unspecified keys fall back to the built-in defaults.
    expect(flat.labels.usage).toBe(DEFAULT_LABELS.usage);
    expect(flat.labels.notFound).toBe(DEFAULT_LABELS.notFound);
  });

  it("resolves labels per locale: guildLocale, then locale, then defaultLocale, then English", () => {
    const help = new HelpCommand({
      defaultLocale: "en",
      labels: {
        en: { welcomeDescription: "EN description", usage: "Usage EN" },
        es: { welcomeDescription: "Descripcion ES", usage: "Uso ES" },
        "es-ES": { usage: "Uso ES-ES" },
      },
    });

    expect(help.resolveLocale({ guildLocale: "es-ES", locale: "en" })).toBe("es-ES");
    expect(help.resolveLocale({ locale: "es" })).toBe("es");
    expect(help.resolveLocale(null)).toBe("en");
    expect(help.resolveLocale({})).toBe("en");

    const guildLocale = help.labelsFor({ guildLocale: "es-ES", locale: "en" });
    expect(guildLocale.usage).toBe("Uso ES-ES");
    // es-ES entry has no welcomeDescription, so it falls back to the default label.
    expect(guildLocale.welcomeDescription).toBe(DEFAULT_LABELS.welcomeDescription);

    const locale = help.labelsFor({ locale: "es-MX" });
    expect(locale.usage).toBe("Uso ES");
    expect(locale.welcomeDescription).toBe("Descripcion ES");

    const fallback = help.labelsFor({ locale: "fr" });
    expect(fallback.welcomeDescription).toBe("EN description");
    expect(fallback.notFound).toBe(DEFAULT_LABELS.notFound);

    // Constructor labels resolve with the defaultLocale.
    expect(help.labels.welcomeDescription).toBe("EN description");

    // defaultLocale other than "en" is used when the context carries no locale.
    const esDefault = new HelpCommand({
      defaultLocale: "es",
      labels: {
        en: { welcomeTitle: "Help EN" },
        es: { welcomeTitle: "Ayuda ES" },
      },
    });
    expect(esDefault.resolveLocale({})).toBe("es");
    expect(esDefault.labelsFor({}).welcomeTitle).toBe("Ayuda ES");
    expect(esDefault.labelsFor({ locale: "en" }).welcomeTitle).toBe("Help EN");
    expect(esDefault.labelsFor({ locale: "de" }).welcomeTitle).toBe("Ayuda ES");
  });

  it("accepts a label resolver function with fallback to defaultLocale", () => {
    const resolver = vi.fn((locale) => (locale === "es" ? { welcomeTitle: "Ayuda" } : undefined));
    const help = new HelpCommand({ defaultLocale: "en", labels: resolver });

    expect(help.labelsFor({ guildLocale: "es" }).welcomeTitle).toBe("Ayuda");
    expect(help.labelsFor({ locale: "fr" }).welcomeTitle).toBe(DEFAULT_LABELS.welcomeTitle);
    expect(resolver).toHaveBeenCalledWith("es");
    expect(resolver).toHaveBeenCalledWith("en");
  });
});

describe("HelpCommand embed mode", () => {
  it("sends the welcome embed, command, group and not-found responses", async () => {
    const bot = makeBot();
    const help = new HelpCommand();

    const empty = makeCtx(bot);
    await help.code(empty.ctx);
    const emptyEmbed = empty.sent[0].embeds[0].data;
    expect(emptyEmbed.description).toBe("Welcome to my help");
    expect(emptyEmbed.footer.text).toBe("TestBot's Help");
    expect(emptyEmbed.color).toBeDefined();

    const cmd = makeCtx(bot, { query: "p" });
    await help.code(cmd.ctx);
    const cmdEmbed = cmd.sent[0].embeds[0].data;
    expect(cmdEmbed.title).toBe("ping");
    expect(cmdEmbed.description).toBe("Check latency");
    expect(cmdEmbed.fields).toEqual([
      { name: "Usage", value: "![ping|p]" },
      { name: "Arguments", value: "Without arguments." },
    ]);

    const groupedSub = makeCtx(bot, { query: "user info" });
    await help.code(groupedSub.ctx);
    const groupedSubEmbed = groupedSub.sent[0].embeds[0].data;
    expect(groupedSubEmbed.title).toBe("info");
    expect(groupedSubEmbed.fields).toEqual([
      { name: "Usage", value: "![user|u] info target?" },
      { name: "Arguments", value: "**target**? :: Target user" },
    ]);

    const groupCtx = makeCtx(bot, { query: "u" });
    await help.code(groupCtx.ctx);
    const groupEmbed = groupCtx.sent[0].embeds[0].data;
    expect(groupEmbed.title).toBe("[user|u] ");
    expect(groupEmbed.description).toBe("User tools");
    expect(groupEmbed.fields).toEqual([
      { name: "Subcommands", value: "`user info` :: Show user info" },
    ]);

    const missing = makeCtx(bot, { query: "nope" });
    await help.code(missing.ctx);
    expect(missing.sent[0]).toBe("I was unable to find something related to that!");
  });

  it("uses the context locale for embed-mode labels", async () => {
    const bot = makeBot();
    const help = new HelpCommand({
      defaultLocale: "en",
      labels: {
        es: {
          welcomeDescription: "Bienvenido",
          notFound: "No se encontro nada",
          usage: "Uso",
          arguments: "Argumentos",
          subcommands: "Subcomandos",
          footerSuffix: "'s Ayuda",
        },
      },
    });

    const missing = makeCtx(bot, { query: "nope", locale: "es-MX" });
    await help.code(missing.ctx);
    expect(missing.sent[0]).toBe("No se encontro nada");

    const cmd = makeCtx(bot, { query: "ping", guildLocale: "es", locale: "en" });
    await help.code(cmd.ctx);
    const embed = cmd.sent[0].embeds[0].data;
    expect(embed.fields[0].name).toBe("Uso");
    expect(embed.fields[1].name).toBe("Argumentos");
    expect(embed.footer.text).toBe("TestBot's Ayuda");

    const empty = makeCtx(bot, { locale: "fr" });
    await help.code(empty.ctx);
    expect(empty.sent[0].embeds[0].data.description).toBe("Welcome to my help");
  });
});

describe("HelpCommand V2 mode", () => {
  const v2Labels = {
    en: {
      welcomeTitle: "Help",
      welcomeDescription: "Available commands",
      notFound: "Not found",
      usage: "Usage",
      arguments: "Arguments",
      noArguments: "No arguments.",
      subcommands: "Subcommands",
    },
    es: {
      welcomeTitle: "Ayuda",
      welcomeDescription: "Comandos disponibles",
      notFound: "No encontrado",
      usage: "Uso",
      arguments: "Argumentos",
      noArguments: "Sin argumentos.",
      subcommands: "Subcomandos",
    },
  };

  function makeV2Help(extra = {}) {
    return new HelpCommand({
      useV2: true,
      paginated: false,
      defaultLocale: "en",
      labels: v2Labels,
      ...extra,
    });
  }

  it("renders the command list localized by guildLocale", async () => {
    const bot = makeBot();
    const help = makeV2Help({ hiddenCommands: [] });

    const empty = makeCtx(bot, { guildLocale: "es" });
    await help.code(empty.ctx);
    const payload = empty.sent[0];
    expect(payload.flags & MessageFlags.IsComponentsV2).toBe(MessageFlags.IsComponentsV2);
    const serialized = JSON.stringify(payload.components);
    expect(serialized).toContain("Ayuda");
    expect(serialized).toContain("Comandos disponibles");
    expect(serialized).toContain("!ping");
    expect(serialized).toContain("!user");
  });

  it("renders localized V2 cards for commands, groups and not found", async () => {
    const bot = makeBot();
    const help = makeV2Help();

    const cmd = makeCtx(bot, { query: "ping", guildLocale: "es" });
    await help.code(cmd.ctx);
    const cmdPayload = cmd.sent[0];
    expect(cmdPayload.flags & MessageFlags.IsComponentsV2).toBe(MessageFlags.IsComponentsV2);
    const cmdSerialized = JSON.stringify(cmdPayload.components);
    expect(cmdSerialized).toContain("Uso");
    expect(cmdSerialized).toContain("Argumentos");
    expect(cmdSerialized).toContain("Sin argumentos.");
    expect(cmdSerialized).toContain("![ping|p]");

    const group = makeCtx(bot, { query: "user", locale: "es" });
    await help.code(group.ctx);
    const groupSerialized = JSON.stringify(group.sent[0].components);
    expect(groupSerialized).toContain("Subcomandos");
    expect(groupSerialized).toContain("user info");
    expect(groupSerialized).toContain("Show user info");

    const missing = makeCtx(bot, { query: "nope", guildLocale: "es" });
    await help.code(missing.ctx);
    const missingPayload = missing.sent[0];
    expect(missingPayload.flags & MessageFlags.IsComponentsV2).toBe(MessageFlags.IsComponentsV2);
    expect(missingPayload.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(JSON.stringify(missingPayload.components)).toContain("No encontrado");

    // Without a locale, falls back to English labels.
    const fallback = makeCtx(bot, { query: "nope" });
    await help.code(fallback.ctx);
    expect(JSON.stringify(fallback.sent[0].components)).toContain("Not found");
  });

  it("honors hiddenCommands and filterCommand in the V2 command list", async () => {
    const bot = makeBot();
    const help = makeV2Help({ hiddenCommands: ["ping", "user"] });

    const empty = makeCtx(bot);
    await help.code(empty.ctx);
    const serialized = JSON.stringify(empty.sent[0].components);
    expect(serialized).not.toContain("!ping");
    expect(serialized).not.toContain("!user");
    expect(serialized).toContain("Available commands");

    const filtered = makeV2Help({
      hiddenCommands: [],
      filterCommand: (entry) => entry.data.name === "ping",
    });
    const filteredCtx = makeCtx(bot);
    await filtered.code(filteredCtx.ctx);
    const filteredSerialized = JSON.stringify(filteredCtx.sent[0].components);
    expect(filteredSerialized).toContain("!ping");
    expect(filteredSerialized).not.toContain("!user");
  });

  it("resolves queries by name and alias for grouped subcommands", () => {
    const bot = makeBot();
    const help = makeV2Help();
    const ctx = { bot };

    expect(help.getCommand(ctx, "ping").data.name).toBe("ping");
    expect(help.getCommand(ctx, "P").data.name).toBe("ping");
    expect(help.getCommand(ctx, "user info").data.name).toBe("info");
    expect(help.getCommand(ctx, "u info").data.name).toBe("info");
    expect(help.getCommand(ctx, "info")).toBeNull();
    expect(help.getCommand(ctx, "missing")).toBeNull();
    expect(help.getGroup(ctx, "u").data.name).toBe("user");
    expect(help.getGroup(ctx, "user").subcommands).toHaveLength(1);
    expect(help.getGroup(ctx, "missing")).toBeNull();
  });
});
