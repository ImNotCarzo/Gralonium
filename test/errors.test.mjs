import { describe, it, expect, vi } from "vitest";
import { Errors, Gralonium } from "../lib/main.js";

const fakeCtx = { author: { id: "u1", username: "Alice" } };

describe("Errors", () => {
  it("exports 24 error classes that are instanceof Error and carry their own name", () => {
    const names = Object.keys(Errors);
    expect(names).toHaveLength(24);

    for (const name of names) {
      const ErrorClass = Errors[name];
      expect(typeof ErrorClass).toBe("function");

      const instance = new ErrorClass(fakeCtx);
      expect(instance).toBeInstanceOf(Error);
      expect(instance).toBeInstanceOf(ErrorClass);
      expect(instance.name).toBe(name);
      expect(typeof instance.message).toBe("string");
      expect(instance.message.length).toBeGreaterThan(0);
      expect(String(instance)).toContain(`${name}:`);
      expect(instance.ctx).toBe(fakeCtx);
    }
  });

  it("preserves extra constructor data and custom messages", () => {
    const provided = new Errors.CommandNotFound(fakeCtx, "pign", "custom message");
    expect(provided.name).toBe("CommandNotFound");
    expect(provided.provided).toBe("pign");
    expect(provided.message).toBe("custom message");

    const cooldown = new Errors.CommandInCooldown(fakeCtx, 1500);
    expect(cooldown.name).toBe("CommandInCooldown");
    expect(cooldown.timeLeft).toBe(1500);

    const onlyIds = new Errors.OnlyForIDs(fakeCtx, ["1", "2"]);
    expect(onlyIds.name).toBe("OnlyForIDs");
    expect(onlyIds.snowflakes).toEqual(["1", "2"]);

    const invalid = new Errors.InvalidParam(fakeCtx, "bad param", { param: { name: "n" } });
    expect(invalid.name).toBe("InvalidParam");
    expect(invalid.metadata).toEqual({ param: { name: "n" } });

    const channelType = new Errors.InvalidChannelType(fakeCtx, { name: "ch" }, 0, [0, 2]);
    expect(channelType.name).toBe("InvalidChannelType");
    expect(channelType.provided).toBe(0);
    expect(channelType.expected).toEqual([0, 2]);

    const choices = new Errors.InvalidParamChoice(fakeCtx, { name: "c" }, [{ name: "A", value: "a" }]);
    expect(choices.name).toBe("InvalidParamChoice");
    expect(choices.choices).toEqual([{ name: "A", value: "a" }]);

    const missingChannel = new Errors.MissingChannelPermission(fakeCtx, ["SendMessages"], { id: "c1" });
    expect(missingChannel.name).toBe("MissingChannelPermission");
    expect(missingChannel.permissions).toEqual(["SendMessages"]);
    expect(missingChannel.channel).toEqual({ id: "c1" });

    const restrictedUser = new Errors.RestrictedUser(fakeCtx, { id: "u9" });
    expect(restrictedUser.name).toBe("RestrictedUser");
    expect(restrictedUser.user).toEqual({ id: "u9" });

    const restrictedGuild = new Errors.RestrictedGuild(fakeCtx, { id: "g9" });
    expect(restrictedGuild.name).toBe("RestrictedGuild");
    expect(restrictedGuild.guild).toEqual({ id: "g9" });

    const guildOnly = new Errors.GuildOnly(fakeCtx);
    expect(guildOnly.user).toBe(fakeCtx.author);
    const notOwner = new Errors.NotOwner(fakeCtx);
    expect(notOwner.user).toBe(fakeCtx.author);
  });

  it("handleFrameworkError emits frameworkError with the normalized error name", () => {
    const bot = new Gralonium({ intents: [], prefix: "!", bindProcessHandlers: false });
    const frameworkEvents = [];
    bot.on("frameworkError", (error, ctx) => frameworkEvents.push({ error, ctx }));

    const notOwner = new Errors.NotOwner(fakeCtx);
    bot.handleFrameworkError(notOwner, fakeCtx);

    expect(frameworkEvents).toHaveLength(1);
    expect(frameworkEvents[0].error).toBe(notOwner);
    expect(frameworkEvents[0].error.name).toBe("NotOwner");
    expect(frameworkEvents[0].ctx).toBe(fakeCtx);
    expect(String(frameworkEvents[0].error)).toContain("NotOwner:");

    const cooldown = new Errors.CommandInCooldown(fakeCtx, 42);
    bot.handleFrameworkError(cooldown);
    expect(frameworkEvents[1].error.name).toBe("CommandInCooldown");
    expect(frameworkEvents[1].error.timeLeft).toBe(42);
  });
});
