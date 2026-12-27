import * as discord_js_1 from "discord.js";
import * as helpers_js_1 from "./helpers.js";
export type V2LintSeverity = "error" | "warning";
export type V2LintCode =
  | "MAX_TOP_LEVEL_EXCEEDED"
  | "MAX_COMPONENTS_EXCEEDED"
  | "MAX_TEXT_LENGTH_EXCEEDED"
  | "NEAR_TEXT_LENGTH_LIMIT"
  | "EMPTY_CUSTOM_ID"
  | "CUSTOM_ID_TOO_LONG"
  | "DUPLICATE_CUSTOM_ID"
  | "ACTION_ROW_INVALID"
  | "BUTTON_LABEL_TOO_LONG"
  | "URL_TOO_LONG"
  | "OVERFLOW_EMPTY"
  | "OVERFLOW_GROUP_EMPTY"
  | "OVERFLOW_GROUP_INVALID_KEY"
  | "OVERFLOW_INVALID_FIELD"
  | "OVERFLOW_TOO_MANY_GROUPS"
  | "OVERFLOW_TOO_MANY_ITEMS"
  | "OVERFLOW_LABEL_TOO_LONG"
  | "COLLAPSIBLE_EMPTY"
  | "COLLAPSIBLE_TOO_MANY_ITEMS"
  | "COLLAPSIBLE_ITEM_INVALID"
  | "COLLAPSIBLE_ITEM_EMPTY"
  | "COLLAPSIBLE_NESTED_FORBIDDEN"
  | "ANIMATED_EMOJI_ONLY_CONTROL"
  | "ANIMATED_EMOJI_ONLY_TEXT";
