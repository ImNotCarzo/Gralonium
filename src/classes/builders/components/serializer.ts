import * as discord_js_1 from "discord.js";
import * as helpers_js_1 from "./helpers.js";
import * as V2Adaptive_js_1 from "../../views/V2Adaptive.js";
import type { V2BuilderState, V2ContainerEntry } from "./state.js";
import type {
  ComponentsV2BuilderOptions,
  TopLevelV2Component,
  V2BuildOptions,
  V2BuiltPayload,
  V2PayloadOptions,
} from "./types.js";

export const HAS_NATIVE_OVERFLOW =
  typeof discord_js_1.OverflowMenuBuilder === "function" &&
  typeof discord_js_1.SectionBuilder?.prototype?.setOverflowMenuAccessory === "function";
export const HAS_NATIVE_COLLAPSIBLE =
  typeof discord_js_1.CollapsibleBuilder === "function" &&
  typeof discord_js_1.ContainerBuilder?.prototype?.addCollapsibleComponents === "function";

export function createContainerEntry(options: any = {}): V2ContainerEntry {
  const container = new discord_js_1.ContainerBuilder();
  const colorInput = options.color !== undefined ? options.color : options.accentColor;
  if (colorInput !== undefined && colorInput !== null) {
    const resolved = helpers_js_1.resolveAccentColor(colorInput);
    if (resolved !== null) container.setAccentColor(resolved);
  }
  if (options.spoiler) {
    container.setSpoiler(true);
  }
  return {
    kind: "container",
    builder: container,
    items: [],
    hasContent: false,
    hasOverflow: false,
    hasCollapsible: false,
    attached: false,
  };
}

export function addComponentToContainer(c: any, kind: any, component: any) {
  switch (kind) {
    case "text":
      c.addTextDisplayComponents(component);
      break;
    case "separator":
      c.addSeparatorComponents(component);
      break;
    case "section":
      c.addSectionComponents(component);
      break;
    case "gallery":
      c.addMediaGalleryComponents(component);
      break;
    case "file":
      c.addFileComponents(component);
      break;
    case "actionRow":
      c.addActionRowComponents(component);
      break;
    case "collapsible":
      if (HAS_NATIVE_COLLAPSIBLE && typeof c.addCollapsibleComponents === "function") {
        c.addCollapsibleComponents(component);
      } else {
        throw new TypeError("[ComponentsV2Builder] Native CollapsibleBuilder requires discord.js >= 14.29.0.");
      }
      break;
    default:
      throw new TypeError(`[ComponentsV2Builder] Unsupported component kind: ${String(kind)}`);
  }
}

export function ensureContainerAttached(state: V2BuilderState, entry: any) {
  if (!entry.attached) {
    state.topLevel.push(entry);
    entry.attached = true;
  }
}

export function flushPendingRow(state: V2BuilderState) {
  if (!state.currentRowItems.length) {
    state.currentRowItems = [];
    state.currentRowPlacement = null;
    return;
  }

  const placement = state.currentRowPlacement || "inside";
  const items = [...state.currentRowItems];
  const hasOverflow = items.some((it: any) => it.kind === "overflow");

  state.currentRowItems = [];
  state.currentRowPlacement = null;

  if (hasOverflow) {
    appendDirect(state, { items }, "mixedActionRow", placement);
    return;
  }

  const row = new discord_js_1.ActionRowBuilder();
  for (const item of items) {
    row.addComponents(item.component);
  }
  appendDirect(state, row, "actionRow", placement);
}

