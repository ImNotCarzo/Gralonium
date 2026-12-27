import * as discord_js_1 from "discord.js";
import * as helpers_js_1 from "./helpers.js";
import * as overflow_js_1 from "./overflow.js";
import * as collapsible_js_1 from "./collapsible.js";
import * as StyleMapper_js_1 from "./StyleMapper.js";
import { appendDirect, ensureActionRow, flushPendingRow } from "./serializer.js";
import type { V2BuilderState } from "./state.js";
import type {
  ButtonStyleResolvable,
  ComponentsV2BuilderOptions,
  TopLevelV2Component,
  V2ButtonObjectOptions,
  V2OverflowRowOptions,
  V2RowElementInput,
  V2SelectMenuConfig,
  V2SelectOptionTuple,
  V2StringSelectOption,
} from "./types.js";
import type { ComponentsV2Builder } from "../ComponentsV2Builder.js";
import type { V2CollapsibleBuilder } from "./collapsible.js";

const SELECT_TYPE_MAP: Record<string, string> = {
  string: "string",
  user: "user",
  role: "role",
  channel: "channel",
  mentionable: "mentionable",
};

/**
 * Proxy for configuring a StringSelectMenuBuilder using chained `.addOption(...)`
 * and returning to the parent ComponentsV2Builder with `.end()`.
 */
export class SelectMenuProxy {
  #parent: any;
  #menu: any;

  constructor(parent: any, menu: any) {
    this.#parent = parent;
    this.#menu = menu;
  }

  /**
   * Adds an option to the select menu.
   * Supports positional args `(label, value, description?, emoji?, isDefault?)`
   * or an option object `{ label, value, description, emoji, default }`.
   */
  addOption(labelOrOption: any, value?: string, description?: string, emoji?: helpers_js_1.EmojiInput, isDefault?: boolean): this {
    const currentCount = this.#menu.options ? this.#menu.options.length : 0;
    helpers_js_1.validateSelectMenuOptions(currentCount + 1);

    let optionBuilder;
    if (labelOrOption instanceof discord_js_1.StringSelectMenuOptionBuilder) {
      optionBuilder = labelOrOption;
    } else {
      const cfg =
        labelOrOption && typeof labelOrOption === "object"
          ? labelOrOption
          : { label: labelOrOption, value, description, emoji, default: isDefault };

      const optLabel = String(cfg.label ?? "").trim();
      const optValue = String(cfg.value ?? optLabel);
      if (!optLabel || !optValue) {
        throw new Error("[ComponentsV2Builder] Select menu options require non-empty label and value.");
      }

      optionBuilder = new discord_js_1.StringSelectMenuOptionBuilder().setLabel(optLabel).setValue(optValue);

      if (cfg.description) {
        optionBuilder.setDescription(String(cfg.description));
      }
      if (cfg.emoji) {
        const parsedEmoji = helpers_js_1.parseEmoji(cfg.emoji);
        if (parsedEmoji) optionBuilder.setEmoji(parsedEmoji);
      }
      if (cfg.default !== undefined) {
        optionBuilder.setDefault(Boolean(cfg.default));
      }
    }

    this.#menu.addOptions(optionBuilder);
    return this;
  }

  /**
   * Adds multiple options at once (objects, tuples `[label, value, description?, emoji?, default?]`, or builders).
   */
  addOptions(options: Array<V2StringSelectOption | V2SelectOptionTuple | discord_js_1.StringSelectMenuOptionBuilder | false | null | undefined>): this {
    if (!Array.isArray(options)) return this;
    for (const item of options) {
      if (!item) continue;
      if (Array.isArray(item)) {
        this.addOption(item[0], item[1], item[2], item[3], item[4]);
      } else {
        this.addOption(item);
      }
    }
    return this;
  }

  setPlaceholder(placeholder: string): this {
    this.#menu.setPlaceholder(String(placeholder));
    return this;
  }

  setMinValues(min: number): this {
    this.#menu.setMinValues(Number(min));
    return this;
  }

