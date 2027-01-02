import fs from "fs";
import os from "os";
import path from "path";
import { EventEmitter } from "events";
import { describe, it, expect, vi, afterEach } from "vitest";
import { ButtonStyle, ComponentType, ContainerBuilder, Message, MessageFlags, PermissionFlagsBits } from "discord.js";
import {
  ComponentsV2Builder,
  Context,
  Gralonium,
  GraloniumUtils,
  InteractionBuilder,
  Interactions,
  MenuActionItemStyle,
  OVERFLOW_FALLBACK_SELECT_PREFIX,
  V2Adaptive,
  V2MenuActionItemBuilder,
  V2OverflowMenuBuilder,
  V2PersistentRouter,
  V2Text,
  V2View,
  createPersistentRouter,
} from "../lib/main.js";
import { V2Adaptive as ExpV2Adaptive, V2PersistentRouter as ExpV2PersistentRouter } from "../lib/experiments.js";

const tempDirs = [];

afterEach(() => {
  V2Adaptive.reset();
  while (tempDirs.length) {
    fs.rmSync(tempDirs.pop(), { recursive: true, force: true });
  }
});

function createCollectorMessage(initialComponents = [], client = null) {
  const collectors = [];
  const message = {
    id: `msg_${Math.random().toString(36).slice(2)}`,
    client,
    editable: true,
    components: initialComponents,
    edit: vi.fn(async (payload) => {
      if (payload.components) message.components = payload.components;
      return message;
    }),
    delete: vi.fn(async () => undefined),
    createMessageComponentCollector: vi.fn(() => {
      const ee = new EventEmitter();
      ee.ended = false;
      ee.stop = vi.fn((reason = "user") => {
        if (ee.ended) return;
        ee.ended = true;
        ee.emit("end", new Map(), reason);
      });
      collectors.push(ee);
      return ee;
    }),
  };
  return { message, collectors };
}