export function appendDirect(state: V2BuilderState, component: any, kind: any, placement: any = state.placement) {
  if (placement === "outside") {
    if (kind === "overflowSection") {
      state.topLevel.push({ kind: "outsideOverflowSection", descriptor: component });
    } else if (kind === "mixedActionRow") {
      state.topLevel.push({ kind: "outsideMixedActionRow", descriptor: component });
    } else if (kind === "collapsible") {
      state.topLevel.push({ kind: "outsideCollapsible", collapsible: component });
    } else {
      state.topLevel.push({ kind: "outside", component });
    }
    state.lastKindByTarget.outside = kind;
    return;
  }

  const entry = state.activeContainerEntry;
  ensureContainerAttached(state, entry);
  entry.hasContent = true;

  if (kind === "overflowSection") {
    entry.hasOverflow = true;
    entry.items.push({ kind: "overflowSection", descriptor: component });
    state.lastKindByTarget.inside = kind;
    return;
  }

  if (kind === "mixedActionRow") {
    entry.hasOverflow = true;
    entry.items.push({ kind: "mixedActionRow", descriptor: component });
    state.lastKindByTarget.inside = kind;
    return;
  }

  if (kind === "collapsible") {
    entry.hasCollapsible = true;
    entry.items.push({ kind: "collapsible", component });
    state.lastKindByTarget.inside = kind;
    return;
  }

  if (Array.isArray(entry.items)) {
    entry.items.push({ kind, component });
  }
  addComponentToContainer(entry.builder, kind, component);
  state.lastKindByTarget.inside = kind;
}

export function appendComponent(state: V2BuilderState, component: any, kind: any) {
  flushPendingRow(state);
  appendDirect(state, component, kind, state.placement);
}

export function ensureActionRow(state: V2BuilderState) {
  if (state.currentRowPlacement && state.currentRowPlacement !== state.placement) {
    flushPendingRow(state);
  }
  if (state.currentRowItems.length >= 5) {
    flushPendingRow(state);
  }
  if (!state.currentRowPlacement) {
    state.currentRowPlacement = state.placement;
  }
}

export function nodeContainsOverflow(node: any): boolean {
  if (!node || typeof node !== "object") return false;
  const raw = typeof node.toJSON === "function" ? (() => { try { return node.toJSON({ validate: false }); } catch { return null; } })() : node.data ?? node;
  if (!raw || typeof raw !== "object") return false;
  if (raw.type === helpers_js_1.OVERFLOW_MENU_TYPE) return true;
  if (raw.accessory && nodeContainsOverflow(raw.accessory)) return true;
  if (Array.isArray(raw.components) && raw.components.some((c: any) => nodeContainsOverflow(c))) return true;
  if (Array.isArray(raw.items) && raw.items.some((it: any) => Array.isArray(it?.components) && it.components.some((c: any) => nodeContainsOverflow(c)))) {
    return true;
  }
  return false;
}

export function hasOverflowMenu(state: V2BuilderState): boolean {
  for (const entry of state.topLevel) {
    if (entry.kind === "outsideOverflowSection" || entry.kind === "outsideMixedActionRow") return true;
    if (entry.kind === "outsideCollapsible" && nodeContainsOverflow(entry.collapsible)) return true;
    if (entry.kind === "container") {
      if (entry.hasOverflow) return true;
      if (entry.hasCollapsible && Array.isArray(entry.items)) {
        if (entry.items.some((it: any) => it.kind === "collapsible" && nodeContainsOverflow(it.component))) return true;
      }
    }
  }
  if (state.currentRowItems.some((it: any) => it.kind === "overflow")) return true;
  return false;
}

export function canAnyOverflowFallback(state: V2BuilderState): boolean {
  for (const entry of state.topLevel) {
    if (entry.kind === "outsideOverflowSection") {
      if (entry.descriptor.fallbackConfig !== false && entry.descriptor.fallbackConfig !== "none") {
        return true;
      }
    }
    if (entry.kind === "outsideMixedActionRow") {
      if (
        entry.descriptor.items.some(
          (it: any) => it.kind === "overflow" && it.fallbackConfig !== false && it.fallbackConfig !== "none"
        )
      ) {
        return true;
      }
    }
    if (entry.kind === "container" && entry.hasOverflow && Array.isArray(entry.items)) {
      for (const item of entry.items) {
        if (
          item.kind === "overflowSection" &&
          item.descriptor.fallbackConfig !== false &&
          item.descriptor.fallbackConfig !== "none"
        ) {
          return true;
        }
        if (
          item.kind === "mixedActionRow" &&
          item.descriptor.items.some(
            (it: any) => it.kind === "overflow" && it.fallbackConfig !== false && it.fallbackConfig !== "none"
          )
        ) {
          return true;
        }
      }
    }
  }
  return false;
}

export function resolveUseFallback(buildOptions: any = {}): boolean {
  if (buildOptions.forceNativeOverflow) return false;
  if (buildOptions.forceOverflowFallback) return true;
  return !V2Adaptive_js_1.V2Adaptive.isOverflowAvailable();
}