  setMaxValues(max: number): this {
    this.#menu.setMaxValues(Number(max));
    return this;
  }

  setDisabled(disabled: boolean = true): this {
    this.#menu.setDisabled(Boolean(disabled));
    return this;
  }

  /**
   * Finishes configuring the select menu and returns to the parent ComponentsV2Builder.
   */
  end(): ComponentsV2Builder {
    return this.#parent;
  }
}

export function isOverflowInput(item: any): boolean {
  if (!item || typeof item !== "object") return false;
  if (item instanceof overflow_js_1.V2OverflowMenuBuilder) return true;
  if (typeof discord_js_1.OverflowMenuBuilder === "function" && item instanceof (discord_js_1.OverflowMenuBuilder as any)) {
    return true;
  }
  if (item?.data?.type === helpers_js_1.OVERFLOW_MENU_TYPE) return true;
  return item.type === "overflow" || item.type === helpers_js_1.OVERFLOW_MENU_TYPE || item.overflow !== undefined;
}

export function resolveOverflowInput(builder: any, input: any, options: any = {}): any {
  if (input instanceof overflow_js_1.V2OverflowMenuBuilder) {
    return input;
  }
  if (typeof discord_js_1.OverflowMenuBuilder === "function" && input instanceof (discord_js_1.OverflowMenuBuilder as any)) {
    return overflow_js_1.V2OverflowMenuBuilder.from(input);
  }
  if (typeof input === "function") {
    const menu = new overflow_js_1.V2OverflowMenuBuilder({
      placeholder: options.overflowPlaceholder ?? options.placeholder,
    });
    const proxy = new overflow_js_1.OverflowMenuProxy(builder, menu);
    const returned = input(proxy);
    return returned instanceof overflow_js_1.V2OverflowMenuBuilder
      ? returned
      : typeof returned?.toBuilder === "function"
      ? returned.toBuilder()
      : menu;
  }
  if (input && typeof input === "object") {
    const payload = input.overflow !== undefined ? input.overflow : input;
    if (typeof payload === "function") {
      return resolveOverflowInput(builder, payload, { ...options, ...input });
    }
    if (payload instanceof overflow_js_1.V2OverflowMenuBuilder) return payload;
    if (typeof payload?.toJSON === "function") {
      return overflow_js_1.V2OverflowMenuBuilder.from(payload);
    }
    return new overflow_js_1.V2OverflowMenuBuilder({
      placeholder: options.overflowPlaceholder ?? options.placeholder,
      ...payload,
    });
  }
  throw new TypeError("[ComponentsV2Builder] Invalid overflow menu configuration.");
}

export function createButton(input: any, customIdArg?: any, styleArg?: any, urlArg?: any, extraArg?: any) {
  if (input instanceof discord_js_1.ButtonBuilder) {
    return input;
  }

  const cfg =
    input && typeof input === "object"
      ? input
      : {
          label: input,
          customId: customIdArg,
          style: styleArg,
          url: urlArg,
          ...(extraArg && typeof extraArg === "object" ? extraArg : {}),
        };

  const button = new discord_js_1.ButtonBuilder();
  const resolvedStyle =
    cfg.style !== undefined && cfg.style !== null
      ? StyleMapper_js_1.mapButtonStyle(cfg.style)
      : cfg.url
      ? discord_js_1.ButtonStyle.Link
      : StyleMapper_js_1.getDefaultButtonStyle();

  button.setStyle(resolvedStyle);

  const parsedEmoji = cfg.emoji ? helpers_js_1.parseEmoji(cfg.emoji) : null;
  const hasLabel = cfg.label !== undefined && cfg.label !== null && String(cfg.label) !== "";

  if (hasLabel) {
    button.setLabel(String(cfg.label));
  }
  if (parsedEmoji) {
    button.setEmoji(parsedEmoji);
  }

  const isLink = resolvedStyle === discord_js_1.ButtonStyle.Link;
  const isPremium = discord_js_1.ButtonStyle.Premium !== undefined && resolvedStyle === discord_js_1.ButtonStyle.Premium;

  if (!hasLabel && !parsedEmoji && !isPremium) {
    throw new Error("[ComponentsV2Builder] A button requires a label, an emoji, or Premium skuId.");
  }

  if (isLink) {
    if (!helpers_js_1.isValidLinkUrl(cfg.url)) {
      throw new Error(`[ComponentsV2Builder] Link buttons require a valid http(s)/discord URL (received: ${String(cfg.url)}).`);
    }
    button.setURL(String(cfg.url).trim());
  } else if (isPremium) {
    if (!cfg.skuId) {
      throw new Error("[ComponentsV2Builder] Premium buttons require a valid skuId.");
    }
    button.setSKUId(String(cfg.skuId));
  } else {
    const id = cfg.customId ?? cfg.id ?? helpers_js_1.generateCustomId("btn");
    button.setCustomId(String(id));
  }

  if (cfg.disabled !== undefined) {
    button.setDisabled(Boolean(cfg.disabled));
  }

  return button;
}

