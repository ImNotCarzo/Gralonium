import type { APICollapsibleComponent, APICollapsibleItem } from "discord.js";
import type { ComponentsV2Builder } from "../ComponentsV2Builder.js";
import * as discord_js_1 from "discord.js";
import * as helpers_js_1 from "./helpers.js";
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
const COLLAPSIBLE_TYPE = helpers_js_1.COLLAPSIBLE_TYPE;

const MAX_COLLAPSIBLE_ITEMS = 10;

const MAX_COLLAPSIBLE_LABEL_LENGTH = 100;

function toPlain(comp: any) {
  if (!comp || typeof comp !== "object") return comp;
  if (typeof comp.toJSON === "function") return comp.toJSON();
  return comp;
}

/**
 * Fluent builder for an item inside a Discord Components V2 Collapsible (`type: 24`).
 */
class V2CollapsibleItemBuilder {
  label?: string;
  description?: string;
  expanded?: boolean;
  components: any[] = [];

  constructor(options: V2CollapsibleItemOptions | { toJSON(): Partial<APICollapsibleItem> } = {}) {
    if (options && typeof options === "object") {
      const source = typeof options.toJSON === "function" ? options.toJSON() : options;
      if (source.label !== undefined) this.label = source.label;
      if (source.description !== undefined) this.description = source.description;
      if (source.expanded !== undefined) this.expanded = Boolean(source.expanded);
      if (source.content !== undefined && source.content !== null && String(source.content).trim() !== "") {
        this.components.push(new discord_js_1.TextDisplayBuilder().setContent(String(source.content)));
      }
      if (Array.isArray(source.components)) {
        this.addComponents(source.components);
      }
    }
  }

  setLabel(label: string): this {
    this.label = label;
    return this;
  }

  setDescription(description?: string): this {
    this.description = description;
    return this;
  }

  setExpanded(expanded: boolean = true): this {
    this.expanded = Boolean(expanded);
    return this;
  }

  addComponents(...components?: any[]): this {
    for (const comp of components.flat()) {
      if (!comp) continue;
      if (typeof comp === "string") {
        if (comp.trim().length > 0) {
          this.components.push(new discord_js_1.TextDisplayBuilder().setContent(comp));
        }
        continue;
      }
      const rawType = (comp?.data ?? comp)?.type;
      if (rawType === COLLAPSIBLE_TYPE || comp instanceof V2CollapsibleBuilder) {
        throw new RangeError("[V2CollapsibleBuilder] A Collapsible item cannot contain another Collapsible.");
      }
      if (rawType === (discord_js_1.ComponentType?.Container ?? 17)) {
        throw new RangeError("[V2CollapsibleBuilder] A Collapsible item cannot contain a Container.");
      }
      this.components.push(comp);
    }
    return this;
  }

  toJSON(options: { validate?: boolean } = {}): V2APICollapsibleItem {
    const validate = options?.validate !== false;
    const rawLabel = this.label !== undefined && this.label !== null ? String(this.label).trim() : "";

    if (validate && !rawLabel) {
      throw new Error("[V2CollapsibleBuilder] Collapsible item requires a non-empty plain-text label (1-100 chars).");
    }

    const serialized = this.components.map((comp: any) => {
      if (comp && typeof comp.toJSON === "function") {
        try {
          return comp.toJSON({ validate });
        } catch {
          return comp.toJSON();
        }
      }
      return toPlain(comp);
    });

    if (validate) {
      if (serialized.length === 0) {
        throw new Error("[V2CollapsibleBuilder] Collapsible item requires at least 1 child component.");
      }
      for (const child of serialized) {
        if (child?.type === COLLAPSIBLE_TYPE) {
          throw new RangeError("[V2CollapsibleBuilder] A Collapsible item cannot contain another Collapsible.");
        }
        if (child?.type === (discord_js_1.ComponentType?.Container ?? 17)) {
          throw new RangeError("[V2CollapsibleBuilder] A Collapsible item cannot contain a Container.");
        }
      }
    }

    const payload = {
      label: helpers_js_1.clipText(rawLabel || "", MAX_COLLAPSIBLE_LABEL_LENGTH),
      components: serialized,
    };

    if (this.description !== undefined && this.description !== null && String(this.description).trim() !== "") {
      payload.description = helpers_js_1.clipText(this.description, MAX_COLLAPSIBLE_LABEL_LENGTH);
    }
    if (this.expanded !== undefined) {
      payload.expanded = Boolean(this.expanded);
    }

    return payload;
  }
}

