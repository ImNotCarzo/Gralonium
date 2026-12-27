import { ButtonStyle } from "discord.js";
import * as discord_js_1 from "discord.js";
export type ButtonStyleName = "primary" | "secondary" | "success" | "danger" | "link" | "premium";
export type ButtonStyleInput = ButtonStyleName | ButtonStyle;
const STYLE_MAP = {
  primary: discord_js_1.ButtonStyle.Primary,
  secondary: discord_js_1.ButtonStyle.Secondary,
  success: discord_js_1.ButtonStyle.Success,
  danger: discord_js_1.ButtonStyle.Danger,
  link: discord_js_1.ButtonStyle.Link,
  ...(discord_js_1.ButtonStyle.Premium !== undefined ? { premium: discord_js_1.ButtonStyle.Premium } : {}),
};

let defaultButtonStyle = discord_js_1.ButtonStyle.Secondary;

function resolveStyleValue(style: any, fallback: any = defaultButtonStyle) {
  if (style === undefined || style === null) {
    return fallback;
  }
  if (typeof style === "number") {
    return style;
  }
  const mapped = (STYLE_MAP as Record<string, ButtonStyle | undefined>)[String(style).toLowerCase()];
  if (mapped === undefined) {
    return fallback;
  }
  return mapped;
}

/**
 * Sets the default fallback button style used when no explicit style is provided.
 */
function setDefaultButtonStyle(style?: ButtonStyleInput | null): ButtonStyle {
  defaultButtonStyle = resolveStyleValue(style, discord_js_1.ButtonStyle.Secondary);
  return defaultButtonStyle;
}

/**
 * Returns the current default fallback button style.
 */
function getDefaultButtonStyle(): ButtonStyle {
  return defaultButtonStyle;
}

/**
 * Maps a button style name (string) or ButtonStyle enum value to a ButtonStyle.
 * Defaults to the configured default button style (Secondary by default) if not recognized.
 */
function mapButtonStyle(style?: ButtonStyleInput | null): ButtonStyle {
  return resolveStyleValue(style, defaultButtonStyle);
}

const setDefaultStyle: typeof setDefaultButtonStyle = setDefaultButtonStyle;
const getDefaultStyle: typeof getDefaultButtonStyle = getDefaultButtonStyle;

export { setDefaultButtonStyle, setDefaultStyle, getDefaultButtonStyle, getDefaultStyle, mapButtonStyle };