export function addButton(
  builder: any,
  state: V2BuilderState,
  labelOrConfig: any,
  customId?: string | null,
  style?: ButtonStyleResolvable,
  url?: string,
  extraOptions?: Partial<V2ButtonObjectOptions>
) {
  const button = createButton(labelOrConfig, customId, style, url, extraOptions);
  ensureActionRow(state);
  state.currentRowItems.push({ kind: "button", component: button });
  return builder;
}

export function addOverflowMenu(
  builder: any,
  state: V2BuilderState,
  menuOrCallbackOrConfig: any,
  options: V2OverflowRowOptions = {}
) {
  const overflowBuilder = resolveOverflowInput(builder, menuOrCallbackOrConfig, options);
  ensureActionRow(state);
  state.currentRowItems.push({
    kind: "overflow",
    overflowBuilder,
    fallbackConfig: options.overflowFallback === undefined ? "select" : options.overflowFallback,
    fallbackPlaceholder: options.overflowPlaceholder ?? options.placeholder,
  });
  return builder;
}

export function addButtons(
  builder: any,
  state: V2BuilderState,
  buttons: Array<V2RowElementInput | false | null | undefined>,
  options: { autoWrap?: boolean } & V2OverflowRowOptions = {}
) {
  flushPendingRow(state);
  const list = (Array.isArray(buttons) ? buttons : []).filter(Boolean) as any[];
  if (list.length === 0) return builder;

  if (!options.autoWrap) {
    helpers_js_1.validateButtonCount(list.length);
  }

  for (let i = 0; i < list.length; i += 5) {
    const chunk = list.slice(i, i + 5);
    const rowItems: any[] = [];
    let hasOverflow = false;

    for (const item of chunk) {
      const entryItem: any = item;
      if (isOverflowInput(item)) {
        hasOverflow = true;
        rowItems.push({
          kind: "overflow",
          overflowBuilder: resolveOverflowInput(builder, item, options),
          fallbackConfig:
            entryItem.overflowFallback !== undefined
              ? entryItem.overflowFallback
              : options.overflowFallback === undefined
              ? "select"
              : options.overflowFallback,
          fallbackPlaceholder: entryItem.overflowPlaceholder ?? options.overflowPlaceholder ?? entryItem.placeholder ?? options.placeholder,
        });
      } else if (Array.isArray(item)) {
        rowItems.push({ kind: "button", component: createButton(item[0], item[1], item[2], item[3], item[4]) });
      } else {
        rowItems.push({ kind: "button", component: createButton(item) });
      }
    }

    if (hasOverflow) {
      appendDirect(state, { items: rowItems }, "mixedActionRow", state.placement);
    } else {
      const row = new discord_js_1.ActionRowBuilder();
      for (const entry of rowItems) row.addComponents(entry.component as any);
      appendDirect(state, row, "actionRow", state.placement);
    }
  }

  return builder;
}