describe("gralonium v0.5.0: OverflowMenu (25/26), helpers, and Shapeshift bypass", () => {
  it("builds native type 25/26 section payloads without breaking ContainerBuilder compatibility", () => {
    expect(V2Adaptive).toBe(ExpV2Adaptive);
    expect(V2PersistentRouter).toBe(ExpV2PersistentRouter);

    // Classic containers without overflow remain real ContainerBuilder instances
    const classic = new ComponentsV2Builder().addText("Hello");
    expect(classic.build()[0]).toBeInstanceOf(ContainerBuilder);

    const card = new ComponentsV2Builder({ color: "danger" })
      .addSection([V2Text.heading("Drama Watcher · Anti-Spam", 3)], {
        overflow: (menu) =>
          menu
            .addGroup("Sanciones", (g) =>
              g
                .addItem({ label: "Mute 10m", customId: "drama:mute:123", emoji: "🔇", description: "Aislar usuario" })
                .addItem({ label: "Banear", customId: "drama:ban:123", style: "danger", emoji: "🔨" })
            )
            .addGroup("Caso", (g) =>
              g
                .addItem({ label: "Pausar Invites", customId: "drama:incident:123", emoji: "🛡️" })
                .addLink({ label: "Abrir panel web", url: "https://redbot.me/dashboard" })
            ),
        overflowFallback: "select",
      })
      .addOverflowSection("Segunda sección")
      .addItem({ label: "Copiar ID", customId: "drama:copy:123" })
      .end();

    expect(card.hasOverflowMenu).toBe(true);
    const payload = card.toPayload();
    expect(payload.flags & MessageFlags.IsComponentsV2).toBe(MessageFlags.IsComponentsV2);

    const containerJson = payload.components[0].toJSON();
    expect(containerJson.type).toBe(ComponentType.Container);
    expect(containerJson.accent_color).toBe(0xed4245);
    expect(containerJson.components[0].type).toBe(ComponentType.Section);
    expect(containerJson.components[0].accessory.type).toBe(25);
    expect(containerJson.components[0].accessory.groups).toHaveLength(2);
    expect(containerJson.components[0].accessory.groups[0].components[1]).toMatchObject({
      type: 26,
      style: MenuActionItemStyle.Danger,
      custom_id: "drama:ban:123",
    });
    expect(containerJson.components[0].accessory.groups[1].components[1]).toMatchObject({
      type: 26,
      style: MenuActionItemStyle.Link,
      url: "https://redbot.me/dashboard",
    });
    expect("custom_id" in containerJson.components[0].accessory.groups[1].components[1]).toBe(false);
    expect("custom_id" in containerJson.components[0].accessory).toBe(false);
    expect("disabled" in containerJson.components[0].accessory).toBe(false);

    // Official Discord budget count excludes OverflowMenu group wrappers:
    // Container (1) + Section1 (1) + Text1 (1) + Overflow1 (1) + 4 items (4)
    // + Section2 (1) + Text2 (1) + Overflow2 (1) + 1 item (1) = 12
    expect(card.componentCount).toBe(12);

    // Official disableComponents disables MenuActionItem (26) actions without setting illegal `disabled` on type 25
    const disabled = ComponentsV2Builder.disableComponents(payload.components);
    const accDisabled = disabled[0].components[0].accessory;
    expect(accDisabled.disabled).toBeUndefined();
    expect(accDisabled.groups[0].components[0].disabled).toBe(true);
    expect(accDisabled.groups[1].components[1].disabled).toBeUndefined();

    const disabledWithLinks = ComponentsV2Builder.disableComponents(payload.components, { disableLinks: true });
    expect(disabledWithLinks[0].components[0].accessory.groups[1].components[1].disabled).toBe(true);

    // Standalone V2MenuActionItemBuilder and V2OverflowMenuBuilder conversion to fallback rows
    const standaloneItem = new V2MenuActionItemBuilder().setLabel("Log").setCustomId("log:1").toJSON();
    expect(standaloneItem.type).toBe(26);

    const menu = new V2OverflowMenuBuilder().addGroup("Acciones", [
      { label: "Kick", customId: "mod:kick:1", style: "danger" },
      { label: "Web", url: "https://example.com" },
    ]);
    const selectFallback = menu.toFallbackComponents({ mode: "select", placeholder: "⋯ Acciones" });
    expect(selectFallback).toHaveLength(2);
    expect(selectFallback[0].toJSON().components[0].type).toBe(ComponentType.StringSelect);
    expect(selectFallback[0].toJSON().components[0].custom_id.startsWith(OVERFLOW_FALLBACK_SELECT_PREFIX)).toBe(true);
    expect(selectFallback[1].toJSON().components[0].style).toBe(ButtonStyle.Link);

    const btnFallback = menu.toFallbackComponents({ mode: "buttons" });
    expect(btnFallback).toHaveLength(1);
    expect(btnFallback[0].toJSON().components[0].style).toBe(ButtonStyle.Danger);
  });
});