export function buildMixedActionRowFallback(descriptor: any, validate: any = true) {
  const out: any[] = [];
  let pendingButtons: any[] = [];
  const flushButtons = () => {
    for (let i = 0; i < pendingButtons.length; i += 5) {
      out.push({
        kind: "actionRow",
        component: new discord_js_1.ActionRowBuilder().addComponents(...pendingButtons.slice(i, i + 5)),
      });
    }
    pendingButtons = [];
  };

  for (const item of descriptor.items) {
    if (item.kind === "button") {
      pendingButtons.push(item.component);
    } else if (item.kind === "overflow") {
      flushButtons();
      if (item.fallbackConfig !== false && item.fallbackConfig !== "none") {
        const cfg =
          typeof item.fallbackConfig === "object"
            ? item.fallbackConfig
            : { mode: typeof item.fallbackConfig === "string" ? item.fallbackConfig : "select" };
        const rows = item.overflowBuilder.toFallbackComponents({
          placeholder: item.fallbackPlaceholder,
          validate,
          ...cfg,
        });
        for (const row of rows) {
          out.push({ kind: "actionRow", component: row });
        }
      }
    }
  }
  flushButtons();
  return out;
}

export function buildMixedActionRowNative(descriptor: any, validate: any = true) {
  return {
    type: discord_js_1.ComponentType?.ActionRow ?? 1,
    components: descriptor.items.map((item: any) =>
      item.kind === "overflow"
        ? item.overflowBuilder.toJSON({ validate })
        : typeof item.component?.toJSON === "function"
        ? item.component.toJSON()
        : item.component
    ),
  };
}

export function buildOverflowSectionFallback(descriptor: any, validate: any = true) {
  const out: any[] = [];
  if (descriptor.thumbnailAccessory || descriptor.buttonAccessory) {
    const section = new discord_js_1.SectionBuilder().addTextDisplayComponents(...descriptor.textBuilders);
    if (descriptor.thumbnailAccessory) {
      section.setThumbnailAccessory(descriptor.thumbnailAccessory);
    } else if (descriptor.buttonAccessory) {
      section.setButtonAccessory(descriptor.buttonAccessory);
    }
    out.push({ kind: "section", component: section });
  } else {
    for (const tb of descriptor.textBuilders) {
      out.push({ kind: "text", component: tb });
    }
  }

  if (descriptor.fallbackConfig !== false && descriptor.fallbackConfig !== "none") {
    const cfg =
      typeof descriptor.fallbackConfig === "object"
        ? descriptor.fallbackConfig
        : { mode: typeof descriptor.fallbackConfig === "string" ? descriptor.fallbackConfig : "select" };
    const rows = descriptor.overflowBuilder.toFallbackComponents({
      placeholder: descriptor.fallbackPlaceholder,
      validate,
      ...cfg,
    });
    for (const row of rows) {
      out.push({ kind: "actionRow", component: row });
    }
  }
  return out;
}

export function buildOverflowSectionNative(descriptor: any, validate: any = true) {
  if (validate && HAS_NATIVE_OVERFLOW) {
    try {
      return new discord_js_1.SectionBuilder()
        .addTextDisplayComponents(...descriptor.textBuilders)
        .setOverflowMenuAccessory(descriptor.overflowBuilder.toNativeBuilder({ validate }))
        .toJSON();
    } catch {
      // Fall through to plain JSON if Shapeshift rejects custom lint test payloads.
    }
  }
  return {
    type: discord_js_1.ComponentType?.Section ?? 9,
    components: descriptor.textBuilders.map((tb: any) => tb.toJSON()),
    accessory: descriptor.overflowBuilder.toJSON({ validate }),
  };
}

export function wrapRaw(raw: any) {
  return {
    ...raw,
    data: raw,
    toJSON() {
      return raw;
    },
  };
}

// Creates a ContainerBuilder preserving the accent color and spoiler of the original container.
export function createStyledContainer(entry: any) {
  const container = new discord_js_1.ContainerBuilder();
  if (entry.builder.data?.accent_color !== undefined && entry.builder.data?.accent_color !== null) {
    container.setAccentColor(entry.builder.data.accent_color);
  }
  if (entry.builder.data?.spoiler !== undefined) {
    container.setSpoiler(Boolean(entry.builder.data.spoiler));
  }
  return container;
}

