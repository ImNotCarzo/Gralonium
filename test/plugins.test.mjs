import { describe, it, expect, vi } from "vitest";
import { ChannelType } from "discord.js";
import { Bucket, Errors, Gralonium, Plugins } from "../lib/main.js";

function makeBot(extra = {}) {
  return new Gralonium({
    intents: [],
    prefix: "!",
    bindProcessHandlers: false,
    ...extra,
  });
}

describe("Plugins", () => {
  it("isGuild rejects DMs with GuildOnly and accepts guild channels", () => {
    const bot = makeBot();
    const dmCtx = { bot, channel: { type: ChannelType.DM }, author: { id: "u1" } };

    let thrown;
    try {
      Plugins.isGuild(dmCtx);
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(Errors.GuildOnly);
    expect(thrown.name).toBe("GuildOnly");
    expect(thrown.user).toBe(dmCtx.author);

    expect(Plugins.isGuild({ bot, channel: { type: ChannelType.GuildText }, author: { id: "u1" } })).toBe(true);
    expect(Plugins.isGuild({ bot, channel: null, author: { id: "u1" } })).toBe(true);
  });

  it("isOwner checks the configured owners list", () => {
    const bot = makeBot({ owners: ["owner-1", "owner-2"] });
    expect(Plugins.isOwner({ bot, author: { id: "owner-1" } })).toBe(true);
    expect(Plugins.isOwner({ bot, author: { id: "owner-2" } })).toBe(true);

    let thrown;
    try {
      Plugins.isOwner({ bot, author: { id: "intruder" } });
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(Errors.NotOwner);
    expect(thrown.name).toBe("NotOwner");

    // No owners configured: everyone is rejected.
    const noOwnersBot = makeBot();
    expect(() => Plugins.isOwner({ bot: noOwnersBot, author: { id: "u1" } })).toThrow(Errors.NotOwner);
  });

  it("hasPerms / hasAnyPerms check member permissions", () => {
    const check = (granted) => ({
      member: { permissions: { has: (permission) => granted.includes(permission) } },
    });

    expect(Plugins.hasPerms("ManageGuild", "BanMembers")(check(["ManageGuild", "BanMembers"]))).toBe(true);
    expect(Plugins.hasAnyPerms("ManageGuild", "BanMembers")(check(["BanMembers"]))).toBe(true);

    let thrown;
    try {
      Plugins.hasPerms("ManageGuild", "BanMembers")(check(["BanMembers"]));
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(Errors.MissingPermission);
    expect(thrown.name).toBe("MissingPermission");
    expect(thrown.permissions).toEqual(["ManageGuild", "BanMembers"]);

    expect(() => Plugins.hasAnyPerms("ManageGuild", "BanMembers")(check([]))).toThrow(Errors.MissingPermission);
    // Missing member or permissions -> rejected.
    expect(() => Plugins.hasPerms("ManageGuild")({ member: null })).toThrow(Errors.MissingPermission);
    expect(() => Plugins.hasPerms("ManageGuild")({ member: {} })).toThrow(Errors.MissingPermission);
  });

  it("hasBotPerms / hasAnyBotPerms check the bot member permissions", () => {
    const check = (granted) => ({
      guild: { members: { me: { permissions: { has: (permission) => granted.includes(permission) } } } },
    });

    expect(Plugins.hasBotPerms("SendMessages", "EmbedLinks")(check(["SendMessages", "EmbedLinks"]))).toBe(true);
    expect(Plugins.hasAnyBotPerms("SendMessages", "EmbedLinks")(check(["EmbedLinks"]))).toBe(true);

    let thrown;
    try {
      Plugins.hasBotPerms("SendMessages", "EmbedLinks")(check(["SendMessages"]));
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(Errors.MissingBotPermission);
    expect(thrown.name).toBe("MissingBotPermission");
    expect(thrown.permissions).toEqual(["SendMessages", "EmbedLinks"]);

    expect(() => Plugins.hasAnyBotPerms("SendMessages")(check([]))).toThrow(Errors.MissingBotPermission);
    expect(() => Plugins.hasBotPerms("SendMessages")({ guild: null })).toThrow(Errors.MissingBotPermission);
  });

  it("isInChannelType accepts allowed channel types and rejects others", () => {
    const guard = Plugins.isInChannelType(ChannelType.GuildText, ChannelType.GuildNews);
    const ctx = { channel: { type: ChannelType.GuildText } };
    expect(guard(ctx)).toBe(true);
    expect(guard({ channel: { type: ChannelType.GuildNews } })).toBe(true);

    let thrown;
    try {
      guard({ channel: { type: ChannelType.DM, id: "dm1" } });
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(Errors.NotInChannelType);
    expect(thrown.name).toBe("NotInChannelType");
    expect(thrown.types).toEqual([ChannelType.GuildText, ChannelType.GuildNews]);
    expect(thrown.channel).toEqual({ type: ChannelType.DM, id: "dm1" });
  });

  it("isNSFW requires an nsfw channel", () => {
    expect(Plugins.isNSFW({ channel: { nsfw: true } })).toBe(true);

    let thrown;
    try {
      Plugins.isNSFW({ channel: { nsfw: false } });
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(Errors.NotNSFW);
    expect(thrown.name).toBe("NotNSFW");

    expect(() => Plugins.isNSFW({ channel: null })).toThrow(Errors.NotNSFW);
    expect(() => Plugins.isNSFW({ channel: {} })).toThrow(Errors.NotNSFW);
  });

  it("cooldown enforces per-bucket cooldowns through Gralonium#cooldowns", async () => {
    const bot = makeBot();
    const ctx = {
      bot,
      guild: { id: "g1" },
      channel: { id: "c1" },
      author: { id: "u1" },
      command: { data: { name: "daily" } },
      parent: { data: { name: "rewards" } },
    };

    const guard = Plugins.cooldown(5, Bucket.Member);
    await expect(guard(ctx)).resolves.toBe(true);
    expect(bot.cooldowns.track.has("rewards:daily#MEMBER#g1_u1")).toBe(true);
    await expect(guard(ctx)).rejects.toMatchObject({ name: "CommandInCooldown" });

    // Guild bucket is shared by every member of the guild.
    const guildGuard = Plugins.cooldown(5, Bucket.Guild);
    await expect(guildGuard(ctx)).resolves.toBe(true);
    await expect(guildGuard({ ...ctx, author: { id: "u2" } })).rejects.toMatchObject({ name: "CommandInCooldown" });
    expect(bot.cooldowns.track.has("rewards:daily#GUILD#g1")).toBe(true);
  });

  it("check returns the predicate unchanged", async () => {
    const predicate = vi.fn(async () => true);
    const wrapped = Plugins.check(predicate);
    expect(wrapped).toBe(predicate);
    expect(await wrapped({})).toBe(true);
  });
});