export function addSelectMenu(builder: any, state: V2BuilderState, customIdOrConfig: any, placeholder: string = "Select an option") {
  if (customIdOrConfig && typeof customIdOrConfig === "object") {
    return builder.addSelectRow(customIdOrConfig);
  }

  flushPendingRow(state);
  const select = new discord_js_1.StringSelectMenuBuilder()
    .setCustomId(String(customIdOrConfig || helpers_js_1.generateCustomId("select")))
    .setPlaceholder(String(placeholder));

  const row = new discord_js_1.ActionRowBuilder().addComponents(select);
  appendDirect(state, row, "actionRow", state.placement);
  return new SelectMenuProxy(builder, select);
}

export function addSelectRow(builder: any, state: V2BuilderState, config: V2SelectMenuConfig = {}) {
  flushPendingRow(state);
  const type = SELECT_TYPE_MAP[String(config.type || "string").toLowerCase()] || "string";
  const customId = String(config.customId ?? config.id ?? helpers_js_1.generateCustomId("select"));

  let menu: any;
  switch (type) {
    case "user":
      menu = new discord_js_1.UserSelectMenuBuilder();
      if (Array.isArray(config.defaultUsers) && config.defaultUsers.length > 0) {
        menu.setDefaultUsers(config.defaultUsers);
      } else if (Array.isArray(config.defaultValues) && config.defaultValues.length > 0) {
        menu.setDefaultUsers(config.defaultValues);
      }
      break;

    case "role":
      menu = new discord_js_1.RoleSelectMenuBuilder();
      if (Array.isArray(config.defaultRoles) && config.defaultRoles.length > 0) {
        menu.setDefaultRoles(config.defaultRoles);
      } else if (Array.isArray(config.defaultValues) && config.defaultValues.length > 0) {
        menu.setDefaultRoles(config.defaultValues);
      }
      break;

    case "channel":
      menu = new discord_js_1.ChannelSelectMenuBuilder();
      if (Array.isArray(config.channelTypes) && config.channelTypes.length > 0) {
        menu.setChannelTypes(config.channelTypes);
      }
      if (Array.isArray(config.defaultChannels) && config.defaultChannels.length > 0) {
        menu.setDefaultChannels(config.defaultChannels);
      } else if (Array.isArray(config.defaultValues) && config.defaultValues.length > 0) {
        menu.setDefaultChannels(config.defaultValues);
      }
      break;

    case "mentionable":
      menu = new discord_js_1.MentionableSelectMenuBuilder();
      if (Array.isArray(config.defaultValues) && config.defaultValues.length > 0) {
        menu.setDefaultValues(config.defaultValues);
      } else {
        if (Array.isArray(config.defaultUsers) && config.defaultUsers.length > 0) {
          menu.addDefaultUsers(config.defaultUsers);
        }
        if (Array.isArray(config.defaultRoles) && config.defaultRoles.length > 0) {
          menu.addDefaultRoles(config.defaultRoles);
        }
      }
      break;

    case "string":
    default: {
      menu = new discord_js_1.StringSelectMenuBuilder();
      const proxy = new SelectMenuProxy(builder, menu);
      if (Array.isArray(config.options) && config.options.length > 0) {
        proxy.addOptions(config.options as any);
      }
      break;
    }
  }

  menu.setCustomId(customId);
  if (config.placeholder) menu.setPlaceholder(String(config.placeholder));
  if (config.minValues !== undefined) menu.setMinValues(Number(config.minValues));
  if (config.maxValues !== undefined) menu.setMaxValues(Number(config.maxValues));
  if (config.disabled !== undefined) menu.setDisabled(Boolean(config.disabled));

  const row = new discord_js_1.ActionRowBuilder().addComponents(menu);
  appendDirect(state, row, "actionRow", state.placement);
  return builder;
}

