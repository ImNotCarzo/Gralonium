import { describe, it, expect, vi } from "vitest";
import { ApplicationCommandOptionType, ChannelType, Collection } from "discord.js";
import { Errors, Gralonium, GraloniumUtils } from "../lib/main.js";

const { Utils } = GraloniumUtils;

function makeGuild({ members = [], channels = [], roles = [] } = {}) {
  const memberMap = new Map(members.map((member) => [member.id, member]));
  const channelMap = new Map(channels.map((channel) => [channel.id, channel]));
  const roleMap = new Map(roles.map((role) => [role.id, role]));

  const makeCache = (map) => ({
    get: (id) => map.get(id),
    find: (fn) => Array.from(map.values()).find(fn),
    values: () => map.values(),
  });

  return {
    id: "g1",
    members: {
      cache: makeCache(memberMap),
      fetch: vi.fn(async (id) => memberMap.get(id) ?? null),
    },
    channels: {
      cache: makeCache(channelMap),
      fetch: vi.fn(async (id) => channelMap.get(id) ?? null),
    },
    roles: {
      cache: makeCache(roleMap),
      fetch: vi.fn(async (id) => roleMap.get(id) ?? null),
    },
  };
}

function makeUserBot(users = [], fetchable = []) {
  const cacheMap = new Map(users.map((user) => [user.id, user]));
  const fetchMap = new Map([...users, ...fetchable].map((user) => [user.id, user]));
  const bot = new Gralonium({ intents: [], prefix: "!", bindProcessHandlers: false });
  bot.users = {
    cache: {
      get: (id) => cacheMap.get(id),
      find: (fn) => Array.from(cacheMap.values()).find(fn),
    },
    fetch: vi.fn(async (id) => {
      const user = fetchMap.get(id);
      if (!user) throw new Error("Unknown User");
      return user;
    }),
  };
  return bot;
}

const SNOWFLAKE_A = "123456789012345678";
const SNOWFLAKE_B = "987654321098765432";