describe("gralonium v0.5.0: V2Adaptive fallback & TTL recovery", () => {
  it("recovers from REST 50035 automatically, caches fallback for 6h, and recovers when TTL expires", async () => {
    const buildAlert = () =>
      new ComponentsV2Builder({ color: "#e74c3c" }).addSection(["### Alerta"], {
        overflow: (m) =>
          m.addGroup("Acciones", (g) =>
            g
              .addItem({ label: "Mute", customId: "drama:mute:42" })
              .addLink({ label: "Logs", url: "https://example.com/logs" })
          ),
      });

    // 1. Direct Context#send with 50035 error from channel.send
    const channel = {
      send: vi
        .fn()
        .mockRejectedValueOnce({ code: 50035, rawError: { code: 50035, errors: { components: {} } } })
        .mockImplementation(async (payload) => ({ id: "sent_1", payload })),
    };
    const msg = Object.create(Message.prototype, {
      id: { value: "m1", configurable: true },
      author: { value: { id: "u1" }, configurable: true },
      channel: { value: channel, configurable: true },
      guild: { value: { id: "g1" }, configurable: true },
    });
    const ctx = new Context({ ops: { retryOnRateLimit: false } }, msg);

    const res = await ctx.send(buildAlert());
    expect(channel.send).toHaveBeenCalledTimes(2);
    expect(V2Adaptive.isOverflowAvailable()).toBe(false);

    const firstAttempt = channel.send.mock.calls[0][0];
    const retryAttempt = channel.send.mock.calls[1][0];
    expect(firstAttempt.components[0].toJSON().components[0].accessory.type).toBe(25);
    expect(retryAttempt.components[0].toJSON().components[1].type).toBe(ComponentType.ActionRow);
    expect(retryAttempt.components[0].toJSON().components[1].components[0].type).toBe(ComponentType.StringSelect);
    expect(retryAttempt.components[0].toJSON().components[2].components[0].style).toBe(ButtonStyle.Link);
    expect(res.id).toBe("sent_1");

    // 2. Subsequent sends skip native attempt cleanly (no wasted 50035 round-trip)
    await buildAlert().send(channel);
    expect(channel.send).toHaveBeenCalledTimes(3);
    expect(channel.send.mock.calls[2][0].components[0].toJSON().components[1].type).toBe(ComponentType.ActionRow);

    // 3. Fast-forward beyond 6h TTL restores native probing
    const after6Hours = Date.now() + 6 * 60 * 60 * 1000 + 10;
    expect(V2Adaptive.isOverflowAvailable(after6Hours)).toBe(true);

    // 4. V2View#send also triggers fallback on 50035 and unwraps __ovf_sel: on click
    V2Adaptive.reset();
    const view = new V2View({
      authorId: "u1",
      state: { muted: false },
      render: ({ id, state }) =>
        new ComponentsV2Builder().addSection([`Estado: ${state.muted ? "Muted" : "Open"}`], {
          overflow: (m) => m.addItem({ label: "Silenciar", customId: id("mute") }),
        }),
      actions: {
        mute: ({ setState }) => setState({ muted: true }),
      },
    });

    const { message: collectorMsg, collectors } = createCollectorMessage();
    const fakeV2Sender = {
      send: vi
        .fn()
        .mockRejectedValueOnce({ code: 50035, message: "Invalid Form Body" })
        .mockImplementationOnce(async (payload) => {
          collectorMsg.components = payload.components;
          return collectorMsg;
        }),
    };

    await view.send(fakeV2Sender);
    expect(fakeV2Sender.send).toHaveBeenCalledTimes(2);
    expect(V2Adaptive.isOverflowAvailable()).toBe(false);

    const selectInteraction = {
      customId: `${OVERFLOW_FALLBACK_SELECT_PREFIX}abc`,
      values: [view.id("mute")],
      user: { id: "u1" },
      replied: false,
      deferred: false,
      update: vi.fn(async function (p) {
        this.replied = true;
        return p;
      }),
      reply: vi.fn(async (p) => p),
    };
    collectors[0].emit("collect", selectInteraction);
    await new Promise((r) => setTimeout(r, 0));

    expect(view.state.muted).toBe(true);
    expect(selectInteraction.update).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(selectInteraction.update.mock.calls[0][0].components)).toContain("Estado: Muted");
  });
});