export function addUserSelectMenu(builder: any, configOrCustomId: string | Omit<V2SelectMenuConfig, "type">, options: Omit<V2SelectMenuConfig, "type" | "customId"> = {}) {
  const cfg = typeof configOrCustomId === "string" ? { ...options, customId: configOrCustomId } : { ...configOrCustomId };
  return builder.addSelectRow({ ...cfg, type: "user" });
}

export function addRoleSelectMenu(builder: any, configOrCustomId: string | Omit<V2SelectMenuConfig, "type">, options: Omit<V2SelectMenuConfig, "type" | "customId"> = {}) {
  const cfg = typeof configOrCustomId === "string" ? { ...options, customId: configOrCustomId } : { ...configOrCustomId };
  return builder.addSelectRow({ ...cfg, type: "role" });
}

export function addChannelSelectMenu(builder: any, configOrCustomId: string | Omit<V2SelectMenuConfig, "type">, options: Omit<V2SelectMenuConfig, "type" | "customId"> = {}) {
  const cfg = typeof configOrCustomId === "string" ? { ...options, customId: configOrCustomId } : { ...configOrCustomId };
  return builder.addSelectRow({ ...cfg, type: "channel" });
}

export function addMentionableSelectMenu(builder: any, configOrCustomId: string | Omit<V2SelectMenuConfig, "type">, options: Omit<V2SelectMenuConfig, "type" | "customId"> = {}) {
  const cfg = typeof configOrCustomId === "string" ? { ...options, customId: configOrCustomId } : { ...configOrCustomId };
  return builder.addSelectRow({ ...cfg, type: "mentionable" });
}

export function addComponent(builder: any, state: V2BuilderState, component: TopLevelV2Component | V2CollapsibleBuilder | { toJSON(): any }) {
  if (!component) return builder;
  flushPendingRow(state);

  if (component instanceof discord_js_1.ContainerBuilder) {
    state.topLevel.push({ kind: "container", builder: component, hasContent: true, attached: true });
    return builder;
  }

  const type = (component as any)?.data?.type;
  if (component instanceof discord_js_1.TextDisplayBuilder || type === (discord_js_1.ComponentType?.TextDisplay ?? 10)) {
    appendDirect(state, component, "text", state.placement);
  } else if (component instanceof discord_js_1.SeparatorBuilder || type === (discord_js_1.ComponentType?.Separator ?? 14)) {
    appendDirect(state, component, "separator", state.placement);
  } else if (component instanceof discord_js_1.SectionBuilder || type === (discord_js_1.ComponentType?.Section ?? 9)) {
    appendDirect(state, component, "section", state.placement);
  } else if (component instanceof discord_js_1.MediaGalleryBuilder || type === (discord_js_1.ComponentType?.MediaGallery ?? 12)) {
    appendDirect(state, component, "gallery", state.placement);
  } else if (component instanceof discord_js_1.FileBuilder || type === (discord_js_1.ComponentType?.File ?? 13)) {
    appendDirect(state, component, "file", state.placement);
  } else if (
    component instanceof collapsible_js_1.V2CollapsibleBuilder ||
    (typeof discord_js_1.CollapsibleBuilder === "function" && component instanceof (discord_js_1.CollapsibleBuilder as any)) ||
    type === helpers_js_1.COLLAPSIBLE_TYPE
  ) {
    if (state.disallowCollapsible) {
      throw new RangeError("[ComponentsV2Builder] A Collapsible cannot be placed inside another Collapsible.");
    }
    const wrapped =
      component instanceof collapsible_js_1.V2CollapsibleBuilder
        ? component
        : collapsible_js_1.V2CollapsibleBuilder.from(component as any);
    appendDirect(state, wrapped, "collapsible", state.placement);
  } else if (component instanceof discord_js_1.ActionRowBuilder || type === (discord_js_1.ComponentType?.ActionRow ?? 1)) {
    appendDirect(state, component, "actionRow", state.placement);
  } else {
    state.topLevel.push({ kind: "outside", component });
  }
  return builder;
}
