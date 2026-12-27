import { APIMessageComponent, APIMessageComponentEmoji, Message, RGBTuple } from "discord.js";
export type ThumbnailSizeName = "large-responsive" | "largeresponsive" | "large_responsive" | "default" | "large" | "medium-responsive" | "mediumresponsive" | "medium_responsive" | "medium" | "small";
export type ThumbnailSizeInput = ThumbnailSizeName | 0 | 1 | 2 | 3 | 4 | number;
export type AccentColorInput = number | string | RGBTuple | null | undefined;
export type EmojiInput = string | APIMessageComponentEmoji | null | undefined;
export interface DisableComponentsOptions {
    disableButtons?: boolean;
    disableSelects?: boolean;
    disableLinks?: boolean;
    disableOverflow?: boolean;
}
declare const MAX_V2_TEXT_LENGTH = 4000;
declare const SAFE_V2_TEXT_LENGTH = 3950;
declare const MAX_V2_COMPONENTS = 40;
declare const MAX_V2_TOP_LEVEL_COMPONENTS = 10;
declare const LABEL_TYPE = 18;
declare const FILE_UPLOAD_TYPE = 19;
declare const RADIO_GROUP_TYPE = 21;
declare const CHECKBOX_GROUP_TYPE = 22;
declare const CHECKBOX_TYPE = 23;
declare const COLLAPSIBLE_TYPE = 24;
declare const OVERFLOW_MENU_TYPE = 25;
declare const MENU_ACTION_ITEM_TYPE = 26;
declare const COLOR_PICKER_TYPE = 28;
/**
 * Resolves a numeric ThumbnailSize (0..4) or friendly string name into Discord's ThumbnailSize enum integer.
 */
declare function resolveThumbnailSize(size?: ThumbnailSizeInput | "" | null): number | null;
/**
 * Validates that text content is non-empty.
 * Throws a descriptive error if validation fails.
 */
declare function validateTextContent(content: unknown, options?: {
    ignoreEmpty?: boolean;
}): boolean;
/**
 * Validates that a button row does not exceed 5 buttons.
 */
declare function validateButtonCount(count: number): void;
/**
 * Validates that a select menu does not exceed 25 options.
 */
declare function validateSelectMenuOptions(count: number): void;
/**
 * Generates a unique custom ID with an optional prefix.
 */
declare function generateCustomId(prefix?: string): string;
/**
 * Resolves a color input (hex string, RGB tuple, integer, or preset name) to a 24-bit RGB integer.
 */
declare function resolveAccentColor(color?: AccentColorInput, fallback?: AccentColorInput): number | null;
/**
 * Checks whether a URL is valid for Discord media components (http://, https://, attachment://).
 */
declare function isValidMediaUrl(url: unknown): url is string;
/**
 * Checks whether a URL is valid for Discord link buttons (http://, https://, discord://).
 */
declare function isValidLinkUrl(url: unknown): url is string;
/**
 * Parses an emoji input (unicode string, custom Discord markup `<:name:id>` / `<a:name:id>`,
 * snowflake ID, `name:id`, or `{ id, name, animated }`) into APIMessageComponentEmoji.
 */
declare function parseEmoji(emoji: EmojiInput): APIMessageComponentEmoji | null;
/**
 * Clips text to a maximum length, appending an ellipsis when truncated.
 */
declare function clipText(text: unknown, maxLen?: number, fallback?: string): string;
declare function isV2ComponentType(type: number): boolean;
/**
 * Counts total characters across all TextDisplay components in a component list.
 */
declare function countTextLength(components: unknown[]): number;
/**
 * Counts total component nodes (including nested Container, Section, ActionRow, and MediaGallery items).
 */
declare function countComponents(components: unknown[]): number;
/**
 * Recursively clones and disables buttons/selects in both V1 ActionRows and V2 Containers/Sections.
 */
declare function disableComponents(components: unknown[], options?: DisableComponentsOptions): APIMessageComponent[];
/**
 * Edits a Discord message to disable all interactive components (V1 or V2) recursively.
 */
declare function disableMessageComponents(message: Message | null | undefined, options?: DisableComponentsOptions): Promise<Message | null>;
export { MAX_V2_TEXT_LENGTH, SAFE_V2_TEXT_LENGTH, MAX_V2_COMPONENTS, MAX_V2_TOP_LEVEL_COMPONENTS, LABEL_TYPE, FILE_UPLOAD_TYPE, RADIO_GROUP_TYPE, CHECKBOX_GROUP_TYPE, CHECKBOX_TYPE, COLLAPSIBLE_TYPE, OVERFLOW_MENU_TYPE, MENU_ACTION_ITEM_TYPE, COLOR_PICKER_TYPE, resolveThumbnailSize, validateTextContent, validateButtonCount, validateSelectMenuOptions, generateCustomId, resolveAccentColor, isValidMediaUrl, isValidLinkUrl, parseEmoji, clipText, isV2ComponentType, countTextLength, countComponents, disableComponents, disableMessageComponents };