// Builds a raw JSON container preserving accent color and spoiler.
export function buildRawContainer(entry: any, components: any) {
  return {
    type: discord_js_1.ComponentType?.Container ?? 17,
    ...(entry.builder.data?.accent_color !== undefined && entry.builder.data?.accent_color !== null
      ? { accent_color: entry.builder.data.accent_color }
      : {}),
    ...(entry.builder.data?.spoiler !== undefined ? { spoiler: Boolean(entry.builder.data.spoiler) } : {}),
    components,
  };
}

export function buildComponentsInternal(state: V2BuilderState, buildOptions: any = {}, includePendingRow: any = false): any[] {
  const useFallback = resolveUseFallback(buildOptions);
  const validate = buildOptions.validate !== false;
  const result: any[] = [];

  for (const entry of state.topLevel) {
    if (entry.kind === "container") {
      if (!entry.hasContent) continue;

      if ((!entry.hasOverflow && !entry.hasCollapsible) || !Array.isArray(entry.items)) {
        result.push(entry.builder);
        continue;
      }

      if (
        !entry.hasOverflow &&
        entry.hasCollapsible &&
        HAS_NATIVE_COLLAPSIBLE &&
        !entry.items.some((it: any) => it.kind === "collapsible" && nodeContainsOverflow(it.component))
      ) {
        const nativeContainer = createStyledContainer(entry);
        let allNative = true;
        for (const item of entry.items) {
          if (item.kind === "collapsible") {
            const builtCollapsible = item.component.toNativeBuilder({ validate });
            if (builtCollapsible instanceof discord_js_1.CollapsibleBuilder) {
              addComponentToContainer(nativeContainer, "collapsible", builtCollapsible);
            } else {
              allNative = false;
              break;
            }
          } else {
            addComponentToContainer(nativeContainer, item.kind, item.component);
          }
        }
        if (allNative) {
          result.push(nativeContainer);
          continue;
        }
      }

      if (useFallback) {
        const fallbackContainer = createStyledContainer(entry);

        let canStayNativeContainer = true;
        const expandedItems: any[] = [];
        for (const item of entry.items) {
          if (item.kind === "overflowSection") {
            expandedItems.push(...buildOverflowSectionFallback(item.descriptor, validate));
          } else if (item.kind === "mixedActionRow") {
            expandedItems.push(...buildMixedActionRowFallback(item.descriptor, validate));
          } else if (item.kind === "collapsible") {
            if (HAS_NATIVE_COLLAPSIBLE && !nodeContainsOverflow(item.component)) {
              expandedItems.push({ kind: "collapsible", component: item.component.toNativeBuilder({ validate }) });
            } else {
              canStayNativeContainer = false;
              expandedItems.push(item);
            }
          } else {
            expandedItems.push(item);
          }
        }

        if (canStayNativeContainer) {
          for (const expanded of expandedItems) {
            addComponentToContainer(fallbackContainer, expanded.kind, expanded.component);
          }
          result.push(fallbackContainer);
        } else {
          const rawChildren = expandedItems.map((expanded: any) => {
            if (expanded.kind === "collapsible") return expanded.component.toJSON({ validate });
            return typeof expanded.component?.toJSON === "function"
              ? expanded.component.toJSON()
              : expanded.component;
          });
          result.push(wrapRaw(buildRawContainer(entry, rawChildren)));
        }
        continue;
      }

      const serializedChildren: any[] = [];
      for (const item of entry.items) {
        if (item.kind === "overflowSection") {
          serializedChildren.push(buildOverflowSectionNative(item.descriptor, validate));
        } else if (item.kind === "mixedActionRow") {
          serializedChildren.push(buildMixedActionRowNative(item.descriptor, validate));
        } else if (item.kind === "collapsible") {
          serializedChildren.push(item.component.toJSON({ validate }));
        } else {
          serializedChildren.push(
            typeof item.component?.toJSON === "function" ? item.component.toJSON() : item.component
          );
        }
      }

      result.push(wrapRaw(buildRawContainer(entry, serializedChildren)));
      continue;
    }

    if (entry.kind === "outsideOverflowSection") {
      if (useFallback) {
        for (const expanded of buildOverflowSectionFallback(entry.descriptor, validate)) {
          result.push(expanded.component);
        }
      } else {
        result.push(wrapRaw(buildOverflowSectionNative(entry.descriptor, validate)));
      }
      continue;
    }

    if (entry.kind === "outsideMixedActionRow") {
      if (useFallback) {
        for (const expanded of buildMixedActionRowFallback(entry.descriptor, validate)) {
          result.push(expanded.component);
        }
      } else {
        result.push(wrapRaw(buildMixedActionRowNative(entry.descriptor, validate)));
      }
      continue;
    }

    if (entry.kind === "outsideCollapsible") {
      if (HAS_NATIVE_COLLAPSIBLE && !nodeContainsOverflow(entry.collapsible)) {
        result.push(entry.collapsible.toNativeBuilder({ validate }));
      } else {
        result.push(wrapRaw(entry.collapsible.toJSON({ validate })));
      }
      continue;
    }

    result.push(entry.component);
  }

  if (includePendingRow && state.currentRowItems.length) {
    const hasOverflow = state.currentRowItems.some((it: any) => it.kind === "overflow");
    if (hasOverflow) {
      if (useFallback) {
        for (const expanded of buildMixedActionRowFallback({ items: state.currentRowItems }, false)) {
          result.push(expanded.component);
        }
      } else {
        result.push(wrapRaw(buildMixedActionRowNative({ items: state.currentRowItems }, false)));
      }
    } else {
      const pendingRow = new discord_js_1.ActionRowBuilder();
      for (const it of state.currentRowItems) pendingRow.addComponents(it.component);
      result.push(pendingRow);
    }
  }

  return result;
}

