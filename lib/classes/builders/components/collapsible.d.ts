import type { ComponentsV2Builder } from "../ComponentsV2Builder.js";
export interface V2CollapsibleItemOptions {
    label?: string;
    description?: string;
    expanded?: boolean;
    content?: string;
    components?: Array<any>;
    render?: (builder: ComponentsV2Builder) => unknown;
}
export interface V2CollapsibleOptions {
    id?: number;
    items?: Array<V2CollapsibleItemBuilder | any | false | null | undefined>;
    subBuilderFactory?: () => ComponentsV2Builder;
    onFiles?: (files: any[]) => void;
}
export type V2APICollapsibleItem = {
    label: string;
    description?: string;
    expanded?: boolean;
    components: Record<string, any>[];
};
export type V2APICollapsible = {
    type: 24;
    id?: number;
    items: V2APICollapsibleItem[];
};
declare const COLLAPSIBLE_TYPE = 24;
declare const MAX_COLLAPSIBLE_ITEMS = 10;
declare const MAX_COLLAPSIBLE_LABEL_LENGTH = 100;
/**
 * Fluent builder for an item inside a Discord Components V2 Collapsible (`type: 24`).
 */
declare class V2CollapsibleItemBuilder {
    label?: string;
    description?: string;
    expanded?: boolean;
    components: any[];
    constructor(options?: any);
    setLabel(label: string): this;
    setDescription(description?: string): this;
    setExpanded(expanded?: boolean): this;
    addComponents(...components: any[]): this;
    toJSON(options?: {
        validate?: boolean;
    }): V2APICollapsibleItem;
}
/**
 * Fluent builder for Discord Components V2 Collapsible (`type: 24`, 1-10 items).
 * Prefixed with `V2` to avoid colliding with `discord.js@14.29.0`'s `CollapsibleBuilder`.
 */
declare class V2CollapsibleBuilder {
    #private;
    id?: number;
    items: V2CollapsibleItemBuilder[];
    static from(input: V2CollapsibleBuilder | any, options?: Omit<V2CollapsibleOptions, "items" | "id">): V2CollapsibleBuilder;
    constructor(options?: any);
    setId(id?: number): this;
    addItem(labelOrConfig: any, contentOrCallback?: string | Array<string | any> | ((builder: ComponentsV2Builder) => unknown), options?: {
        description?: string;
        expanded?: boolean;
    }): this;
    addItems(items: Array<V2CollapsibleItemBuilder | any | false | null | undefined>): this;
    toJSON(options?: {
        validate?: boolean;
    }): V2APICollapsible;
    /**
     * Returns a native `discord.js@14.29.0` `CollapsibleBuilder` when supported,
     * or a JSON-encodable wrapper on older `discord.js` versions.
     */
    toNativeBuilder(options?: {
        validate?: boolean;
    }): any;
}
/**
 * Fluent proxy returned by `ComponentsV2Builder#addCollapsible()` with no arguments.
 */
declare class CollapsibleProxy {
    #private;
    constructor(parent: ComponentsV2Builder, collapsible: V2CollapsibleBuilder);
    setId(id?: number): this;
    addItem(labelOrConfig: any, contentOrCallback?: string | Array<string | any> | ((builder: ComponentsV2Builder) => unknown), options?: {
        description?: string;
        expanded?: boolean;
    }): this;
    addItems(items: Array<V2CollapsibleItemBuilder | any | false | null | undefined>): this;
    toBuilder(): V2CollapsibleBuilder;
    toNativeBuilder(options?: {
        validate?: boolean;
    }): any;
    toJSON(options?: {
        validate?: boolean;
    }): V2APICollapsible;
    end(): ComponentsV2Builder;
}
export { COLLAPSIBLE_TYPE, MAX_COLLAPSIBLE_ITEMS, MAX_COLLAPSIBLE_LABEL_LENGTH, V2CollapsibleItemBuilder, V2CollapsibleBuilder, CollapsibleProxy };
