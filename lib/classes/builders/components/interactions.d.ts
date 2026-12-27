import * as discord_js_1 from "discord.js";
import * as helpers_js_1 from "./helpers.js";
import type { V2BuilderState } from "./state.js";
import type { ButtonStyleResolvable, TopLevelV2Component, V2ButtonObjectOptions, V2OverflowRowOptions, V2RowElementInput, V2SelectMenuConfig, V2SelectOptionTuple, V2StringSelectOption } from "./types.js";
import type { ComponentsV2Builder } from "../ComponentsV2Builder.js";
import type { V2CollapsibleBuilder } from "./collapsible.js";
/**
 * Proxy for configuring a StringSelectMenuBuilder using chained `.addOption(...)`
 * and returning to the parent ComponentsV2Builder with `.end()`.
 */
export declare class SelectMenuProxy {
    #private;
    constructor(parent: any, menu: any);
    /**
     * Adds an option to the select menu.
     * Supports positional args `(label, value, description?, emoji?, isDefault?)`
     * or an option object `{ label, value, description, emoji, default }`.
     */
    addOption(labelOrOption: any, value?: string, description?: string, emoji?: helpers_js_1.EmojiInput, isDefault?: boolean): this;
    /**
     * Adds multiple options at once (objects, tuples `[label, value, description?, emoji?, default?]`, or builders).
     */
    addOptions(options: Array<V2StringSelectOption | V2SelectOptionTuple | discord_js_1.StringSelectMenuOptionBuilder | false | null | undefined>): this;
    setPlaceholder(placeholder: string): this;
    setMinValues(min: number): this;
    setMaxValues(max: number): this;
    setDisabled(disabled?: boolean): this;
    /**
     * Finishes configuring the select menu and returns to the parent ComponentsV2Builder.
     */
    end(): ComponentsV2Builder;
}
export declare function isOverflowInput(item: any): boolean;
export declare function resolveOverflowInput(builder: any, input: any, options?: any): any;
export declare function createButton(input: any, customIdArg?: any, styleArg?: any, urlArg?: any, extraArg?: any): discord_js_1.ButtonBuilder;
export declare function addButton(builder: any, state: V2BuilderState, labelOrConfig: any, customId?: string | null, style?: ButtonStyleResolvable, url?: string, extraOptions?: Partial<V2ButtonObjectOptions>): any;
export declare function addOverflowMenu(builder: any, state: V2BuilderState, menuOrCallbackOrConfig: any, options?: V2OverflowRowOptions): any;
export declare function addButtons(builder: any, state: V2BuilderState, buttons: Array<V2RowElementInput | false | null | undefined>, options?: {
    autoWrap?: boolean;
} & V2OverflowRowOptions): any;
export declare function addSelectMenu(builder: any, state: V2BuilderState, customIdOrConfig: any, placeholder?: string): any;
export declare function addSelectRow(builder: any, state: V2BuilderState, config?: V2SelectMenuConfig): any;
export declare function addUserSelectMenu(builder: any, configOrCustomId: string | Omit<V2SelectMenuConfig, "type">, options?: Omit<V2SelectMenuConfig, "type" | "customId">): any;
export declare function addRoleSelectMenu(builder: any, configOrCustomId: string | Omit<V2SelectMenuConfig, "type">, options?: Omit<V2SelectMenuConfig, "type" | "customId">): any;
export declare function addChannelSelectMenu(builder: any, configOrCustomId: string | Omit<V2SelectMenuConfig, "type">, options?: Omit<V2SelectMenuConfig, "type" | "customId">): any;
export declare function addMentionableSelectMenu(builder: any, configOrCustomId: string | Omit<V2SelectMenuConfig, "type">, options?: Omit<V2SelectMenuConfig, "type" | "customId">): any;
export declare function addComponent(builder: any, state: V2BuilderState, component: TopLevelV2Component | V2CollapsibleBuilder | {
    toJSON(): any;
}): any;
