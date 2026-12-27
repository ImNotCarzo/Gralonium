import { ButtonStyle } from "discord.js";
export type ButtonStyleName = "primary" | "secondary" | "success" | "danger" | "link" | "premium";
export type ButtonStyleInput = ButtonStyleName | ButtonStyle;
/**
 * Sets the default fallback button style used when no explicit style is provided.
 */
declare function setDefaultButtonStyle(style?: ButtonStyleInput | null): ButtonStyle;
/**
 * Returns the current default fallback button style.
 */
declare function getDefaultButtonStyle(): ButtonStyle;
/**
 * Maps a button style name (string) or ButtonStyle enum value to a ButtonStyle.
 * Defaults to the configured default button style (Secondary by default) if not recognized.
 */
declare function mapButtonStyle(style?: ButtonStyleInput | null): ButtonStyle;
declare const setDefaultStyle: typeof setDefaultButtonStyle;
declare const getDefaultStyle: typeof getDefaultButtonStyle;
export { setDefaultButtonStyle, setDefaultStyle, getDefaultButtonStyle, getDefaultStyle, mapButtonStyle };
