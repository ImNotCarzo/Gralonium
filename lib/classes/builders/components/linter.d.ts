export type V2LintSeverity = "error" | "warning";
export type V2LintCode = "MAX_TOP_LEVEL_EXCEEDED" | "MAX_COMPONENTS_EXCEEDED" | "MAX_TEXT_LENGTH_EXCEEDED" | "NEAR_TEXT_LENGTH_LIMIT" | "EMPTY_CUSTOM_ID" | "CUSTOM_ID_TOO_LONG" | "DUPLICATE_CUSTOM_ID" | "ACTION_ROW_INVALID" | "BUTTON_LABEL_TOO_LONG" | "URL_TOO_LONG" | "OVERFLOW_EMPTY" | "OVERFLOW_GROUP_EMPTY" | "OVERFLOW_GROUP_INVALID_KEY" | "OVERFLOW_INVALID_FIELD" | "OVERFLOW_TOO_MANY_GROUPS" | "OVERFLOW_TOO_MANY_ITEMS" | "OVERFLOW_LABEL_TOO_LONG" | "COLLAPSIBLE_EMPTY" | "COLLAPSIBLE_TOO_MANY_ITEMS" | "COLLAPSIBLE_ITEM_INVALID" | "COLLAPSIBLE_ITEM_EMPTY" | "COLLAPSIBLE_NESTED_FORBIDDEN" | "ANIMATED_EMOJI_ONLY_CONTROL" | "ANIMATED_EMOJI_ONLY_TEXT";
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
declare function lintComponents(target: unknown, options?: V2LintOptions): V2LintResult;
export { lintComponents };