/**
 * Fluent builder for Discord Components V2 Collapsible (`type: 24`, 1-10 items).
 * Prefixed with `V2` to avoid colliding with `discord.js@14.29.0`'s `CollapsibleBuilder`.
 */
class V2CollapsibleBuilder {
  id?: number;
  items: V2CollapsibleItemBuilder[] = [];
  #subBuilderFactory;
  #onFiles;

  static from(input: V2CollapsibleBuilder | V2CollapsibleOptions | { toJSON(): APICollapsibleComponent }, options: Omit<V2CollapsibleOptions, "items" | "id"> = {}): V2CollapsibleBuilder {
    if (input instanceof V2CollapsibleBuilder) return input;
    if (!input) return new V2CollapsibleBuilder(options);
    const raw = typeof input.toJSON === "function" ? input.toJSON() : input;
    return new V2CollapsibleBuilder({ ...options, ...raw });
  }

  constructor(options: V2CollapsibleOptions | { toJSON(): Partial<APICollapsibleComponent> } = {}) {
    this.#subBuilderFactory = typeof options?.subBuilderFactory === "function" ? options.subBuilderFactory : null;
    this.#onFiles = typeof options?.onFiles === "function" ? options.onFiles : null;

    if (options && typeof options === "object") {
      if (options.id !== undefined) {
        this.id = options.id;
      }
      if (Array.isArray(options.items)) {
        this.addItems(options.items);
      }
    }
  }

  setId(id?: number): this {
    this.id = id;
    return this;
  }

