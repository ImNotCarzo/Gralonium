import { describe, it, expect, vi, afterEach } from "vitest";
import { Bucket, Collection, CommandBuilder, Errors, Gralonium, GraloniumUtils, GroupBuilder,
  Plugins, validateDefaultMemberPermissions, validatePermissionList } from "../lib/main.js";

const { Utils } = GraloniumUtils;
const clients = [];
function setup(prefix = "!") {
  const bot = new Gralonium({ intents: [], prefix, guildOnly: false, bindProcessHandlers: false });
  clients.push(bot);
  const ping = { data: new CommandBuilder({ name: "ping", aliases: ["P"] }), code: vi.fn() };
  bot.loader.commands.normal = new Collection([["ping", ping]]);
  bot.getContext = vi.fn(data => ({ bot, author: data.author ?? data.user, guild: data.guild }));
  const message = content => ({ content, author: { id: "u" } });
  return { bot, ping, message };
}
afterEach(async () => { await Promise.all(clients.splice(0).map(bot => bot.destroy())); });

describe("Routing fast paths", () => {
  it("does not construct unused contexts and preserves quotes, spacing and edit state", async () => {
    const { bot, ping, message } = setup(["Bot!", "!"]);
    await Utils.handleMessage(bot, message("hello"));
    await Utils.handleMessage(bot, message("!unknown"));
    await Utils.handleInteraction(bot, { isButton: () => true, customId: "id" });
    expect(bot.getContext).not.toHaveBeenCalled();
    await Utils.handleMessage(bot, message('bOt!  p  "hi  there" x'), true);
    expect(bot.getContext).toHaveBeenCalledOnce();
    expect(ping.code.mock.calls[0][0]).toMatchObject({ args: ["hi  there", "x"], isEditedMessage: true, prefix: "Bot!" });
  });

  it("uses the fetched message for partial edits and ignores bot authors", async () => {
    const { bot, ping, message } = setup();
    await Utils.handleMessage(bot, { partial: true, fetch: async () => message("!ping") }, true);
    await Utils.handleMessage(bot, { partial: true, fetch: async () => ({ content: "!ping", author: { bot: true } }) });
    expect(ping.code).toHaveBeenCalledOnce();
    expect(ping.code.mock.calls[0][0].isEditedMessage).toBe(true);
  });

  it("evaluates restrictions before dynamic prefixes and interaction routing", async () => {
    const dynamic = vi.fn(async ctx => ctx.isEditedMessage ? ["?", "!"] : ".");
    const { bot, ping, message } = setup(dynamic);
    bot.ops.restrictions = { userIDs: new Set(["u"]) };
    await expect(Utils.handleMessage(bot, message("hello"))).rejects.toBeInstanceOf(Errors.RestrictedUser);
    await expect(Utils.handleInteraction(bot, { user: { id: "u" } })).rejects.toBeInstanceOf(Errors.RestrictedUser);
    expect(dynamic).not.toHaveBeenCalled();
    bot.ops.restrictions.userIDs.clear();
    await Utils.handleMessage(bot, message("?ping"), true);
    expect(ping.code).toHaveBeenCalledWith(dynamic.mock.calls[0][0]);
  });

  it("preserves group priority, fallback, aliases, and disabled routes", async () => {
    const { bot, ping, message } = setup();
    const sub = { data: new CommandBuilder({ name: "info", aliases: ["i"] }), code: vi.fn() };
    const fallback = { data: new CommandBuilder({ name: "default", fallback: true }), code: vi.fn() };
    const group = new GroupBuilder({ name: "tools", aliases: ["ping"] }).addCommand(sub).addCommand(fallback);
    bot.loader.commands.group = new Collection([["tools", { data: group }]]);
    await Utils.handleMessage(bot, message('!PING\tI   "hello world"'));
    expect(sub.code.mock.calls[0][0].args).toEqual(["hello world"]);
    await Utils.handleMessage(bot, message("!tools"));
    expect(fallback.code).toHaveBeenCalledOnce();
    group.allowPrefix(false);
    await Utils.handleMessage(bot, message("!ping hello"));
    expect(ping.code.mock.calls[0][0].args).toEqual(["hello"]);
  });

  it("preserves literal placeholders, escaped quotes, newlines and non-ASCII prefixes", async () => {
    expect(Utils.splitArgs('"a\nb" #ER_BREAK_LINE# "x\\"y"')).toEqual(["a\nb", "#ER_BREAK_LINE#", 'x"y']);
    expect(Utils.splitArgs("a\r\nb", true, true)).toEqual(["ab"]);
    const { bot, ping, message } = setup("¡Á!");
    await Utils.handleMessage(bot, message("¡á!ping"));
    expect(ping.code).toHaveBeenCalledOnce();
  });

  it("uses the slash key directly, supporting custom keys and changed builders", async () => {
    const { bot, ping } = setup();
    const slash = { isChatInputCommand: () => true, commandName: "ping", options: { getSubcommand: () => null } };
    const find = vi.spyOn(bot.loader.commands.normal, "find");
    await Utils.handleInteraction(bot, slash);
    expect(find).not.toHaveBeenCalled();
    ping.data.setName("pong");
    await Utils.handleInteraction(bot, slash);
    await Utils.handleInteraction(bot, { ...slash, commandName: "pong" });
    expect(ping.code).toHaveBeenCalledTimes(2);
  });

  it("runs hooks once after handling a group, menu parent or button fallback", async () => {
    const { bot, ping } = setup();
    const group = new GroupBuilder({ name: "tools" }).addCommand(ping);
    bot.loader.commands.group = new Collection([["tools", { data: group }]]);
    await Utils.handleInteraction(bot, { isChatInputCommand: () => true, commandName: "tools", options: { getSubcommand: () => "ping" } });
    expect(ping.code.mock.calls[0][0].parent.data).toBe(group);
    const calls = [];
    const { overflowMenu, button, anyInteraction } = bot.loader.interactions;
    overflowMenu.set("menu", { code: async () => calls.push("parent") });
    button.set("id", { code: async (client, i) => { expect(client).toBe(bot); calls.push(i.customId); } });
    anyInteraction.set("hook", { code: async () => calls.push("hook") });
    const action = { isOverflowMenu: () => true, customId: "id", overflowMenuCustomId: "menu" };
    await Utils.handleInteraction(bot, action);
    await Utils.handleInteraction(bot, { ...action, overflowMenuCustomId: "other" });
    expect(calls).toEqual(["parent", "hook", "id", "hook"]);
  });

  it("shares the same cooldown across the plugin and command pipeline", async () => {
    const { bot, ping, message } = setup();
    ping.data.setCooldown(60, Bucket.User);
    const burst = await Promise.allSettled(Array.from({ length: 10 }, () => Utils.handleMessage(bot, message("!ping"))));
    expect(ping.code).toHaveBeenCalledOnce();
    expect(burst.filter(x => x.reason instanceof Errors.CommandInCooldown)).toHaveLength(9);
    await expect(Plugins.cooldown(60, Bucket.User)(ping.code.mock.calls[0][0])).rejects.toBeInstanceOf(Errors.CommandInCooldown);
  });

  it("keeps exact-match priority without scanning caches twice", async () => {
    const cache = new Collection([["1", { name: "Moderators" }], ["2", { name: "Mods" }]]);
    const find = vi.spyOn(cache, "find");
    const guild = { roles: { cache } };
    expect(await Utils.getRole("mod", { guild })).toBe(cache.get("1"));
    expect(find).toHaveBeenCalledOnce();
    expect(await Utils.getRole("mods", { guild })).toBe(cache.get("2"));
  });
});

describe("Permission validation", () => {
  it("normalizes bitfields and rejects invalid input", () => {
    for (const value of [0, 0n, 42, 1n << 60n, "001"]) expect(validateDefaultMemberPermissions(value)).toBe(String(value));
    for (const value of [null, undefined]) expect(validateDefaultMemberPermissions(value)).toBe(value);
    for (const value of [true, "", " 2", "abc", "1.1", 0.1, Infinity, 2 ** 54]) {
      expect(() => validateDefaultMemberPermissions(value)).toThrow(TypeError);
    }
  });
  it("copies validated lists for commands and groups", () => {
    const userPermissions = ["SendMessages"];
    const builders = [new CommandBuilder({ userPermissions }), new GroupBuilder({ userPermissions })];
    userPermissions.push("BanMembers");
    for (const builder of builders) {
      expect(builder.userPermissions).toEqual(["SendMessages"]);
      expect(() => builder.setBotPermissions(3)).toThrow(TypeError);
    }
    for (const value of ["", [""], [1], [null], Array(2)]) expect(() => validatePermissionList(value)).toThrow(TypeError);
  });
});