describe("gralonium v0.5.0: Raw 25/26 interaction bridge & V2PersistentRouter", () => {
  it("bridges raw component_type 25/26 packets without duplicates and routes Interactions.OverflowMenu + Buttons", async () => {
    const bot = new Gralonium({ intents: [], prefix: "!", bindProcessHandlers: false });
    const hits = [];

    bot.loader.interactions.overflowMenu.set("ovf:direct", {
      data: new InteractionBuilder({ type: Interactions.OverflowMenu, name: "ovf:direct" }),
      code: vi.fn(async (i) => hits.push(`ovf:${i.customId}`)),
    });
    bot.loader.interactions.button.set("ovf:btnFallback", {
      data: new InteractionBuilder({ type: Interactions.Button, name: "ovf:btnFallback" }),
      code: vi.fn(async (i) => hits.push(`btn:${i.customId}`)),
    });

    bot.on("interactionCreate", (interaction) => GraloniumUtils.Utils.handleInteraction(bot, interaction));

    bot.emit("raw", {
      t: "INTERACTION_CREATE",
      d: {
        id: "raw_int_1",
        type: 3,
        user: { id: "u1" },
        data: { component_type: 25, custom_id: "menu_parent", values: ["ovf:direct"] },
      },
    });
    await new Promise((r) => queueMicrotask(r));
    await new Promise((r) => setTimeout(r, 0));

    expect(hits).toEqual(["ovf:ovf:direct"]);

    // Deduplication if discord.js synchronously emitted interactionCreate for the same packet id
    bot.emit("raw", {
      t: "INTERACTION_CREATE",
      d: {
        id: "dup_int_2",
        type: 3,
        user: { id: "u2" },
        data: { component_type: 26, custom_id: "ovf:btnFallback" },
      },
    });
    bot.emit("interactionCreate", {
      id: "dup_int_2",
      customId: "ovf:btnFallback",
      user: { id: "u2" },
      isOverflowMenu: () => true,
      isChatInputCommand: () => false,
    });
    await new Promise((r) => queueMicrotask(r));
    await new Promise((r) => setTimeout(r, 0));

    expect(hits).toEqual(["ovf:ovf:direct", "btn:ovf:btnFallback"]);
  });

  it("enforces schema typing, inFlight locking, permissions, and hierarchy in V2PersistentRouter + Loader", async () => {
    const bot = new Gralonium({ intents: [], prefix: "!", bindProcessHandlers: false });
    const router = bot.createPersistentRouter("drama");
    expect(router.id("ban", "123456789012345678", 10)).toBe("drama:ban:123456789012345678:10");

    let releaseLock;
    const executed = [];

    router.on(
      "mute",
      {
        schema: ["targetId:snowflake", "minutes:int?", "notify:bool?", "reason:rest?"],
        userPermissions: [PermissionFlagsBits.ModerateMembers],
        botPermissions: [PermissionFlagsBits.ModerateMembers],
        hierarchy: "targetId",
        inFlight: "action",
      },
      async (ctx) => {
        executed.push({ args: ctx.args, targetMember: ctx.targetMember?.id });
        await new Promise((r) => {
          releaseLock = r;
        });
        await ctx.interaction.reply({ content: `Muted ${ctx.args.targetId}`, flags: MessageFlags.Ephemeral });
      }
    );

    const makePerms = (has) => ({ has: () => has });
    const guild = {
      id: "g1",
      ownerId: "owner_99999999999999999",
      members: {
        me: { id: "bot_1", roles: { highest: { position: 20 } }, permissions: makePerms(true) },
        cache: new Map([
          ["111111111111111111", { id: "111111111111111111", roles: { highest: { position: 5 } } }],
          ["222222222222222222", { id: "222222222222222222", roles: { highest: { position: 15 } } }],
          ["333333333333333333", { id: "333333333333333333", roles: { highest: { position: 25 } } }],
        ]),
      },
    };

    const makeInteraction = (customId, overrides = {}) => ({
      customId,
      guild,
      guildId: guild.id,
      channel: { id: "c1" },
      message: { id: "m_alert" },
      user: { id: "mod_10000000000000000" },
      member: { id: "mod_10000000000000000", roles: { highest: { position: 10 } } },
      memberPermissions: makePerms(true),
      appPermissions: makePerms(true),
      replied: false,
      deferred: false,
      reply: vi.fn(async function (p) {
        this.replied = true;
        return p;
      }),
      ...overrides,
    });

    // Missing perms rejected
    const noPerm = makeInteraction(router.id("mute", "111111111111111111"), { memberPermissions: makePerms(false) });
    await GraloniumUtils.Utils.handleInteraction(bot, noPerm);
    expect(noPerm.reply).toHaveBeenCalledWith(expect.objectContaining({ flags: MessageFlags.Ephemeral }));
    expect(executed).toHaveLength(0);

    // Self-target rejected
    const selfHit = makeInteraction(router.id("mute", "100000000000000000"), {
      user: { id: "100000000000000000" },
    });
    await GraloniumUtils.Utils.handleInteraction(bot, selfHit);
    expect(executed).toHaveLength(0);

    // Target higher than mod rejected
    const highMod = makeInteraction(router.id("mute", "222222222222222222"));
    await GraloniumUtils.Utils.handleInteraction(bot, highMod);
    expect(executed).toHaveLength(0);

    // Target higher than bot rejected
    const highBot = makeInteraction(router.id("mute", "333333333333333333"), {
      user: { id: guild.ownerId },
    });
    await GraloniumUtils.Utils.handleInteraction(bot, highBot);
    expect(executed).toHaveLength(0);

    // Invalid schema arg rejected
    const badSchema = makeInteraction(router.id("mute", "not-a-snowflake"));
    await GraloniumUtils.Utils.handleInteraction(bot, badSchema);
    expect(executed).toHaveLength(0);

    // Valid execution + inFlight concurrent double-click rejection + finally release
    const valid = makeInteraction(
      `${OVERFLOW_FALLBACK_SELECT_PREFIX}1`,
      { values: [router.id("mute", "111111111111111111", 10, "true", "spam:links")] }
    );
    const doubleClick = makeInteraction(router.id("mute", "111111111111111111", 10));

    const firstRun = GraloniumUtils.Utils.handleInteraction(bot, valid);
    await new Promise((r) => setTimeout(r, 0));
    expect(router.activeLocks).toBe(1);

    await GraloniumUtils.Utils.handleInteraction(bot, doubleClick);
    expect(doubleClick.reply).toHaveBeenCalledWith(
      expect.objectContaining({ content: expect.stringMatching(/procesando/i), flags: MessageFlags.Ephemeral })
    );

    releaseLock();
    await firstRun;
    expect(router.activeLocks).toBe(0);
    expect(executed).toEqual([
      {
        args: {
          targetId: "111111111111111111",
          minutes: 10,
          notify: true,
          reason: "spam:links",
        },
        targetMember: "111111111111111111",
      },
    ]);

    // Loader loading and reload preserving programmatic routers
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gralonium-router-"));
    tempDirs.push(dir);
    const libPath = path.resolve("lib/main.js").replace(/\\/g, "/");
    fs.writeFileSync(
      path.join(dir, "ticketRouter.js"),
      `const { createPersistentRouter } = require("${libPath}");\nconst r = createPersistentRouter("ticket").on("close", async () => {});\nexports.data = r;\n`
    );

    const [loadedRouter] = await bot.loader.load(dir);
    expect(loadedRouter).toBe(bot.persistentRouters.get("ticket"));
    expect(bot.persistentRouters.has("ticket")).toBe(true);
    expect(bot.persistentRouters.has("drama")).toBe(true);

    await bot.loader.load(dir, true);
    expect(bot.persistentRouters.has("ticket")).toBe(true);
    expect(bot.persistentRouters.has("drama")).toBe(true);
  });
});

