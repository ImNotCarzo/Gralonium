import { describe, it, expect, vi, afterEach } from "vitest";
import { Client, Events } from "discord.js";
import { Gralonium } from "../lib/main.js";

const loginSpy = vi.spyOn(Client.prototype, "login").mockResolvedValue("ok");

afterEach(() => {
  loginSpy.mockClear();
});

function makeBot(options = {}) {
  return new Gralonium({
    intents: [],
    prefix: "!",
    bindProcessHandlers: false,
    ...options,
  });
}

describe("Gralonium autoSync", () => {
  it("calls sync once on clientReady with syncGuildIDs and logs the payload count in debug mode", async () => {
    const bot = makeBot({ autoSync: true, syncGuildIDs: ["123456789012345678"], debug: true });
    const debugEvents = [];
    bot.on("debug", (message) => debugEvents.push(message));

    const syncSpy = vi.fn(async () => [{ name: "ping" }]);
    bot.sync = syncSpy;

    await bot.login("fake-token");
    expect(bot.listenerCount(Events.ClientReady)).toBe(1);
    expect(syncSpy).not.toHaveBeenCalled();

    bot.emit(Events.ClientReady, bot);
    await vi.waitFor(() => expect(syncSpy).toHaveBeenCalledTimes(1));
    expect(syncSpy).toHaveBeenCalledWith(["123456789012345678"]);
    expect(debugEvents.some((entry) => String(entry).includes("autoSync synced 1 command payload(s)"))).toBe(true);

    // once(): emitting clientReady again must not re-run sync.
    bot.emit(Events.ClientReady, bot);
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(syncSpy).toHaveBeenCalledTimes(1);
  });

  it("passes undefined to sync when syncGuildIDs is omitted", async () => {
    const bot = makeBot({ autoSync: true });
    const syncSpy = vi.fn(async () => []);
    bot.sync = syncSpy;

    await bot.login("fake-token");
    bot.emit(Events.ClientReady, bot);

    await vi.waitFor(() => expect(syncSpy).toHaveBeenCalledTimes(1));
    expect(syncSpy).toHaveBeenCalledWith(undefined);
  });

  it("does not register autoSync when the option is absent or false", async () => {
    const bot = makeBot();
    const syncSpy = vi.fn(async () => []);
    bot.sync = syncSpy;

    await bot.login("fake-token");
    expect(bot.listenerCount(Events.ClientReady)).toBe(0);
    bot.emit(Events.ClientReady, bot);
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(syncSpy).not.toHaveBeenCalled();

    const offBot = makeBot({ autoSync: false });
    offBot.sync = vi.fn(async () => []);
    await offBot.login("fake-token");
    expect(offBot.listenerCount(Events.ClientReady)).toBe(0);
  });

  it("routes autoSync failures to frameworkError with a normalized error", async () => {
    const bot = makeBot({ autoSync: true });
    const failure = new Error("sync exploded");
    bot.sync = vi.fn(async () => {
      throw failure;
    });

    const frameworkEvents = [];
    bot.on("frameworkError", (error, ctx) => frameworkEvents.push({ error, ctx }));

    await bot.login("fake-token");
    bot.emit(Events.ClientReady, bot);

    await vi.waitFor(() => expect(frameworkEvents).toHaveLength(1));
    expect(frameworkEvents[0].error).toBe(failure);
    expect(frameworkEvents[0].error.name).toBe("Error");
    expect(frameworkEvents[0].ctx).toBeNull();
  });

  it("handleFrameworkError normalizes non-Error values and mirrors to error listeners", () => {
    const bot = makeBot();
    const frameworkEvents = [];
    const errorEvents = [];
    bot.on("frameworkError", (error, ctx) => frameworkEvents.push({ error, ctx }));
    bot.on("error", (error) => errorEvents.push(error));

    bot.handleFrameworkError("plain string");
    expect(frameworkEvents).toHaveLength(1);
    expect(frameworkEvents[0].error).toBeInstanceOf(Error);
    expect(frameworkEvents[0].error.message).toBe("plain string");
    expect(frameworkEvents[0].ctx).toBeNull();
    expect(errorEvents).toHaveLength(1);
    expect(errorEvents[0]).toBe(frameworkEvents[0].error);

    const ctx = { marker: true };
    bot.handleFrameworkError(new TypeError("bad"), ctx);
    expect(frameworkEvents[1].error.name).toBe("TypeError");
    expect(frameworkEvents[1].ctx).toBe(ctx);

    // Without any "error" listener nothing is thrown.
    const quietBot = makeBot();
    expect(() => quietBot.handleFrameworkError(new Error("quiet"))).not.toThrow();
  });
});
