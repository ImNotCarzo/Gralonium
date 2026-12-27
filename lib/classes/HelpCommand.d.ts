import type { ColorResolvable } from "./builders/ComponentsV2Builder.js";
import type { Context } from "./Context.js";
import type { CommandHelpingObject, GroupHelpingObject, Plugin } from "./Loader.js";
import type { V2ViewThirdPartyMode } from "./views/V2View.js";
import * as discord_js_1 from "discord.js";
import { CommandBuilder } from "./builders/CommandBuilder.js";
import { ParamsBuilder } from "./builders/ParamsBuilder.js";
export interface HelpCommandLabels {
    welcomeTitle?: string;
    welcomeDescription?: string;
    notFound?: string;
    usage?: string;
    arguments?: string;
    noArguments?: string;
    subcommands?: string;
    noSubcommands?: string;
    commandsHeader?: string;
    footerSuffix?: string;
}
/** Map of locale code (e.g. `en`, `es`, `es-ES`) to its partial label overrides. */
export type HelpCommandLabelsByLocale = Record<string, HelpCommandLabels>;
/** Resolves labels for a locale; returning `undefined` falls back to the defaults. */
export type HelpCommandLabelResolver = (locale: string) => HelpCommandLabels | undefined;
/**
 * Accepted shapes for `HelpCommandOptions.labels`:
 * - a flat `HelpCommandLabels` map (legacy, applies to every locale);
 * - a map keyed by locale (`{ en: {...}, es: {...} }`);
 * - a resolver function `(locale) => labels`.
 */
export type HelpCommandLabelsInput = HelpCommandLabels | HelpCommandLabelsByLocale | HelpCommandLabelResolver;
export interface HelpCommandOptions {
    useV2?: boolean;
    color?: ColorResolvable;
    errorColor?: ColorResolvable;
    ephemeral?: boolean;
    paginated?: boolean;
    perPage?: number;
    thirdPartyMode?: V2ViewThirdPartyMode;
    closeButton?: boolean | {
        label?: string;
        style?: any;
    };
    name?: string;
    aliases?: string[];
    description?: string;
    queryDescription?: string;
    plugins?: Plugin[];
    hiddenCommands?: string[];
    filterCommand?: (command: CommandHelpingObject, ctx: Context) => boolean;
    labels?: HelpCommandLabelsInput;
    /** Locale used when the context carries no `guildLocale`/`locale`. Defaults to `"en"`. */
    defaultLocale?: string;
}
/**
 * Built-in help command supporting both classic Embed mode (default for backwards compatibility)
 * and rich Components V2 mode (`useV2: true`) with optional pagination and localized labels.
 */
declare class HelpCommand {
    #private;
    options: HelpCommandOptions;
    /** Base labels resolved with `defaultLocale` (kept for backwards compatibility). */
    labels: Required<HelpCommandLabels>;
    data: CommandBuilder;
    plugins: Plugin[];
    params: ParamsBuilder;
    constructor(options?: HelpCommandOptions);
    defaultLocale: string;
    /** Resolves the locale that applies to a context: guildLocale, then locale, then defaultLocale. */
    resolveLocale(ctx: Partial<Context> | null | undefined): string;
    /** Labels for the locale carried by `ctx` (with fallback to defaults). */
    labelsFor(ctx: Partial<Context> | null | undefined): Required<HelpCommandLabels>;
    /** Internal: computes labels for an explicit locale. */
    resolveLabelsFor(locale: string): Required<HelpCommandLabels>;
    code(ctx: Context): Promise<void>;
    sendEmpty(ctx: Context): Promise<void>;
    sendNotFound(ctx: Context): Promise<void>;
    sendCommand(ctx: Context, command: CommandHelpingObject): Promise<void>;
    sendGroup(ctx: Context, group: GroupHelpingObject): Promise<void>;
    getCommand(ctx: Context, query: string): CommandHelpingObject | null;
    getGroup(ctx: Context, query: string): GroupHelpingObject | null;
    doEmbed(ctx: Context): discord_js_1.EmbedBuilder;
    c(str: string): string;
}
export { HelpCommand };
