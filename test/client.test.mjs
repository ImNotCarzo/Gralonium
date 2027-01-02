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
  it("dispatches a process error once even when the handler reconnects", async () => {
    const before = new Set(process.listeners("unhandledRejection"));
    const bot = makeBot({ bindProcessHandlers: true });
    try {
      await bot.login("fake");
      const dispatch = process.listeners("unhandledRejection").find(fn => !before.has(fn));
      const handler = vi.fn().mockImplementationOnce(() => bot.login("retry"));
      bot.on("frameworkError", handler);
      dispatch(new Error("reconnect"));
      await handler.mock.results[0].value;
      expect(handler).toHaveBeenCalledOnce();
      expect(loginSpy).toHaveBeenCalledTimes(2);
    } finally {
      await bot.destroy();
    }
  });

  it("blocks overlapping logins until discord.js finishes cleanup and allows retry", async () => {
    const bot = makeBot({ autoSync: true });
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    loginSpy.mockImplementationOnce(async function () {
      await gate;
      await this.destroy();
      throw new Error("gateway failed");
    });
    const first = bot.login("first");
    await expect(bot.login("overlap")).rejects.toThrow(/already in progress/);
    expect(loginSpy).toHaveBeenCalledOnce();
    expect(bot.listenerCount(Events.ClientReady)).toBe(1);
    release();
    await expect(first).rejects.toThrow("gateway failed");
    expect(bot.listenerCount(Events.ClientReady)).toBe(0);
    await expect(bot.login("retry")).resolves.toBe("ok");
    expect(bot.listenerCount(Events.ClientReady)).toBe(1);
    await bot.destroy();
  });

  it("does not accumulate session listeners on repeated logins, errors or destroy", async () => {
    const before = ["uncaughtException", "unhandledRejection"].map(event => [event, process.listenerCount(event)]);
    const bot = makeBot({ bindProcessHandlers: true, debug: true, autoSync: true });
    const other = makeBot({ bindProcessHandlers: true });
    const rateListeners = bot.rest.listenerCount("rateLimited");
    try {
      await bot.login("fake");
      await bot.login("fake");
      await other.login("fake");
      for (const [event, count] of before) expect(process.listenerCount(event)).toBe(count + 1);
      expect(bot.listenerCount(Events.ClientReady)).toBe(1);
      expect(bot.listenerCount("messageCreate")).toBe(1);
      expect(bot.rest.listenerCount("rateLimited")).toBe(rateListeners + 1);
      loginSpy.mockRejectedValueOnce(new Error("login failed"));
      await expect(bot.login("fake")).rejects.toThrow("login failed");
      expect(bot.listenerCount(Events.ClientReady)).toBe(0);
      expect(bot.rest.listenerCount("rateLimited")).toBe(rateListeners);
      for (const [event, count] of before) expect(process.listenerCount(event)).toBe(count + 1);
      await other.destroy();
      for (const [event, count] of before) expect(process.listenerCount(event)).toBe(count);
    } finally {
      await bot.destroy();
      await other.destroy();
    }
  });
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

  it("requires the literal boolean true to start automatic sync", async () => {
    const bot = makeBot({ autoSync: "false" });
    await bot.login("fake");
    expect(bot.listenerCount(Events.ClientReady)).toBe(0);
    await bot.destroy();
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