export function snapshotComponents(state: V2BuilderState) {
  return buildComponentsInternal(state, { validate: false }, true);
}

export function buildComponents(state: V2BuilderState, options: V2BuildOptions = {}): TopLevelV2Component[] {
  flushPendingRow(state);
  const result = buildComponentsInternal(state, options, false);

  if (result.length === 0 && state.topLevel.length === 0) {
    return [state.activeContainerEntry.builder as any];
  }

  return result;
}

export function buildToJSON(state: V2BuilderState, options: V2BuildOptions = {}): Record<string, unknown>[] {
  return buildComponents(state, options).map((comp: any) => (typeof comp?.toJSON === "function" ? comp.toJSON() : comp));
}

export function buildPayload(builder: any, state: V2BuilderState, options: V2PayloadOptions = {}): V2BuiltPayload {
  const useFallback = resolveUseFallback(options);
  const components = builder.build({
    ...options,
    forceOverflowFallback: useFallback,
    forceNativeOverflow: !useFallback,
  });
  let flags: number = discord_js_1.MessageFlags.IsComponentsV2;

  if (options.ephemeral) {
    flags |= discord_js_1.MessageFlags.Ephemeral;
  }
  if (options.suppressNotifications && discord_js_1.MessageFlags.SuppressNotifications !== undefined) {
    flags |= discord_js_1.MessageFlags.SuppressNotifications;
  }
  if (typeof options.flags === "number" && Number.isFinite(options.flags)) {
    flags |= options.flags;
  }

  const extraFiles = Array.isArray(options.files) ? options.files.filter(Boolean) : [];
  const mergedFiles = [...state.files, ...extraFiles];

  const payload: any = {
    components,
    flags,
  };

  if (mergedFiles.length > 0) {
    payload.files = mergedFiles;
  }

  const useSafeMentions = options.safeMentions !== undefined ? options.safeMentions : state.defaultSafeMentions;
  if (options.allowedMentions !== undefined) {
    payload.allowedMentions = options.allowedMentions;
  } else if (useSafeMentions) {
    payload.allowedMentions = { parse: [], repliedUser: false };
  }

  if (hasOverflowMenu(state)) {
    V2Adaptive_js_1.V2Adaptive.attachOverflowSource(payload, {
      builder,
      options,
      usedNativeOverflow: !useFallback,
      canFallback: canAnyOverflowFallback(state),
    });
  }

  return payload;
}