describe("gralonium v0.5.0: builder.lint() diagnostics & Game Mode 10 FPS check", () => {
  it("detects limit violations, duplicate/long customIds, and animated-emoji-only controls/text", () => {
    const tooLongId = "id_" + "a".repeat(100);
    const bad = new ComponentsV2Builder()
      .addText("<a:spin:123456789012345678>")
      .addButton({ customId: "dup_id", emoji: "<a:wave:123456789012345678>" })
      .addButton({ label: "Second", customId: "dup_id" })
      .addOverflowSection("Overflow issues")
      .addItem({ label: "Long ID", customId: tooLongId })
      .end();

    const result = bad.lint();
    expect(result.ok).toBe(false);
    expect(result.errors.map((e) => e.code)).toContain("DUPLICATE_CUSTOM_ID");
    expect(result.errors.map((e) => e.code)).toContain("CUSTOM_ID_TOO_LONG");
    expect(result.warnings.map((w) => w.code)).toEqual(
      expect.arrayContaining(["ANIMATED_EMOJI_ONLY_TEXT", "ANIMATED_EMOJI_ONLY_CONTROL"])
    );
    expect(result.stats.animatedEmojiCount).toBe(2);

    // strictGameMode promotes Game Mode warnings to errors
    const strictGame = bad.lint({ strictGameMode: true });
    expect(strictGame.errors.map((e) => e.code)).toContain("ANIMATED_EMOJI_ONLY_TEXT");

    // Clean card with text fallback passes lint cleanly
    const clean = new ComponentsV2Builder()
      .addSection(["### Estado <a:online:123456789012345678> En línea"], {
        overflow: (m) => m.addItem({ label: "Refrescar", customId: "status:refresh" }),
      });
    const cleanReport = clean.lint({ strict: true, strictGameMode: true });
    expect(cleanReport.ok).toBe(true);
    expect(cleanReport.stats.hasOverflowMenu).toBe(true);

    // Exceeding 40 components triggers MAX_COMPONENTS_EXCEEDED
    const crowded = new ComponentsV2Builder();
    for (let i = 0; i < 40; i += 1) {
      crowded.addText(`Line ${i}`);
    }
    expect(crowded.lint().errors.map((e) => e.code)).toContain("MAX_COMPONENTS_EXCEEDED");
  });
});