describe("Utils ID parsing and lookups", () => {
  it("never fetches for non-ID queries such as pepe123 or empty strings", async () => {
    const guild = makeGuild();
    const bot = makeUserBot();

    expect(await Utils.getMember("pepe123", { guild, force: true })).toBeNull();
    expect(guild.members.fetch).not.toHaveBeenCalled();
    expect(await Utils.getMember("   ", { guild, force: true })).toBeNull();
    expect(await Utils.getMember("", { guild, force: true })).toBeNull();
    expect(await Utils.getChannel("pepe123", { guild, force: true })).toBeNull();
    expect(guild.channels.fetch).not.toHaveBeenCalled();
    expect(await Utils.getRole("pepe123", { guild, force: true })).toBeNull();
    expect(guild.roles.fetch).not.toHaveBeenCalled();
    expect(await Utils.getUser("pepe123", bot)).toBeNull();
    expect(bot.users.fetch).not.toHaveBeenCalled();
    expect(await Utils.getUser("", bot)).toBeNull();
  });

  it("does not treat API errors or matching display names as resolved IDs", async () => {
    const guild = makeGuild({
      members: [{ id: SNOWFLAKE_B, displayName: SNOWFLAKE_A, user: {} }],
      channels: [{ id: SNOWFLAKE_B, name: SNOWFLAKE_A }],
      roles: [{ id: SNOWFLAKE_B, name: SNOWFLAKE_A }],
    });
    for (const manager of [guild.members, guild.channels, guild.roles]) manager.fetch.mockRejectedValue(new Error("Not found"));
    for (const [lookup, type, error] of [
      [Utils.getMember, ApplicationCommandOptionType.User, Errors.InvalidParamMember],
      [Utils.getRole, ApplicationCommandOptionType.Role, Errors.InvalidParamRole],
      [Utils.getChannel, ApplicationCommandOptionType.Channel, Errors.InvalidParamChannel],
    ]) {
      expect(await lookup(SNOWFLAKE_A, { guild, force: true })).toBeNull();
      await expect(Utils.transform(SNOWFLAKE_A, { name: "target", type }, { guild })).rejects.toBeInstanceOf(error);
    }
  });

  it("only requests the explicitly mentioned kind and skips malformed IDs", async () => {
    const guild = makeGuild();
    const param = { name: "target", type: ApplicationCommandOptionType.Mentionable };
    await expect(Utils.transform(`<@&${SNOWFLAKE_A}>`, param, { guild })).rejects.toBeInstanceOf(Errors.InvalidParam);
    expect(guild.roles.fetch).toHaveBeenCalledTimes(1);
    expect(guild.members.fetch).not.toHaveBeenCalled();
    await expect(Utils.transform(`<@!${SNOWFLAKE_A}>`, param, { guild })).rejects.toBeInstanceOf(Errors.InvalidParam);
    expect(guild.roles.fetch).toHaveBeenCalledTimes(1);
    expect(guild.members.fetch).toHaveBeenCalledTimes(1);
    expect(await Utils.getMember("<@123>", { guild, force: true })).toBeNull();
    expect(guild.members.fetch).toHaveBeenCalledTimes(1);
  });

  it("resolves mentions and raw snowflakes from cache", async () => {
    const member = { id: SNOWFLAKE_A, displayName: "Alice", user: { id: SNOWFLAKE_A, username: "alice" } };
    const channel = { id: SNOWFLAKE_B, name: "general", type: ChannelType.GuildText };
    const role = { id: "111222333444555666", name: "Mods" };
    const guild = makeGuild({ members: [member], channels: [channel], roles: [role] });

    expect(await Utils.getMember(`<@!${SNOWFLAKE_A}>`, { guild, force: true })).toBe(member);
    expect(await Utils.getMember(`<@${SNOWFLAKE_A}>`, { guild, force: true })).toBe(member);
    expect(await Utils.getMember(SNOWFLAKE_A, { guild, force: true })).toBe(member);
    expect(await Utils.getChannel(`<#${SNOWFLAKE_B}>`, { guild, force: true })).toBe(channel);
    expect(await Utils.getRole(`<@&${role.id}>`, { guild, force: true })).toBe(role);

    // Cache hits never trigger a fetch, even with force.
    expect(guild.members.fetch).not.toHaveBeenCalled();
    expect(guild.channels.fetch).not.toHaveBeenCalled();
    expect(guild.roles.fetch).not.toHaveBeenCalled();
  });

  it("fetches only with a valid id and force=true", async () => {
    const member = { id: SNOWFLAKE_A, displayName: "Alice", user: { id: SNOWFLAKE_A, username: "alice" } };
    const channel = { id: SNOWFLAKE_B, name: "general", type: ChannelType.GuildText };
    const role = { id: "111222333444555666", name: "Mods" };
    // Empty caches: only fetch/fetch can resolve the IDs.
    const guild = makeGuild();
    guild.members.fetch.mockImplementation(async (id) => (id === SNOWFLAKE_A ? member : null));
    guild.channels.fetch.mockImplementation(async (id) => (id === SNOWFLAKE_B ? channel : null));
    guild.roles.fetch.mockImplementation(async (id) => (id === role.id ? role : null));

    expect(await Utils.getMember(`<@!${SNOWFLAKE_A}>`, { guild, force: false })).toBeNull();
    expect(guild.members.fetch).not.toHaveBeenCalled();
    expect(await Utils.getMember(`<@!${SNOWFLAKE_A}>`, { guild, force: true })).toBe(member);
    expect(guild.members.fetch).toHaveBeenCalledWith(SNOWFLAKE_A);

    expect(await Utils.getChannel(`<#${SNOWFLAKE_B}>`, { guild, force: true })).toBe(channel);
    expect(guild.channels.fetch).toHaveBeenCalledWith(SNOWFLAKE_B);

    expect(await Utils.getRole(`<@&${role.id}>`, { guild, force: true })).toBe(role);
    expect(guild.roles.fetch).toHaveBeenCalledWith(role.id);
  });

  it("prefers exact name matches over partial matches", async () => {
    const partialFirst = { id: "1", displayName: "alice2", user: { id: "1", username: "alice2" } };
    const exact = { id: "2", displayName: "alice", user: { id: "2", username: "alice" } };
    const guild = makeGuild({
      members: [partialFirst, exact],
      channels: [
        { id: "c1", name: "general-chat", type: ChannelType.GuildText },
        { id: "c2", name: "general", type: ChannelType.GuildText },
      ],
      roles: [
        { id: "r1", name: "Moderators" },
        { id: "r2", name: "Mods" },
      ],
    });

    expect(await Utils.getMember("alice", { guild, force: false })).toBe(exact);
    expect(await Utils.getMember("ALI", { guild, force: false })).toBe(partialFirst);
    expect(await Utils.getChannel("general", { guild, force: false })).toMatchObject({ id: "c2" });
    expect(await Utils.getChannel("gen", { guild, force: false })).toMatchObject({ id: "c1" });
    expect(await Utils.getRole("mods", { guild, force: false })).toMatchObject({ id: "r2" });
    expect(await Utils.getRole("mod", { guild, force: false })).toMatchObject({ id: "r1" });

    // Matching by globalName / username works too.
    const named = { id: "3", displayName: "Display", user: { id: "3", username: "username", globalName: "Global" } };
    const namedGuild = makeGuild({ members: [named] });
    expect(await Utils.getMember("Global", { guild: namedGuild, force: false })).toBe(named);
    expect(await Utils.getMember("Display", { guild: namedGuild, force: false })).toBe(named);
  });

  it("getUser resolves cache hits, exact names and mention fetches", async () => {
    const cached = { id: SNOWFLAKE_A, username: "Alice", globalName: "Alice Global" };
    const fetched = { id: SNOWFLAKE_B, username: "Bob" };
    const bot = makeUserBot([cached], [fetched]);

    expect(await Utils.getUser(`<@${SNOWFLAKE_A}>`, bot)).toBe(cached);
    expect(await Utils.getUser(`<@!${SNOWFLAKE_A}>`, bot)).toBe(cached);
    expect(await Utils.getUser("alice", bot)).toBe(cached);
    expect(await Utils.getUser("alice global", bot)).toBe(cached);
    expect(bot.users.fetch).not.toHaveBeenCalled();

    // Valid mention not cached -> fetched.
    expect(await Utils.getUser(`<@${SNOWFLAKE_B}>`, bot)).toBe(fetched);
    expect(bot.users.fetch).toHaveBeenCalledWith(SNOWFLAKE_B);

    expect(await Utils.getUser("nobody-here", bot)).toBeNull();
    expect(await Utils.getUser(`<@${"9".repeat(18)}>`, bot)).toBeNull();
  });
});