export interface V2LintIssue {
  severity: V2LintSeverity;
  code: V2LintCode;
  message: string;
  path?: string;
  customId?: string;
  previousPath?: string;
  length?: number;
  totalItems?: number;
  topLevelCount?: number;
  maxTopLevel?: number;
  componentCount?: number;
  maxComponents?: number;
  textLength?: number;
  maxTextLength?: number;
}
export interface V2LintOptions {
  maxComponents?: number;
  maxTopLevel?: number;
  maxTextLength?: number;
  warnNearTextLimit?: number;
  strictGameMode?: boolean;
  strict?: boolean;
}
export interface V2LintStats {
  componentCount: number;
  topLevelCount: number;
  textLength: number;
  customIdCount: number;
  animatedEmojiCount: number;
  hasOverflowMenu: boolean;
  hasCollapsible: boolean;
}
export interface V2LintResult {
  ok: boolean;
  valid: boolean;
  issues: V2LintIssue[];
  errors: V2LintIssue[];
  warnings: V2LintIssue[];
  stats: V2LintStats;
}
const ANIMATED_EMOJI_REGEX = /<a:[a-zA-Z0-9_~]+:\d{15,22}>/g;
const STRIP_MARKDOWN_AND_WHITESPACE_REGEX = /[#>*_`~\-\s|]/g;
const SELECT_TYPES = new Set([3, 5, 6, 7, 8]);

function normalizeInputComponents(target: any) {
  if (!target) return [];
  if (typeof target.toJSON === "function") {
    try {
      const json = target.toJSON({ validate: false });
      return Array.isArray(json) ? json : [json];
    } catch {
      const json = target.toJSON();
      return Array.isArray(json) ? json : [json];
    }
  }
  if (Array.isArray(target.components)) {
    return target.components.map((c: any) => (typeof c?.toJSON === "function" ? c.toJSON() : c));
  }
  if (Array.isArray(target)) {
    return target.map((c: any) => (typeof c?.toJSON === "function" ? c.toJSON() : c));
  }
  return [target];
}

/**
 * Performs static diagnostics on Components V2 trees aligned with the official Discord Component Reference:
 * - Component count <= 40 and top-level count <= 10 (CollapsibleItem & OverflowMenuGroup wrappers excluded)
 * - TextDisplay total characters <= 4,000 (warns near 3,950), including text inside Collapsibles
 * - Duplicate, empty, or >100-char custom_id detection
 * - ActionRow composition rules (no mixing selects with buttons/overflow menus, max 5 combined)
 * - OverflowMenu (type 25) rules: 1-8 groups, max 8 total items, `groups[].components`, no `custom_id`/`disabled` on 25, labels <= 80, URLs <= 512
 * - Collapsible (type 24) rules: 1-10 items, plain-text labels/descriptions <= 100, non-empty item components, no nested Collapsible/Container
 * - Game Mode 10 FPS check (animated-emoji-only controls/text without fallback text)
 */
function lintComponents(target: unknown, options: V2LintOptions = {}): V2LintResult {
  const maxComponents = options.maxComponents ?? helpers_js_1.MAX_V2_COMPONENTS;
  const maxTopLevel = options.maxTopLevel ?? helpers_js_1.MAX_V2_TOP_LEVEL_COMPONENTS;
  const maxTextLength = options.maxTextLength ?? helpers_js_1.MAX_V2_TEXT_LENGTH;
  const warnNearTextLimit = options.warnNearTextLimit ?? helpers_js_1.SAFE_V2_TEXT_LENGTH;
  const strictGameMode = Boolean(options.strictGameMode);
  const strict = Boolean(options.strict);

  const tree = normalizeInputComponents(target);
  const issues: V2LintIssue[] = [];
  const seenCustomIds = new Map<string, string>();

  let animatedEmojiCount = 0;
  let hasOverflowMenu = false;
  let hasCollapsible = false;

  const pushIssue = (severity: any, code: any, message: any, extra: any = {}) => {
    issues.push({ severity, code, message, ...extra });
  };

  const checkCustomId = (customId: any, path: any) => {
    if (typeof customId !== "string" || customId.trim().length === 0) {
      pushIssue("error", "EMPTY_CUSTOM_ID", `Interactive component at ${path} has an empty custom_id.`, { path });
      return;
    }
    if (customId.length > 100) {
      pushIssue(
        "error",
        "CUSTOM_ID_TOO_LONG",
        `custom_id "${customId.slice(0, 24)}..." exceeds Discord's 100-char limit (${customId.length}).`,
        { path, customId, length: customId.length }
      );
    }
    const prevPath = seenCustomIds.get(customId);
    if (prevPath) {
      pushIssue(
        "error",
        "DUPLICATE_CUSTOM_ID",
        `Duplicate custom_id "${customId}" at ${path} (already used at ${prevPath}).`,
        { path, customId, previousPath: prevPath }
      );
    } else {
      seenCustomIds.set(customId, path);
    }
  };

  const checkGameModeControl = (label: any, emoji: any, path: any) => {
    if (emoji && emoji.animated === true) {
      animatedEmojiCount += 1;
      if (!label || String(label).trim().length === 0) {
        pushIssue(
          strictGameMode ? "error" : "warning",
          "ANIMATED_EMOJI_ONLY_CONTROL",
          `Control at ${path} relies solely on an animated emoji without a text label (freezes at 10 FPS in Discord Game Mode).`,
          { path }
        );
      }
    }
  };

  const walkNode = (node: any, path: any, context: any = { insideCollapsible: false }) => {
    if (!node || typeof node !== "object") return;
    const type = node.type;

    if (type === (discord_js_1.ComponentType?.ActionRow ?? 1)) {
      const children = Array.isArray(node.components) ? node.components : [];
      const hasSelect = children.some((c: any) => SELECT_TYPES.has(c?.type));
      const hasButtonOrOverflow = children.some((c: any) => c?.type === 2 || c?.type === helpers_js_1.OVERFLOW_MENU_TYPE);

      if (hasSelect && (hasButtonOrOverflow || children.length > 1)) {
        pushIssue(
          "error",
          "ACTION_ROW_INVALID",
          `ActionRow at ${path} cannot mix a select menu with other components or have more than 1 select.`,
          { path }
        );
      } else if (hasButtonOrOverflow && children.length > 5) {
        pushIssue(
          "error",
          "ACTION_ROW_INVALID",
          `ActionRow at ${path} exceeds 5 combined Buttons and OverflowMenus (${children.length}).`,
          { path }
        );
      }

      children.forEach((child: any, idx: any) => walkNode(child, `${path}.components[${idx}]`, context));
      return;
    }

    if (type === (discord_js_1.ComponentType?.TextDisplay ?? 10) && typeof node.content === "string") {
      const matches = node.content.match(ANIMATED_EMOJI_REGEX);
      if (matches && matches.length > 0) {
        animatedEmojiCount += matches.length;
        const withoutAnimated = node.content.replace(ANIMATED_EMOJI_REGEX, "");
        const remaining = withoutAnimated.replace(STRIP_MARKDOWN_AND_WHITESPACE_REGEX, "");
        if (remaining.length === 0) {
          pushIssue(
            strictGameMode ? "error" : "warning",
            "ANIMATED_EMOJI_ONLY_TEXT",
            `TextDisplay at ${path} contains only animated emoji(s) without fallback text (freezes in Discord Game Mode).`,
            { path }
          );
        }
      }
      return;
    }

    if (type === (discord_js_1.ComponentType?.Button ?? 2)) {
      const isLink = node.style === discord_js_1.ButtonStyle.Link || node.style === 5;
      const isPremium = node.style === discord_js_1.ButtonStyle.Premium || node.style === 6;
      if (!isLink && !isPremium) {
        checkCustomId(node.custom_id, path);
      }
      if (typeof node.label === "string" && node.label.length > 80) {
        pushIssue(
          "error",
          "BUTTON_LABEL_TOO_LONG",
          `Button label at ${path} exceeds Discord's 80-char limit (${node.label.length}).`,
          { path, length: node.label.length }
        );
      }
      if (isLink && typeof node.url === "string" && node.url.length > 512) {
        pushIssue(
          "error",
          "URL_TOO_LONG",
          `Button URL at ${path} exceeds Discord's 512-char limit (${node.url.length}).`,
          { path, length: node.url.length }
        );
      }
      checkGameModeControl(node.label, node.emoji, path);
      return;
    }

    if (SELECT_TYPES.has(type)) {
      checkCustomId(node.custom_id, path);
      if (type === 3 && Array.isArray(node.options)) {
        node.options.forEach((opt: any, idx: any) => {
          checkGameModeControl(opt?.label, opt?.emoji, `${path}.options[${idx}]`);
        });
      }
      return;
    }

    if (type === helpers_js_1.COLLAPSIBLE_TYPE) {
      hasCollapsible = true;
      if (context.insideCollapsible) {
        pushIssue(
          "error",
          "COLLAPSIBLE_NESTED_FORBIDDEN",
          `Collapsible at ${path} cannot be placed inside another Collapsible.`,
          { path }
        );
        return;
      }

      const items = Array.isArray(node.items) ? node.items : [];
      if (items.length === 0) {
        pushIssue("error", "COLLAPSIBLE_EMPTY", `Collapsible at ${path} requires at least 1 item.`, { path });
      } else if (items.length > 10) {
        pushIssue(
          "error",
          "COLLAPSIBLE_TOO_MANY_ITEMS",
          `Collapsible at ${path} has ${items.length} items (maximum 10).`,
          { path, totalItems: items.length }
        );
      }

      items.forEach((item: any, idx: any) => {
        const itemPath = `${path}.items[${idx}]`;
        if (typeof item?.label !== "string" || item.label.trim().length === 0) {
          pushIssue("error", "COLLAPSIBLE_ITEM_INVALID", `Collapsible item at ${itemPath} requires a label (1-100 chars).`, {
            path: itemPath,
          });
        } else if (item.label.length > 100) {
          pushIssue(
            "error",
            "COLLAPSIBLE_ITEM_INVALID",
            `Collapsible item label at ${itemPath} exceeds 100 chars (${item.label.length}).`,
            { path: itemPath, length: item.label.length }
          );
        }
        if (typeof item?.description === "string" && item.description.length > 100) {
          pushIssue(
            "error",
            "COLLAPSIBLE_ITEM_INVALID",
            `Collapsible item description at ${itemPath} exceeds 100 chars (${item.description.length}).`,
            { path: itemPath, length: item.description.length }
          );
        }

        const innerComponents = Array.isArray(item?.components) ? item.components : [];
        if (innerComponents.length === 0) {
          pushIssue("error", "COLLAPSIBLE_ITEM_EMPTY", `Collapsible item at ${itemPath} requires at least 1 component.`, {
            path: itemPath,
          });
        }

        innerComponents.forEach((child: any, cIdx: any) => {
          const childPath = `${itemPath}.components[${cIdx}]`;
          if (child?.type === helpers_js_1.COLLAPSIBLE_TYPE || child?.type === (discord_js_1.ComponentType?.Container ?? 17)) {
            pushIssue(
              "error",
              "COLLAPSIBLE_NESTED_FORBIDDEN",
              `Collapsible item child at ${childPath} cannot be a Collapsible (24) or Container (17).`,
              { path: childPath }
            );
            return;
          }
          walkNode(child, childPath, { insideCollapsible: true });
        });
      });
      return;
    }

    if (type === helpers_js_1.OVERFLOW_MENU_TYPE) {
      hasOverflowMenu = true;
      if (node.custom_id !== undefined) {
        pushIssue(
          "error",
          "OVERFLOW_INVALID_FIELD",
          `OverflowMenu (type 25) at ${path} must not include custom_id (put custom_id on MenuActionItem entries).`,
          { path }
        );
      }
      if (node.disabled !== undefined) {
        pushIssue(
          "error",
          "OVERFLOW_INVALID_FIELD",
          `OverflowMenu (type 25) at ${path} must not include disabled (set disabled on MenuActionItem entries).`,
          { path }
        );
      }

      const groups = Array.isArray(node.groups) ? node.groups : [];
      if (groups.length > 8) {
        pushIssue(
          "error",
          "OVERFLOW_TOO_MANY_GROUPS",
          `OverflowMenu at ${path} has ${groups.length} groups (maximum 8).`,
          { path, totalItems: groups.length }
        );
      }

      let totalItems = 0;

      groups.forEach((group: any, gIdx: any) => {
        const groupPath = `${path}.groups[${gIdx}]`;
        if (typeof group?.label === "string" && group.label.length > 80) {
          pushIssue(
            "error",
            "OVERFLOW_LABEL_TOO_LONG",
            `OverflowMenu group label at ${groupPath} exceeds Discord's 80-char limit (${group.label.length}).`,
            { path: groupPath, length: group.label.length }
          );
        }

        const hasComponentsKey = Array.isArray(group?.components);
        const hasLegacyItemsKey = Array.isArray(group?.items);
        if (!hasComponentsKey && hasLegacyItemsKey) {
          pushIssue(
            "error",
            "OVERFLOW_GROUP_INVALID_KEY",
            `OverflowMenu group at ${groupPath} must use "components" instead of deprecated "items".`,
            { path: groupPath }
          );
        }

        const items = hasComponentsKey ? group.components : hasLegacyItemsKey ? group.items : [];
        if (items.length === 0) {
          pushIssue("error", "OVERFLOW_GROUP_EMPTY", `OverflowMenu group at ${groupPath} has no items.`, {
            path: groupPath,
          });
        }
        const childKey = hasComponentsKey ? "components" : "items";
        items.forEach((item: any, iIdx: any) => {
          totalItems += 1;
          walkNode(item, `${groupPath}.${childKey}[${iIdx}]`, context);
        });
      });

      if (groups.length === 0 || totalItems === 0) {
        pushIssue("error", "OVERFLOW_EMPTY", `OverflowMenu at ${path} requires at least one action item.`, { path });
      }
      if (totalItems > 8) {
        pushIssue(
          "error",
          "OVERFLOW_TOO_MANY_ITEMS",
          `OverflowMenu at ${path} has ${totalItems} items across all groups (official Discord maximum is 8).`,
          { path, totalItems }
        );
      }
      return;
    }

    if (type === helpers_js_1.MENU_ACTION_ITEM_TYPE) {
      if (node.style !== 3) {
        checkCustomId(node.custom_id, path);
      } else if (typeof node.url === "string" && node.url.length > 512) {
        pushIssue(
          "error",
          "URL_TOO_LONG",
          `MenuActionItem URL at ${path} exceeds Discord's 512-char limit (${node.url.length}).`,
          { path, length: node.url.length }
        );
      }
      if (typeof node.label === "string" && node.label.length > 80) {
        pushIssue(
          "error",
          "OVERFLOW_LABEL_TOO_LONG",
          `MenuActionItem label at ${path} exceeds Discord's 80-char limit (${node.label.length}).`,
          { path, length: node.label.length }
        );
      }
      checkGameModeControl(node.label, node.emoji, path);
      return;
    }

    if (Array.isArray(node.components)) {
      node.components.forEach((child: any, idx: any) => walkNode(child, `${path}.components[${idx}]`, context));
    }
    if (node.accessory && typeof node.accessory === "object") {
      walkNode(node.accessory, `${path}.accessory`, context);
    }
  };

  tree.forEach((node: any, idx: any) => walkNode(node, `components[${idx}]`));

  const topLevelCount = tree.length;
  const componentCount = helpers_js_1.countComponents(tree);
  const textLength = helpers_js_1.countTextLength(tree);

  if (topLevelCount > maxTopLevel) {
    pushIssue(
      "error",
      "MAX_TOP_LEVEL_EXCEEDED",
      `Top-level component count ${topLevelCount} exceeds maximum ${maxTopLevel}.`,
      { topLevelCount, maxTopLevel }
    );
  }

  if (componentCount > maxComponents) {
    pushIssue(
      "error",
      "MAX_COMPONENTS_EXCEEDED",
      `Total V2 component count ${componentCount} exceeds maximum ${maxComponents}.`,
      { componentCount, maxComponents }
    );
  }

  if (textLength > maxTextLength) {
    pushIssue(
      "error",
      "MAX_TEXT_LENGTH_EXCEEDED",
      `Total TextDisplay character count ${textLength} exceeds maximum ${maxTextLength}.`,
      { textLength, maxTextLength }
    );
  } else if (warnNearTextLimit > 0 && textLength > warnNearTextLimit) {
    pushIssue(
      "warning",
      "NEAR_TEXT_LENGTH_LIMIT",
      `Total TextDisplay character count ${textLength} is close to the ${maxTextLength}-char limit.`,
      { textLength, maxTextLength }
    );
  }

  const errors = issues.filter((issue: any) => issue.severity === "error");
  const warnings = issues.filter((issue: any) => issue.severity === "warning");
  const valid = strict ? issues.length === 0 : errors.length === 0;

  return {
    ok: valid,
    valid,
    issues,
    errors,
    warnings,
    stats: {
      componentCount,
      topLevelCount,
      textLength,
      customIdCount: seenCustomIds.size,
      animatedEmojiCount,
      hasOverflowMenu,
      hasCollapsible,
    },
  };
}

export { lintComponents };