  #createSubBuilder() {
    if (this.#subBuilderFactory) {
      return this.#subBuilderFactory();
    }
    const { ComponentsV2Builder } = require("../ComponentsV2Builder.js");
    const sub = new ComponentsV2Builder({ safeMentions: true });
    sub.outside();
    return sub;
  }

  addItem(labelOrConfig: string, contentOrCallback?: string | Array<string | any> | ((builder: ComponentsV2Builder) => unknown), options: { description?: string; expanded?: boolean } = {}): this {
    if (!labelOrConfig) return this;

    let item;
    if (labelOrConfig instanceof V2CollapsibleItemBuilder) {
      item = labelOrConfig;
    } else if (typeof labelOrConfig === "string") {
      item = new V2CollapsibleItemBuilder({
        label: labelOrConfig,
        description: options?.description,
        expanded: options?.expanded,
      });

      if (typeof contentOrCallback === "function") {
        const sub = this.#createSubBuilder();
        contentOrCallback(sub);
        const built = sub.build({ validate: false });
        item.addComponents(...built);
        if (this.#onFiles && sub.files?.length) {
          this.#onFiles(sub.files);
        }
      } else if (Array.isArray(contentOrCallback)) {
        const hasBuilders = contentOrCallback.some((entry: any) => entry && typeof entry === "object");
        if (hasBuilders) {
          item.addComponents(...contentOrCallback);
        } else {
          const text = contentOrCallback.filter((line: any) => line !== false && line !== null && line !== undefined).join("\n");
          if (text.trim().length > 0) {
            item.addComponents(new discord_js_1.TextDisplayBuilder().setContent(text));
          }
        }
      } else if (typeof contentOrCallback === "string") {
        if (contentOrCallback.trim().length > 0) {
          item.addComponents(new discord_js_1.TextDisplayBuilder().setContent(contentOrCallback));
        }
      } else if (contentOrCallback && typeof contentOrCallback === "object") {
        item.addComponents(contentOrCallback);
      }
    } else if (typeof labelOrConfig === "object") {
      item = new V2CollapsibleItemBuilder(labelOrConfig);
      if (typeof labelOrConfig.render === "function") {
        const sub = this.#createSubBuilder();
        labelOrConfig.render(sub);
        item.addComponents(...sub.build({ validate: false }));
        if (this.#onFiles && sub.files?.length) {
          this.#onFiles(sub.files);
        }
      }
    }

    if (item) {
      this.items.push(item);
    }
    return this;
  }

  addItems(items: Array<V2CollapsibleItemBuilder | V2CollapsibleItemOptions | { toJSON(): Partial<APICollapsibleItem> } | false | null | undefined>): this {
    if (!Array.isArray(items)) return this;
    for (const entry of items) {
      if (!entry) continue;
      this.addItem(entry);
    }
    return this;
  }

  toJSON(options: { validate?: boolean } = {}): V2APICollapsible {
    const validate = options?.validate !== false;
    if (validate) {
      if (this.items.length === 0) {
        throw new Error("[V2CollapsibleBuilder] Collapsible requires at least 1 item.");
      }
      if (this.items.length > MAX_COLLAPSIBLE_ITEMS) {
        throw new Error(
          `[V2CollapsibleBuilder] Collapsible cannot contain more than ${MAX_COLLAPSIBLE_ITEMS} items (got ${this.items.length}).`
        );
      }
    }

    const payload = {
      type: COLLAPSIBLE_TYPE,
      items: this.items.map((item: any) => item.toJSON({ validate })),
    };

    if (typeof this.id === "number" && Number.isInteger(this.id) && this.id > 0) {
      payload.id = this.id;
    }

    return payload;
  }

  /**
   * Returns a native `discord.js@14.29.0` `CollapsibleBuilder` when supported,
   * or a JSON-encodable wrapper on older `discord.js` versions.
   */
  toNativeBuilder(options: { validate?: boolean } = {}): any {
    const raw = this.toJSON(options);
    if (typeof discord_js_1.CollapsibleBuilder === "function") {
      try {
        return new discord_js_1.CollapsibleBuilder(raw);
      } catch {
        // Fallback to raw wrapper if inner components contain unsupported experimental structures.
      }
    }
    return {
      ...raw,
      data: raw,
      toJSON() {
        return raw;
      },
    };
  }
}

/**
 * Fluent proxy returned by `ComponentsV2Builder#addCollapsible()` with no arguments.
 */
class CollapsibleProxy {
  #parent;
  #collapsible;

  constructor(parent: ComponentsV2Builder, collapsible: V2CollapsibleBuilder) {
    this.#parent = parent;
    this.#collapsible = collapsible;
  }

  setId(id?: number): this {
    this.#collapsible.setId(id);
    return this;
  }

  addItem(labelOrConfig: string, contentOrCallback?: string | Array<string | any> | ((builder: ComponentsV2Builder) => unknown), options?: { description?: string; expanded?: boolean }): this {
    this.#collapsible.addItem(labelOrConfig, contentOrCallback, options);
    return this;
  }

  addItems(items: Array<V2CollapsibleItemBuilder | V2CollapsibleItemOptions | { toJSON(): Partial<APICollapsibleItem> } | false | null | undefined>): this {
    this.#collapsible.addItems(items);
    return this;
  }

  toBuilder(): V2CollapsibleBuilder {
    return this.#collapsible;
  }

  toNativeBuilder(options?: { validate?: boolean }): any {
    return this.#collapsible.toNativeBuilder(options);
  }

  toJSON(options?: { validate?: boolean }): V2APICollapsible {
    return this.#collapsible.toJSON(options);
  }

  end(): ComponentsV2Builder {
    return this.#parent;
  }
}

export { COLLAPSIBLE_TYPE, MAX_COLLAPSIBLE_ITEMS, MAX_COLLAPSIBLE_LABEL_LENGTH, V2CollapsibleItemBuilder, V2CollapsibleBuilder, CollapsibleProxy };
