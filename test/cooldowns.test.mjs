import { describe, it, expect, vi } from "vitest";
import { Collection } from "discord.js";
import { Bucket, Cooldowns, Errors, Gralonium, MemoryCooldownStore, Plugins } from "../lib/main.js";

function makeAsyncStore() {
  const map = new Map();
  const calls = { get: 0, set: 0, delete: 0, sweep: 0 };
  return {
    map,
    calls,
    async get(key) {
      calls.get += 1;
      return map.get(key);
    },
    async set(key, entry) {
      calls.set += 1;
      map.set(key, entry);
    },
    async delete(key) {
      calls.delete += 1;
      map.delete(key);
    },
    async sweep(now) {
      calls.sweep += 1;
      let cleared = 0;
      for (const [key, entry] of map.entries()) {
        if (!entry || now >= entry.expiresAt) {
          map.delete(key);
          cleared += 1;
        }
      }
      return cleared;
    },
    get size() {
      return map.size;
    },
  };
}

describe("Cooldowns", () => {
  it("amortizes sweeps during a burst but expires exactly and reclaims idle entries on writes", async () => {
    const clock = vi.spyOn(Date, "now").mockReturnValue(1_000);
    try {
      const cd = new Cooldowns({});
      const sweep = vi.spyOn(cd.store, "sweep");
      for (let i = 0; i < 5000; i++) await cd.setCooldownSource("cmd", String(i), Bucket.User, 250);
      expect(sweep.mock.calls.length).toBeLessThan(10);
      expect(cd.track.size).toBe(5000);
      clock.mockReturnValue(1_250);
      expect(await cd.check("cmd", "0", 250, Bucket.User)).toBeNull();
      expect(cd.track.size).toBe(4999);
      clock.mockReturnValue(2_000);
      await cd.setCooldownSource("cmd", "new", Bucket.User, 500);
      expect([...cd.track.keys()]).toEqual(["cmd#USER#new"]);
    } finally { clock.mockRestore(); }
  });

  it("serializes simultaneous claims per key and recovers after a backend failure", async () => {
    const store = makeAsyncStore();
    const cooldowns = new Cooldowns({}, { store });
    const claim = id => cooldowns.acquire("ping", id, 60000, Bucket.User);
    const result = await Promise.all([claim("a"), claim("a"), claim("b"), claim("a")]);
    expect(result.map(ms => ms > 0)).toEqual([false, true, false, true]);
    expect(store.calls.set).toBe(2);
    vi.spyOn(store, "get").mockRejectedValueOnce(new Error("offline"));
    const [first, next] = await Promise.allSettled([claim("c"), claim("c")]);
    expect(first.reason.message).toBe("offline");
    expect(next.value).toBe(0);
  });
  it("exposes Bucket values and resolves keys/sources", () => {
    expect(Bucket.Member).toBe("MEMBER");
    expect(Bucket.User).toBe("USER");
    expect(Bucket.Guild).toBe("GUILD");
    expect(Bucket.Channel).toBe("CHANNEL");

    expect(Cooldowns.resolveKey("ping")).toBe("ping");
    expect(Cooldowns.resolveKey({ data: { name: "info" } })).toBe("info");
    expect(Cooldowns.resolveKey({ data: { name: "info" } }, { data: { name: "user" } })).toBe("user:info");
    expect(Cooldowns.resolveKey("info", "user")).toBe("user:info");

    const ctx = { guild: { id: "g1" }, channel: { id: "c1" }, author: { id: "u1" } };
    expect(Cooldowns.resolveSource(ctx, Bucket.Guild)).toBe("g1");
    expect(Cooldowns.resolveSource(ctx, Bucket.Member)).toBe("g1_u1");
    expect(Cooldowns.resolveSource(ctx, Bucket.Channel)).toBe("c1");
    expect(Cooldowns.resolveSource(ctx, Bucket.User)).toBe("u1");

    const dm = { guild: null, channel: null, author: { id: "u2" } };
    expect(Cooldowns.resolveSource(dm, Bucket.Guild)).toBe("-1");
    expect(Cooldowns.resolveSource(dm, Bucket.Channel)).toBe("-1");
    expect(Cooldowns.resolveSource(dm, Bucket.Member)).toBe("u2");
  });

  it("uses the default in-memory store, expires entries and sweeps them", async () => {
    const bot = new Gralonium({ intents: [], prefix: "!", bindProcessHandlers: false });
    expect(bot.cooldowns.store).toBeInstanceOf(MemoryCooldownStore);
    expect(bot.cooldowns.track).toBeInstanceOf(Collection);
    expect(bot.cooldowns.store.track).toBe(bot.cooldowns.track);

    await bot.cooldowns.setCooldownSource("ping", "u1", Bucket.User, 60_000);
    expect(bot.cooldowns.track.size).toBe(1);
    expect(bot.cooldowns.track.has("ping#USER#u1")).toBe(true);

    const active = await bot.cooldowns.check("ping", "u1", 60_000, Bucket.User);
    expect(active).toMatchObject({ command: "ping", id: "u1", bucket: Bucket.User, time: 60_000 });
    expect(active.left).toBeGreaterThan(0);
    expect(active.left).toBeLessThanOrEqual(60_000);

    const startedAt = await bot.cooldowns.getCooldownSource("ping", "u1", Bucket.User);
    expect(typeof startedAt).toBe("number");
    expect(await bot.cooldowns.getCooldownSource("missing", "u1", Bucket.User)).toBeUndefined();
    expect(await bot.cooldowns.check("missing", "u1", 60_000, Bucket.User)).toBeNull();

    // Expired entry: check returns null and deletes it.
    await bot.cooldowns.setCooldownSource("expired", "u1", Bucket.User, -1_000);
    expect(await bot.cooldowns.check("expired", "u1", 60_000, Bucket.User)).toBeNull();
    expect(bot.cooldowns.track.has("expired#USER#u1")).toBe(false);

    // Expired entry: getCooldownSource returns undefined and deletes it.
    await bot.cooldowns.setCooldownSource("expired2", "u1", Bucket.User, -1_000);
    expect(await bot.cooldowns.getCooldownSource("expired2", "u1", Bucket.User)).toBeUndefined();
    expect(bot.cooldowns.track.has("expired2#USER#u1")).toBe(false);

    // sweep() removes expired entries and returns the count.
    bot.cooldowns.track.set("a#USER#x", { startedAt: 1, expiresAt: 10 });
    bot.cooldowns.track.set("b#USER#y", { startedAt: 1, expiresAt: Date.now() + 60_000 });
    const cleared = bot.cooldowns.sweep(Date.now());
    expect(cleared).toBe(1);
    expect(bot.cooldowns.track.has("a#USER#x")).toBe(false);
    expect(bot.cooldowns.track.has("b#USER#y")).toBe(true);

    // Fresh entries are kept and the threshold check does not drop live ones.
    bot.cooldowns.track.clear();
    await bot.cooldowns.setCooldownSource("live", "u2", Bucket.User, 60_000);
    expect(bot.cooldowns.track.size).toBe(1);
    expect(bot.cooldowns.track.has("live#USER#u2")).toBe(true);
  });

  it("works with a custom async store injected through client options", async () => {
    const store = makeAsyncStore();
    const bot = new Gralonium({
      intents: [],
      prefix: "!",
      bindProcessHandlers: false,
      cooldownStore: store,
      cooldownSweepThreshold: 1,
    });

    expect(bot.cooldowns.store).toBe(store);
    expect(bot.cooldowns.sweepThreshold).toBe(1);

    await bot.cooldowns.setCooldownSource("ping", "u1", Bucket.User, 60_000);
    expect(store.calls.set).toBe(1);
    expect(store.map.has("ping#USER#u1")).toBe(true);

    const active = await bot.cooldowns.check("ping", "u1", 60_000, Bucket.User);
    expect(active).not.toBeNull();
    expect(active.left).toBeGreaterThan(0);

    const startedAt = await bot.cooldowns.getCooldownSource("ping", "u1", Bucket.User);
    expect(typeof startedAt).toBe("number");

    // Second entry reaches the threshold (size 1 >= 1) so sweep runs first.
    await bot.cooldowns.setCooldownSource("ping", "u2", Bucket.User, 60_000);
    expect(store.calls.sweep).toBeGreaterThanOrEqual(1);

    // Expired entry in the custom store is deleted lazily.
    store.map.set("old#USER#u3", { startedAt: 1, expiresAt: Date.now() - 500 });
    const deleteCallsBefore = store.calls.delete;
    expect(await bot.cooldowns.check("old", "u3", 60_000, Bucket.User)).toBeNull();
    expect(store.calls.delete).toBe(deleteCallsBefore + 1);
    expect(store.map.has("old#USER#u3")).toBe(false);

    // track getter still returns a Collection even for non-memory stores.
    expect(bot.cooldowns.track).toBeInstanceOf(Collection);
    expect(bot.cooldowns.track.size).toBe(0);

    // sweep() with an async store resolves asynchronously but returns 0 synchronously.
    store.map.set("expired#USER#u4", { startedAt: 1, expiresAt: Date.now() - 1 });
    expect(bot.cooldowns.sweep()).toBe(0);
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(store.map.has("expired#USER#u4")).toBe(false);
  });

  it("MemoryCooldownStore implements the CooldownStore contract", () => {
    const store = new MemoryCooldownStore();
    expect(store.size).toBe(0);
    store.set("k", { startedAt: 1, expiresAt: 5 });
    expect(store.size).toBe(1);
    expect(store.get("k")).toEqual({ startedAt: 1, expiresAt: 5 });
    expect(store.sweep(6)).toBe(1);
    expect(store.get("k")).toBeUndefined();
    store.set("k2", { startedAt: 1, expiresAt: 5 });
    store.delete("k2");
    expect(store.size).toBe(0);
  });

  it("Plugins.cooldown enforces the cooldown through the injected store", async () => {
    const store = makeAsyncStore();
    const bot = new Gralonium({
      intents: [],
      prefix: "!",
      bindProcessHandlers: false,
      cooldownStore: store,
    });
    const ctx = {
      bot,
      guild: { id: "g1" },
      channel: { id: "c1" },
      author: { id: "u1" },
      command: { data: { name: "ping" } },
      parent: null,
    };

    const guard = Plugins.cooldown(30, Bucket.User);
    await expect(guard(ctx)).resolves.toBe(true);
    expect(store.map.has("ping#USER#u1")).toBe(true);

    let thrown;
    try {
      await guard(ctx);
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(Errors.CommandInCooldown);
    expect(thrown.name).toBe("CommandInCooldown");
    expect(thrown.timeLeft).toBeGreaterThan(0);

    // A different user has an independent bucket.
    await expect(guard({ ...ctx, author: { id: "u2" } })).resolves.toBe(true);
    expect(store.map.has("ping#USER#u2")).toBe(true);
  });
});
