import type { APICollapsibleComponent, APICollapsibleItem } from "discord.js";
import type { ComponentsV2Builder } from "../ComponentsV2Builder.js";

export declare const COLLAPSIBLE_TYPE = 24;
export declare const MAX_COLLAPSIBLE_ITEMS = 10;
export declare const MAX_COLLAPSIBLE_LABEL_LENGTH = 100;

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
  items?: Array<V2CollapsibleItemBuilder | V2CollapsibleItemOptions | { toJSON(): Partial<APICollapsibleItem> } | false | null | undefined>;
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

export declare class V2CollapsibleItemBuilder {
  label?: string;
  description?: string;
  expanded?: boolean;
  components: any[];
  constructor(options?: V2CollapsibleItemOptions | { toJSON(): Partial<APICollapsibleItem> });
  setLabel(label: string): this;
  setDescription(description?: string): this;
  setExpanded(expanded?: boolean): this;
  addComponents(...components: any[]): this;
  toJSON(options?: { validate?: boolean }): V2APICollapsibleItem;
}

export declare class V2CollapsibleBuilder {
  id?: number;
  items: V2CollapsibleItemBuilder[];
  static from(
    input: V2CollapsibleBuilder | V2CollapsibleOptions | { toJSON(): APICollapsibleComponent },
    options?: Omit<V2CollapsibleOptions, "items" | "id">
  ): V2CollapsibleBuilder;
  constructor(options?: V2CollapsibleOptions | { toJSON(): Partial<APICollapsibleComponent> });
  setId(id?: number): this;
  addItem(
    label: string,
    contentOrCallback?: string | Array<string | any> | ((builder: ComponentsV2Builder) => unknown),
    options?: { description?: string; expanded?: boolean }
  ): this;
  addItem(
    config: V2CollapsibleItemBuilder | V2CollapsibleItemOptions | { toJSON(): Partial<APICollapsibleItem> }
  ): this;
  addItems(
    items: Array<V2CollapsibleItemBuilder | V2CollapsibleItemOptions | { toJSON(): Partial<APICollapsibleItem> } | false | null | undefined>
  ): this;
  toJSON(options?: { validate?: boolean }): V2APICollapsible;
  toNativeBuilder(options?: { validate?: boolean }): any;
}

export declare class CollapsibleProxy {
  constructor(parent: ComponentsV2Builder, collapsible: V2CollapsibleBuilder);
  setId(id?: number): this;
  addItem(
    label: string,
    contentOrCallback?: string | Array<string | any> | ((builder: ComponentsV2Builder) => unknown),
    options?: { description?: string; expanded?: boolean }
  ): this;
  addItem(
    config: V2CollapsibleItemBuilder | V2CollapsibleItemOptions | { toJSON(): Partial<APICollapsibleItem> }
  ): this;
  addItems(
    items: Array<V2CollapsibleItemBuilder | V2CollapsibleItemOptions | { toJSON(): Partial<APICollapsibleItem> } | false | null | undefined>
  ): this;
  toBuilder(): V2CollapsibleBuilder;
  toNativeBuilder(options?: { validate?: boolean }): any;
  toJSON(options?: { validate?: boolean }): V2APICollapsible;
  end(): ComponentsV2Builder;
}
