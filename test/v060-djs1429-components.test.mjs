import { describe, it, expect, vi, afterEach } from "vitest";
import * as DJS from "discord.js";
import {
  ActionRowBuilder,
  ButtonStyle,
  ChannelType,
  CollapsibleBuilder,
  ColorPickerBuilder,
  ComponentType,
  ContainerBuilder,
  MenuActionItemBuilder,
  MenuActionItemStyle,
  MessageFlags,
  ModalBuilder,
  OverflowMenuBuilder,
  ThumbnailSize,
} from "discord.js";
import {
  ComponentsV2Builder,
  Gralonium,
  GraloniumUtils,
  InteractionBuilder,
  Interactions,
  V2Adaptive,
  V2CollapsibleBuilder,
  V2ModalBuilder,
  V2OverflowMenuBuilder,
  V2View,
  lintComponents,
} from "../lib/main.js";
import * as GraloniumMain from "../lib/main.js";

afterEach(() => {
  V2Adaptive.reset();
});

describe("gralonium v0.6.0: discord.js@14.29.0 parity & official Component Reference", () => {
  it("preserves native discord.js@14.29.0 exports without overriding them", () => {
    expect(GraloniumMain.OverflowMenuBuilder).toBe(DJS.OverflowMenuBuilder);
    expect(GraloniumMain.OverflowMenuGroupBuilder).toBe(DJS.OverflowMenuGroupBuilder);
    expect(GraloniumMain.MenuActionItemBuilder).toBe(DJS.MenuActionItemBuilder);
    expect(GraloniumMain.MenuActionItemStyle).toBe(DJS.MenuActionItemStyle);
    expect(GraloniumMain.CollapsibleBuilder).toBe(DJS.CollapsibleBuilder);
    expect(GraloniumMain.ColorPickerBuilder).toBe(DJS.ColorPickerBuilder);
    expect(GraloniumMain.ThumbnailSize).toBe(DJS.ThumbnailSize);
    expect(GraloniumMain.V2OverflowMenuBuilder).not.toBe(DJS.OverflowMenuBuilder);
  });

  it("enforces official OverflowMenu (25) limits, ActionRow mixing, and V2Adaptive fallback", () => {
    const nineItems = new V2OverflowMenuBuilder();
    nineItems.addGroup("Too Many", (g) => {
      for (let i = 0; i < 9; i += 1) {
        g.addItem({ label: `Item ${i}`, customId: `ovf:i:${i}` });
      }
    });
    expect(() => nineItems.toJSON()).toThrow(/more than 8/i);
    expect(lintComponents(nineItems).errors.map((e) => e.code)).toContain("OVERFLOW_TOO_MANY_ITEMS");

    // Native discord.js@14.29.0 OverflowMenuBuilder accepted seamlessly
    const nativeMenu = new OverflowMenuBuilder({
      groups: [
        {
          label: "Moderation",
          components: [
            new MenuActionItemBuilder({
              custom_id: "mod:warn",
              label: "Warn",
              style: MenuActionItemStyle.Danger,
            }).toJSON(),
          ],
        },
      ],
    });

    const mixed = new ComponentsV2Builder({ color: "primary" })
      .addText("Header")
      .addButton({ label: "Approve", customId: "mod:approve", style: "success" })
      .addOverflowMenu(nativeMenu, { overflowPlaceholder: "⋯ Más" });

    const nativeJson = mixed.toJSON({ forceNativeOverflow: true });
    expect(nativeJson[0].components[1].type).toBe(ComponentType.ActionRow);
    expect(nativeJson[0].components[1].components).toHaveLength(2);
    expect(nativeJson[0].components[1].components[0].type).toBe(ComponentType.Button);
    expect(nativeJson[0].components[1].components[1].type).toBe(25);
    expect(nativeJson[0].components[1].components[1].groups[0].components[0].custom_id).toBe("mod:warn");

    // Adaptive fallback expands buttons and overflow menu into clean ActionRows
    const fallbackJson = mixed.toJSON({ forceOverflowFallback: true });
    expect(fallbackJson[0].components[1].components[0].type).toBe(ComponentType.Button);
    expect(fallbackJson[0].components[2].components[0].type).toBe(ComponentType.StringSelect);
    expect(fallbackJson[0].components[2].components[0].placeholder).toBe("⋯ Más");

    // Lint catches legacy `items` key and illegal `disabled`/`custom_id` on type 25
    const invalidRaw = [
      {
        type: 25,
        custom_id: "illegal",
        disabled: true,
        groups: [{ label: "G", items: [{ type: 26, custom_id: "a", label: "A", style: 1 }] }],
      },
    ];
    const codes = lintComponents(invalidRaw).errors.map((e) => e.code);
    expect(codes).toContain("OVERFLOW_INVALID_FIELD");
    expect(codes).toContain("OVERFLOW_GROUP_INVALID_KEY");

    // Lint catches mixing Select + Button inside an ActionRow
    const badRow = [{ type: 1, components: [{ type: 2, custom_id: "b", style: 1, label: "B" }, { type: 3, custom_id: "s", options: [] }] }];
    expect(lintComponents(badRow).errors.map((e) => e.code)).toContain("ACTION_ROW_INVALID");
  });

  it("supports Collapsible (type 24) inside Containers & top-level with official counting, files, disabling, and guards", () => {
    const card = new ComponentsV2Builder({ color: "success" })
      .addText("# Version 3.5 Released!")
      .addCollapsible((c) => {
        c.addItem("New Content", (b) => {
          b.addText("Two new heroes!")
            .addFile(Buffer.from("notes"), { name: "patch.txt" })
            .addButton({ label: "Details", customId: "patch:details" });
        }, { description: "Highlights", expanded: true });
        c.addItem("Fixes", "- Fixed bugs", { expanded: false });
      });

    // Native discord.js@14.29.0 ContainerBuilder + CollapsibleBuilder produced cleanly
    const built = card.build();
    expect(built[0]).toBeInstanceOf(ContainerBuilder);
    expect(built[0].components[1]).toBeInstanceOf(CollapsibleBuilder);
    expect(card.files).toHaveLength(1);
    expect(card.files[0].name).toBe("patch.txt");

    // Official count: Container(1) + Text(1) + Collapsible(1)
    //   + Item1[Text(1) + File(1) + ActionRow(1) + Button(1)] (CollapsibleItem wrapper = 0!)
    //   + Item2[Text(1)] (CollapsibleItem wrapper = 0!)
    // Total = 8
    expect(card.componentCount).toBe(8);
    expect(card.textLength).toBe("# Version 3.5 Released!".length + "Two new heroes!".length + "- Fixed bugs".length);

    // Chained proxy syntax at top-level
    const topCollapsible = new ComponentsV2Builder()
      .outside()
      .addCollapsible()
      .addItem("Section A", "Alpha")
      .end();
    expect(topCollapsible.build()[0]).toBeInstanceOf(CollapsibleBuilder);
    expect(topCollapsible.lint({ strict: true }).ok).toBe(true);
    expect(topCollapsible.lint().stats.hasCollapsible).toBe(true);

    // Disabling recurses into Collapsible items and disables inner buttons
    const disabled = ComponentsV2Builder.disableComponents(built);
    expect(disabled[0].components[1].items[0].components[2].components[0].disabled).toBe(true);

    // Nested Collapsible forbidden both at build time and in lint
    expect(() =>
      new V2CollapsibleBuilder().addItem("Outer", (b) => b.addCollapsible().addItem("Inner", "No").end())
    ).toThrow(/cannot (contain|be placed inside) another Collapsible/i);

    const nestedRaw = [
      {
        type: 24,
        items: [{ label: "Outer", components: [{ type: 24, items: [{ label: "Inner", components: [{ type: 10, content: "x" }] }] }] }],
      },
    ];
    expect(lintComponents(nestedRaw).errors.map((e) => e.code)).toContain("COLLAPSIBLE_NESTED_FORBIDDEN");
  });

  it("supports ThumbnailSize (0..4 and string presets) in Section thumbnails", () => {
    const card = new ComponentsV2Builder()
      .addSection(["### Profile"], {
        thumbnail: { url: "https://cdn.example.com/a.png", size: "small" },
      })
      .addSection(["### Banner"], {
        thumbnail: "https://cdn.example.com/b.png",
        thumbnailSize: ThumbnailSize.Medium,
      });

    const json = card.toJSON();
    expect(json[0].components[0].accessory.size).toBe(ThumbnailSize.Small);
    expect(json[0].components[1].accessory.size).toBe(ThumbnailSize.Medium);
    expect(ComponentsV2Builder.resolveThumbnailSize("large-responsive")).toBe(0);
    expect(() => ComponentsV2Builder.resolveThumbnailSize(99)).toThrow(RangeError);
  });

  it("builds V2ModalBuilder with all official modal components and extracts submitted fields", () => {
    const modal = new V2ModalBuilder({ customId: "team_setup", title: "Team Setup" })
      .addTextDisplay("Configure your team below.")
      .addTextInput({ label: "Team Name", customId: "team_name", style: "short", required: true })
      .addStringSelect({
        label: "Region",
        customId: "region",
        options: [{ label: "NA", value: "na" }, { label: "EU", value: "eu" }],
      })
      .addUserSelect({ label: "Lead", customId: "lead", minValues: 1, maxValues: 1 })
      .addRoleSelect({ label: "Role", customId: "role" })
      .addMentionableSelect({ label: "Ping", customId: "ping" })
      .addChannelSelect({ label: "Channel", customId: "channel", channelTypes: [ChannelType.GuildText] })
      .addFileUpload({ label: "Logo", customId: "logo", fileTypes: ["image", ".png"], maxValues: 2, required: false })
      .addRadioGroup({
        label: "Class",
        customId: "class_radio",
        options: [
          { value: "warrior", label: "Warrior" },
          { value: "wizard", label: "Wizard" },
        ],
      })
      .addCheckboxGroup({
        label: "Perks",
        customId: "perks",
        options: [{ value: "fast", label: "Fast" }],
        required: false,
      })
      .addCheckbox({ label: "Accept rules", customId: "accept", default: true })
      .addColorPicker({ label: "Accent color", customId: "accent_color", defaultColor: "#5865F2", required: true });

    const json = modal.toJSON();
    expect(json.custom_id).toBe("team_setup");
    expect(json.title).toBe("Team Setup");
    expect(json.components).toHaveLength(12);
    expect(json.components[0].type).toBe(ComponentType.TextDisplay);
    expect(json.components[1].type).toBe(18);
    expect(json.components[1].component.type).toBe(ComponentType.TextInput);
    expect(json.components[7].component.type).toBe(19);
    expect(json.components[8].component.type).toBe(21);
    expect(json.components[9].component.type).toBe(22);
    expect(json.components[10].component.type).toBe(23);
    expect(json.components[11].component).toEqual({
      type: 28,
      custom_id: "accent_color",
      required: true,
      default: 0x5865f2,
    });

    // Native discord.js@14.29.0 ModalBuilder round-trip with ColorPickerBuilder
    const simpleModal = new V2ModalBuilder({ customId: "color_only", title: "Pick Color" })
      .addColorPicker({ label: "Color", customId: "c", defaultColor: "#57F287" });
    const builtModal = simpleModal.build();
    expect(builtModal).toBeInstanceOf(ModalBuilder);
    expect(builtModal.toJSON().components[0].component).toEqual({
      type: 28,
      custom_id: "c",
      default: 0x57f287,
    });
    expect(builtModal.components[0].data.component).toBeInstanceOf(ColorPickerBuilder);

    const extracted = V2ModalBuilder.extractFields({
      components: [
        { type: 18, component: { type: 4, custom_id: "team_name", value: "Alpha" } },
        { type: 18, component: { type: 3, custom_id: "region", values: ["eu"] } },
        { type: 18, component: { type: 19, custom_id: "logo", values: ["att_1"] } },
        { type: 18, component: { type: 21, custom_id: "class_radio", value: "wizard" } },
        { type: 18, component: { type: 22, custom_id: "perks", values: ["fast"] } },
        { type: 18, component: { type: 23, custom_id: "accept", value: true } },
        { type: 18, component: { type: 28, custom_id: "accent_color", value: 0x57f287 } },
      ],
    });
    expect(extracted).toEqual({
      team_name: "Alpha",
      region: ["eu"],
      logo: ["att_1"],
      class_radio: "wizard",
      perks: ["fast"],
      accept: true,
      accent_color: 0x57f287,
    });
  });

  it("routes native discord.js@14.29.0 isMenuActionItem() interactions via Utils and V2View", async () => {
    const bot = new Gralonium({ intents: [], prefix: "!", bindProcessHandlers: false });
    const handler = vi.fn(async () => {});

    bot.loader.interactions.overflowMenu.set("menu:ping", {
      data: new InteractionBuilder({ type: Interactions.MenuActionItem, name: "menu:ping" }),
      code: handler,
    });

    await GraloniumUtils.Utils.handleInteraction(bot, {
      customId: "menu:ping",
      user: { id: "u1" },
      isMenuActionItem: () => true,
      isChatInputCommand: () => false,
    });
    expect(handler).toHaveBeenCalledTimes(1);

    const view = new V2View({
      render: ({ id }) =>
        new ComponentsV2Builder().addSection(["### View"], {
          overflow: (m) => m.addItem({ label: "Tap", customId: id("tap") }),
        }),
      actions: {
        tap: vi.fn(async () => {}),
      },
    });
    const fakeInt = {
      customId: view.id("tap"),
      user: { id: "u1" },
      isMenuActionItem: () => true,
      replied: false,
      deferred: false,
      update: vi.fn(async () => {}),
    };
    await view.handleInteraction(fakeInt);
    expect(fakeInt.update).toHaveBeenCalledTimes(1);
    expect(ActionRowBuilder).toBeDefined();
  });
});