describe("Utils.transform parameter validation", () => {
  function makeCtx() {
    const member = { id: SNOWFLAKE_A, displayName: "Alice", user: { id: SNOWFLAKE_A, username: "alice" } };
    const role = { id: "111222333444555666", name: "Mods" };
    const channel = { id: SNOWFLAKE_B, name: "general", type: ChannelType.GuildText };
    const guild = makeGuild({ members: [member], roles: [role], channels: [channel] });

    const attachments = new Collection([
      ["a1", { id: "a1", name: "first.png" }],
      ["a2", { id: "a2", name: "second.png" }],
    ]);

    const bot = new Gralonium({ intents: [], prefix: "!", bindProcessHandlers: false });
    const ctx = {
      bot,
      guild,
      message: { attachments },
      author: { id: "u1" },
      channel,
    };
    return { ctx, member, role, channel };
  }

  it("validates String length bounds (camelCase and snake_case)", async () => {
    const { ctx } = makeCtx();
    const param = { name: "q", type: ApplicationCommandOptionType.String, minLength: 3, maxLength: 5 };

    expect(await Utils.transform("abcd", param, ctx)).toEqual({ break: false, value: "abcd" });
    expect(await Utils.transform("", param, ctx)).toEqual({ break: false, value: null });
    const unbounded = { name: "q", type: ApplicationCommandOptionType.String };
    expect(await Utils.transform("", unbounded, ctx, false)).toEqual({ break: false, value: "" });

    await expect(Utils.transform("ab", param, ctx)).rejects.toMatchObject({ name: "InvalidParam" });
    await expect(Utils.transform("abcdef", param, ctx)).rejects.toMatchObject({ name: "InvalidParam" });

    const snake = { name: "q", type: ApplicationCommandOptionType.String, min_length: 2, max_length: 4 };
    expect(await Utils.transform("abc", snake, ctx)).toEqual({ break: false, value: "abc" });
    await expect(Utils.transform("a", snake, ctx)).rejects.toBeInstanceOf(Errors.InvalidParam);
    await expect(Utils.transform("abcde", snake, ctx)).rejects.toBeInstanceOf(Errors.InvalidParam);
  });

  it("validates Number and Integer bounds", async () => {
    const { ctx } = makeCtx();

    const numberParam = { name: "n", type: ApplicationCommandOptionType.Number, minValue: 1, maxValue: 10 };
    expect(await Utils.transform("7.5", numberParam, ctx)).toEqual({ break: false, value: 7.5 });
    await expect(Utils.transform("0", numberParam, ctx)).rejects.toBeInstanceOf(Errors.InvalidParam);
    await expect(Utils.transform("11", numberParam, ctx)).rejects.toBeInstanceOf(Errors.InvalidParam);
    await expect(Utils.transform("abc", numberParam, ctx)).rejects.toBeInstanceOf(Errors.InvalidParamNumber);
    await expect(Utils.transform("   ", numberParam, ctx)).rejects.toBeInstanceOf(Errors.InvalidParamNumber);

    const intParam = { name: "n", type: ApplicationCommandOptionType.Integer, min_value: 1, max_value: 10 };
    expect(await Utils.transform("10", intParam, ctx)).toEqual({ break: false, value: 10 });
    await expect(Utils.transform("3.5", intParam, ctx)).rejects.toBeInstanceOf(Errors.InvalidParamNumber);
    await expect(Utils.transform("11", intParam, ctx)).rejects.toMatchObject({ name: "InvalidParam" });
    await expect(Utils.transform("0", intParam, ctx)).rejects.toMatchObject({ name: "InvalidParam" });
  });

  it("validates Boolean values", async () => {
    const { ctx } = makeCtx();
    const param = { name: "flag", type: ApplicationCommandOptionType.Boolean };

    expect(await Utils.transform("true", param, ctx)).toEqual({ break: false, value: true });
    expect(await Utils.transform(" FALSE ", param, ctx)).toEqual({ break: false, value: false });
    await expect(Utils.transform("yes", param, ctx)).rejects.toBeInstanceOf(Errors.InvalidParamBoolean);
    await expect(Utils.transform("1", param, ctx)).rejects.toMatchObject({ name: "InvalidParamBoolean" });
  });

  it("validates choices by name or value", async () => {
    const { ctx } = makeCtx();
    const param = {
      name: "color",
      type: ApplicationCommandOptionType.String,
      choices: [
        { name: "Rojo", value: "red" },
        { name: "Azul", value: "blue" },
      ],
    };

    expect(await Utils.transform("rojo", param, ctx)).toEqual({ break: false, value: "red" });
    expect(await Utils.transform("blue", param, ctx)).toEqual({ break: false, value: "blue" });
    await expect(Utils.transform("green", param, ctx)).rejects.toBeInstanceOf(Errors.InvalidParamChoice);
    await expect(Utils.transform("green", param, ctx)).rejects.toMatchObject({ name: "InvalidParamChoice" });
  });

  it("resolves User, Role, Channel and Attachment parameters", async () => {
    const { ctx, member, role, channel } = makeCtx();

    const userParam = { name: "who", type: ApplicationCommandOptionType.User };
    expect(await Utils.transform(`<@!${SNOWFLAKE_A}>`, userParam, ctx)).toEqual({ break: false, value: member });
    await expect(Utils.transform("<@!999999999999999999>", userParam, ctx)).rejects.toBeInstanceOf(Errors.InvalidParamMember);

    const roleParam = { name: "role", type: ApplicationCommandOptionType.Role };
    expect(await Utils.transform(`<@&${role.id}>`, roleParam, ctx)).toEqual({ break: false, value: role });
    await expect(Utils.transform("999999999999999999", roleParam, ctx)).rejects.toBeInstanceOf(Errors.InvalidParamRole);

    const channelParam = { name: "ch", type: ApplicationCommandOptionType.Channel };
    expect(await Utils.transform(`<#${channel.id}>`, channelParam, ctx)).toEqual({ break: false, value: channel });
    await expect(Utils.transform("999999999999999999", channelParam, ctx)).rejects.toBeInstanceOf(Errors.InvalidParamChannel);

    const restricted = { ...channelParam, channel_types: [ChannelType.GuildVoice] };
    await expect(Utils.transform(`<#${channel.id}>`, restricted, ctx)).rejects.toBeInstanceOf(Errors.InvalidChannelType);

    const allowed = { ...channelParam, channel_types: [ChannelType.GuildText] };
    expect(await Utils.transform(`<#${channel.id}>`, allowed, ctx)).toEqual({ break: false, value: channel });

    const attachmentParam = { name: "file", type: ApplicationCommandOptionType.Attachment, required: true };
    const first = await Utils.transform("", attachmentParam, ctx, false, 0);
    expect(first.value.id).toBe("a1");
    const second = await Utils.transform("", attachmentParam, ctx, false, 1);
    expect(second.value.id).toBe("a2");

    const emptyCtx = { ...ctx, message: { attachments: new Collection() } };
    await expect(Utils.transform("", attachmentParam, emptyCtx, false, 0)).rejects.toBeInstanceOf(Errors.InvalidParamAttachment);

    const optional = { name: "file", type: ApplicationCommandOptionType.Attachment, required: false };
    expect(await Utils.transform("", optional, emptyCtx, false, 0)).toEqual({ break: false, value: null });
  });
});
