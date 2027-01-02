import fs from "fs";
import { createRequire } from "node:module";
import os from "os";
import path from "path";
import { pathToFileURL } from "url";
import { describe, it, expect, vi, afterEach } from "vitest";
import { ApplicationCommandType, Collection, Routes } from "discord.js";
import {
  CommandBuilder,
  EventBuilder,
  Gralonium,
  GroupBuilder,
  InteractionBuilder,
  Interactions,
  ParamsBuilder,
} from "../lib/main.js";

const tempDirs = [];
const libPath = path.resolve("lib/main.js");
const libRequirePath = libPath.replace(/\\/g, "/");
const libFileUrl = pathToFileURL(libPath).href;

afterEach(() => {
  while (tempDirs.length) {
    fs.rmSync(tempDirs.pop(), { recursive: true, force: true });
  }
  delete globalThis.__graloniumLoaderTest;
});

function makeTempDir(prefix = "gralonium-loader-") {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

function writeCommand(dir, filename, name, description = `${name} command`) {
  const file = path.join(dir, filename);
  fs.writeFileSync(
    file,
    `const { CommandBuilder } = require(${JSON.stringify(libRequirePath)});\n` +
      `exports.data = { data: new CommandBuilder({ name: ${JSON.stringify(name)}, description: ${JSON.stringify(description)} }), code: async () => {} };\n`
  );
  return file;
}

function writeEvent(dir, filename, eventName) {
  const file = path.join(dir, filename);
  fs.writeFileSync(
    file,
    `const { EventBuilder } = require(${JSON.stringify(libRequirePath)});\n` +
      `exports.data = { data: new EventBuilder({ name: ${JSON.stringify(eventName)} }), code: async (bot, value) => { bot.__hits.push(value); } };\n`
  );
  return file;
}

describe("Loader loading, ESM, duplicates and reload", () => {
  it("validates the full batch before publishing or replacing listeners and commands", async () => {
    const dir = makeTempDir();
    const bot = new Gralonium({ intents: [], prefix: "!" });
    writeEvent(dir, "a.js", "pingEvent");
    writeCommand(dir, "b.js", "ping");
    const duplicate = writeCommand(dir, "c.js", "ping");
    await expect(bot.load(dir)).rejects.toThrow(/Duplicate/);
    expect(bot.listenerCount("pingEvent")).toBe(0);
    expect(bot.loader.commands.normal).toBeNull();
    fs.unlinkSync(duplicate);
    await bot.load(dir);
    const original = bot.loader.commands.normal.get("ping");
    const listener = bot.listeners("pingEvent")[0];
    fs.writeFileSync(duplicate, "exports.data = { bad: true };");
    await expect(bot.load(dir, true)).rejects.toThrow(/missing data/);
    expect(bot.loader.commands.normal.get("ping")).toBe(original);
    expect(bot.listeners("pingEvent")).toEqual([listener]);
    fs.writeFileSync(duplicate, "throw new Error('broken import');");
    await expect(bot.load(dir, true)).rejects.toThrow("broken import");
    expect(bot.listeners("pingEvent")).toEqual([listener]);
    fs.unlinkSync(duplicate);
    writeCommand(dir, "b.js", "pong");
    await bot.load(dir, true);
    expect([...bot.loader.commands.normal.keys()]).toEqual(["pong"]);
    expect(bot.listenerCount("pingEvent")).toBe(1);
    await bot.destroy();
  });

  it("accepts the quick-start export, ESM default and nested modules only once", async () => {
    const dir = makeTempDir();
    const nested = path.join(dir, "nested");
    fs.mkdirSync(nested);
    fs.writeFileSync(path.join(nested, "ping.cjs"), `const {CommandBuilder} = require(${JSON.stringify(libRequirePath)});
      module.exports = { data: new CommandBuilder({name:'ping'}), code: async () => {} };`);
    fs.writeFileSync(path.join(dir, "pong.mjs"), `import g from ${JSON.stringify(libFileUrl)};
      export default {data: new g.CommandBuilder({name:'pong'}), code: async () => {}};`);
    const bot = new Gralonium({ intents: [], prefix: "!" });
    const results = await Promise.allSettled([bot.load(dir), bot.load(dir + path.sep)]);
    expect(results.map(x => x.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect([...bot.loader.commands.normal.keys()]).toEqual(["ping", "pong"]);
    await expect(bot.load(path.join(dir, "missing"))).rejects.toThrow(/Path not found/);
    await bot.destroy();
  });

  it("distinguishes direct module arrays from helpers and validates explicit batches", async () => {
    const dir = makeTempDir();
    const bot = new Gralonium({ intents: [], prefix: "!" });
    fs.writeFileSync(path.join(dir, "settings.cjs"), `module.exports = [{name:'setting', value:42}];`);
    fs.writeFileSync(path.join(dir, "events.cjs"), `module.exports = [{name:'testEvent', code:async()=>{}}];`);
    await expect(bot.load(dir)).resolves.toHaveLength(1);
    expect(bot.listenerCount("testEvent")).toBe(1);
    fs.writeFileSync(path.join(dir, "bad.cjs"), `exports.data = [{name:'invalid'}];`);
    await expect(bot.load(dir, true)).rejects.toThrow(/missing data builder/);
    expect(bot.listenerCount("testEvent")).toBe(1);
    await bot.destroy();
  });

  it("evicts deleted CommonJS entries and accepts direct groups without code", async () => {
    const dir = makeTempDir();
    const bot = new Gralonium({ intents: [], prefix: "!" });
    const file = path.join(dir, "group.cjs");
    fs.writeFileSync(file, `const {GroupBuilder} = require(${JSON.stringify(libRequirePath)});
      module.exports = {data: new GroupBuilder({name:'tools'})};`);
    const load = createRequire(import.meta.url);
    const key = load.resolve(file);
    await bot.load(dir);
    expect(bot.loader.commands.group.has("tools")).toBe(true);
    expect(load.cache[key]).toBeDefined();
    fs.unlinkSync(file);
    await bot.load(dir, true);
    expect(load.cache[key]).toBeUndefined();
    expect(bot.loader.commands.group.size).toBe(0);
    await bot.destroy();
  });

  it("serializes concurrent reloads even when an ESM module awaits I/O", async () => {
    const bot = new Gralonium({ intents: [], prefix: "!" });
    const dir = makeTempDir();
    const file = path.join(dir, "event.mjs");
    const trace = path.join(dir, "trace.txt");
    fs.writeFileSync(file, `import fs from 'node:fs';
      const file = ${JSON.stringify(trace)};
      fs.appendFileSync(file,'start ');
      await new Promise(resolve => setTimeout(resolve, 20));
      fs.appendFileSync(file,'end ');
      export const data = {name:'testEvent',code:async()=>{}};`);
    await Promise.all([bot.load(dir, true), bot.load(dir, true)]);
    expect(fs.readFileSync(trace, "utf8")).toBe("start end start end ");
    expect(bot.listenerCount("testEvent")).toBe(1);
    await bot.destroy();
  });

  it("keeps unrelated directories intact on reload conflicts", async () => {
    const bot = new Gralonium({ intents: [], prefix: "!" });
    const a = makeTempDir(), b = makeTempDir();
    writeCommand(a, "a.js", "alpha");
    writeCommand(b, "b.js", "beta");
    await bot.load(a);
    await bot.load(b);
    writeCommand(a, "a.js", "beta");
    await expect(bot.load(a, true)).rejects.toThrow(/Duplicate/);
    expect([...bot.loader.commands.normal.keys()]).toEqual(["alpha", "beta"]);
    await bot.destroy();
  });
  it("loads CJS and .mjs modules and ignores non-runtime files", async () => {
    const dir = makeTempDir();
    writeCommand(dir, "cjsCmd.js", "cjscmd", "CJS command");
    fs.writeFileSync(
      path.join(dir, "esmCmd.mjs"),
      `import main from ${JSON.stringify(libFileUrl)};\n` +
        `const { CommandBuilder } = main;\n` +
        `export const data = { data: new CommandBuilder({ name: "esmcmd", description: "ESM command" }), code: async () => {} };\n`
    );
    // Ignored: TypeScript, declaration files and JSON payloads are not runtime modules.
    fs.writeFileSync(path.join(dir, "ignored.ts"), "export const data = {};\n");
    fs.writeFileSync(path.join(dir, "ignored.d.ts"), "export declare const data: unknown;\n");
    fs.writeFileSync(path.join(dir, "data.json"), "{\"name\":\"json\"}\n");

    const bot = new Gralonium({ intents: [], prefix: "!", bindProcessHandlers: false });
    const loaded = await bot.loader.load(dir);

    expect(loaded).toHaveLength(2);
    expect(bot.loader.commands.normal.has("cjscmd")).toBe(true);
    expect(bot.loader.commands.normal.has("esmcmd")).toBe(true);
    expect(bot.loader.commands.normal.size).toBe(2);
    expect([...bot.loader.commands.normal.keys()].sort()).toEqual(["cjscmd", "esmcmd"]);

    // Reloading re-imports the .mjs module without directory errors.
    const reloaded = await bot.loader.load(dir, true);
    expect(reloaded).toHaveLength(2);
    expect(bot.loader.commands.normal.size).toBe(2);
  });

  it("throws a duplicate error when two files export the same command", async () => {
    const dir = makeTempDir();
    writeCommand(dir, "a.js", "dup");
    writeCommand(dir, "b.js", "dup");

    const bot = new Gralonium({ intents: [], prefix: "!", bindProcessHandlers: false });
    await expect(bot.loader.load(dir)).rejects.toThrow(/Duplicate module detected for CommandBuilder:dup/);
  });

  it("throws when a directory is loaded twice without reload=true", async () => {
    const dir = makeTempDir();
    writeCommand(dir, "ping.js", "ping");

    const bot = new Gralonium({ intents: [], prefix: "!", bindProcessHandlers: false });
    await bot.loader.load(dir);
    await expect(bot.loader.load(dir)).rejects.toThrow(/Directory already loaded/);

    await expect(bot.loader.load(dir, true)).resolves.toHaveLength(1);
  });

  it("reloads selectively: no duplicate listeners and other directories stay loaded", async () => {
    const dirA = makeTempDir("gralonium-dirA-");
    const dirB = makeTempDir("gralonium-dirB-");
    writeCommand(dirA, "alpha.js", "alpha");
    writeEvent(dirA, "evtA.js", "customPingA");
    writeCommand(dirB, "beta.js", "beta");
    writeEvent(dirB, "evtB.js", "customPingB");

    const bot = new Gralonium({ intents: [], prefix: "!", bindProcessHandlers: false });
    bot.__hits = [];

    await bot.loader.load(dirA);
    await bot.loader.load(dirB);

    expect(bot.listenerCount("customPingA")).toBe(1);
    expect(bot.listenerCount("customPingB")).toBe(1);
    expect(bot.loader.commands.normal.has("alpha")).toBe(true);
    expect(bot.loader.commands.normal.has("beta")).toBe(true);

    bot.emit("customPingA", "first-a");
    bot.emit("customPingB", "first-b");
    expect(bot.__hits).toEqual(["first-a", "first-b"]);

    // Reloading dirA detaches only dirA listeners/commands; no duplicate listeners.
    await bot.loader.load(dirA, true);

    expect(bot.listenerCount("customPingA")).toBe(1);
    expect(bot.listenerCount("customPingB")).toBe(1);
    expect(bot.loader.commands.normal.has("alpha")).toBe(true);
    expect(bot.loader.commands.normal.has("beta")).toBe(true);

    bot.__hits.length = 0;
    bot.emit("customPingA", "second-a");
    bot.emit("customPingB", "second-b");
    expect(bot.__hits).toEqual(["second-a", "second-b"]);

    // dirB was not reloaded: reloading dirA must not have detached its handler.
    expect(bot.listenerCount("customPingB")).toBe(1);
  });

  it("supports plain event modules and EventBuilder modules in the same directory", async () => {
    const dir = makeTempDir();
    writeEvent(dir, "builderEvent.js", "clientReady");
    fs.writeFileSync(
      path.join(dir, "plainEvent.js"),
      `exports.data = { name: "messageCreate", once: false, code: async (bot, payload) => { bot.__hits.push("plain:" + payload); } };\n`
    );

    const bot = new Gralonium({ intents: [], prefix: "!", bindProcessHandlers: false });
    bot.__hits = [];
    await bot.loader.load(dir);

    expect(bot.listenerCount("clientReady")).toBe(1);
    expect(bot.listenerCount("messageCreate")).toBe(1);

    bot.emit("clientReady", "ready");
    bot.emit("messageCreate", "hi");
    expect(bot.__hits.sort()).toEqual(["plain:hi", "ready"]);
  });
});

describe("Loader application commands and sync", () => {
  it("serializes each enabled group once; rejects ambiguous names before sync", async () => {
    const bot = new Gralonium({ intents: [], prefix: "!" });
    const cmd = name => ({ data: new CommandBuilder({ name }), code: async () => {} });
    const group = new GroupBuilder({ name: "admin", guildOnly: true, defaultMemberPermissions: 0n });
    group.addCommand(cmd("add")).addCommand(cmd("remove"));
    const spy = vi.spyOn(group, "toJSON");
    bot.loader.commands.group = new Collection([["admin", { data: group }]]);
    const [payload] = await bot.loader.buildApplicationCommands();
    expect(spy).toHaveBeenCalledTimes(1);
    expect(payload.options.map(x => x.name)).toEqual(["add", "remove"]);
    expect(payload.options[0]).toMatchObject({ dm_permission: false, default_member_permissions: "0" });
    bot.loader.commands.normal = new Collection([["admin", cmd("admin")]]);
    await expect(bot.loader.buildApplicationCommands()).rejects.toThrow(/Duplicate slash/);
    bot.loader.commands.normal.clear();
    group.addCommand(cmd("add"));
    await expect(bot.loader.buildApplicationCommands()).rejects.toThrow(/Duplicate subcommand/);
    group.allowSlash(false);
    expect(await bot.loader.buildApplicationCommands()).toEqual([]);
    await bot.destroy();
  });

  it("stops scheduling after a failed PUT and drains outstanding requests before rejecting", async () => {
    const bot = new Gralonium({ intents: [], prefix: "!" });
    bot.token = "fake";
    bot.user = { id: "app" };
    let complete = 0;
    const put = vi.spyOn(bot.rest, "put").mockImplementation(async () => {
      await new Promise(resolve => setImmediate(resolve));
      complete++;
    }).mockRejectedValueOnce(new Error("failed"));
    await expect(bot.sync(["a", "b", "c", "d", "e", "f"])).rejects.toThrow("failed");
    expect(put).toHaveBeenCalledTimes(4);
    expect(complete).toBe(3);
    await bot.destroy();
  });

  it("shares REST, deduplicates guilds and limits simultaneous requests", async () => {
    const bot = new Gralonium({ intents: [], prefix: "!" });
    expect(bot.loader.rest).toBe(bot.rest);
    bot.token = "fake";
    bot.user = { id: "app" };
    let peak = 0, pending = 0;
    const calls = new Set();
    const put = vi.spyOn(bot.rest, "put").mockImplementation(async route => {
      calls.add(route);
      peak = Math.max(peak, ++pending);
      await Promise.resolve();
      pending--;
    });
    await bot.sync([...Array.from({ length: 50 }, (_, i) => String(i)), "9"]);
    expect(put).toHaveBeenCalledTimes(50);
    expect(calls.size).toBe(50);
    expect(peak).toBe(4);
    await bot.destroy();
  });
  it("builds slash commands, groups, subcommands and context menus with a localizer", async () => {
    const bot = new Gralonium({ intents: [], prefix: "!", bindProcessHandlers: false });
    const localized = [];
    bot.loader.setLocalizer(async (payload) => {
      localized.push(payload.name);
      return { ...payload, description: payload.description ? `${payload.description} [loc]` : payload.description };
    });

    const ping = {
      data: new CommandBuilder({ name: "ping", description: "Ping" }),
      params: new ParamsBuilder().addString({ name: "msg", description: "Message" }),
      code: async () => {},
    };
    const info = {
      data: new CommandBuilder({ name: "info", description: "User info" }),
      params: new ParamsBuilder().addUser({ name: "who", description: "Who" }),
      code: async () => {},
    };
    const groupData = new GroupBuilder({ name: "user", description: "User tools" });
    groupData.addCommand(info);
    const group = { data: groupData };
    const userMenu = new InteractionBuilder({ type: Interactions.UserContextMenu, name: "Inspect User" });

    bot.loader.commands.normal = new Collection([["ping", ping]]);
    bot.loader.commands.group = new Collection([["user", group]]);
    bot.loader.interactions.userContextMenu.set("Inspect User", { data: userMenu, code: async () => {} });

    const payload = await bot.loader.buildApplicationCommands();
    expect(payload).toHaveLength(3);

    const pingPayload = payload.find((entry) => entry.name === "ping");
    expect(pingPayload.type).toBe(ApplicationCommandType.ChatInput);
    expect(pingPayload.description).toBe("Ping [loc]");
    expect(pingPayload.options).toHaveLength(1);
    expect(pingPayload.options[0]).toMatchObject({ name: "msg" });

    const groupPayload = payload.find((entry) => entry.name === "user");
    expect(groupPayload.type).toBe(ApplicationCommandType.ChatInput);
    expect(groupPayload.description).toBe("User tools [loc]");
    expect(groupPayload.options).toHaveLength(1);
    expect(groupPayload.options[0]).toMatchObject({ name: "info", type: 1 });
    expect(groupPayload.options[0].options[0]).toMatchObject({ name: "who" });

    const menuPayload = payload.find((entry) => entry.name === "Inspect User");
    expect(menuPayload.type).toBe(ApplicationCommandType.User);

    expect(localized).toEqual(["ping", "user", "Inspect User"]);

    bot.loader.setLocalizer(null);
    expect(bot.loader.localizer).toBeNull();
    const plain = await bot.loader.buildApplicationCommands();
    expect(plain.find((entry) => entry.name === "ping").description).toBe("Ping");
  });

  it("omits disabled context menus and throws on duplicate slash names", async () => {
    const bot = new Gralonium({ intents: [], prefix: "!", bindProcessHandlers: false });
    const disabled = new InteractionBuilder({
      type: Interactions.MessageContextMenu,
      name: "Disabled Menu",
      as_command: false,
    });
    bot.loader.interactions.messageContextMenu.set("Disabled Menu", { data: disabled, code: async () => {} });
    expect(await bot.loader.buildApplicationCommands()).toEqual([]);

    const dupA = {
      data: new CommandBuilder({ name: "same", description: "A" }),
      params: null,
      code: async () => {},
    };
    const dupB = {
      data: new CommandBuilder({ name: "same", description: "B" }),
      params: null,
      code: async () => {},
    };
    bot.loader.commands.normal = new Collection([
      ["first", dupA],
      ["second", dupB],
    ]);
    await expect(bot.loader.buildApplicationCommands()).rejects.toThrow(/Duplicate slash command name/);
  });

  it("sync requires a token and a ready client", async () => {
    const bot = new Gralonium({ intents: [], prefix: "!", bindProcessHandlers: false });
    await expect(bot.loader.sync()).rejects.toThrow(/before login token is set/);

    bot.token = "fake-token";
    await expect(bot.loader.sync()).rejects.toThrow(/before client is ready/);
  });

  it("sync puts guild commands concurrently and global commands without guildIDs", async () => {
    const bot = new Gralonium({ intents: [], prefix: "!", bindProcessHandlers: false });
    bot.token = "fake-token";
    bot.user = { id: "app_1" };
    bot.loader.commands.normal = new Collection([
      [
        "ping",
        {
          data: new CommandBuilder({ name: "ping", description: "Ping" }),
          params: null,
          code: async () => {},
        },
      ],
    ]);

    const putCalls = [];
    let inFlight = 0;
    let maxInFlight = 0;
    bot.loader.rest.setToken = vi.fn();
    bot.loader.rest.put = vi.fn(async (route, options) => {
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      putCalls.push({ route, options });
      await new Promise((resolve) => setTimeout(resolve, 10));
      inFlight -= 1;
      return {};
    });

    const payload = await bot.loader.sync(["g1", "g2"]);

    expect(bot.loader.rest.setToken).toHaveBeenCalledWith("fake-token");
    expect(payload).toHaveLength(1);
    expect(payload[0].name).toBe("ping");
    expect(putCalls).toHaveLength(2);
    expect(putCalls.map((call) => call.route).sort()).toEqual(
      [Routes.applicationGuildCommands("app_1", "g1"), Routes.applicationGuildCommands("app_1", "g2")].sort()
    );
    for (const call of putCalls) {
      expect(call.options).toEqual({ body: payload });
    }
    expect(maxInFlight).toBe(2);

    putCalls.length = 0;
    await bot.loader.sync();
    expect(putCalls).toHaveLength(1);
    expect(putCalls[0].route).toBe(Routes.applicationCommands("app_1"));
    expect(putCalls[0].options).toEqual({ body: payload });

    // Empty guildIDs behaves like a global sync.
    putCalls.length = 0;
    await bot.loader.sync([]);
    expect(putCalls).toHaveLength(1);
    expect(putCalls[0].route).toBe(Routes.applicationCommands("app_1"));
  });

  it("Gralonium#sync delegates to loader.sync", async () => {
    const bot = new Gralonium({ intents: [], prefix: "!", bindProcessHandlers: false });
    const spy = vi.fn(async () => []);
    bot.loader.sync = spy;

    await bot.sync(["g1"]);
    expect(spy).toHaveBeenCalledWith(["g1"]);

    await bot.sync();
    expect(spy).toHaveBeenLastCalledWith(undefined);
  });
});
