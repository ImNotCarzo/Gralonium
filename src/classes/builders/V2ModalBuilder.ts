import type { ChannelType, ModalBuilder, ModalSubmitInteraction } from "discord.js";
import type { AccentColorInput, EmojiInput } from "./components/helpers.js";
import * as discord_js_1 from "discord.js";
import * as helpers_js_1 from "./components/helpers.js";
export interface V2ModalLabelBase {
  id?: number;
  label: string;
  description?: string;
  customId?: string;
  custom_id?: string;
}
export interface V2ModalTextInputOptions extends V2ModalLabelBase {
  style?: "short" | "paragraph" | 1 | 2;
  placeholder?: string;
  value?: string;
  minLength?: number;
  min_length?: number;
  maxLength?: number;
  max_length?: number;
  required?: boolean;
}
export interface V2ModalChoiceOption {
  label: string;
  value?: string;
  description?: string;
  default?: boolean;
  emoji?: EmojiInput;
}
export interface V2ModalStringSelectOptions extends V2ModalLabelBase {
  options: V2ModalChoiceOption[];
  placeholder?: string;
  minValues?: number;
  min_values?: number;
  maxValues?: number;
  max_values?: number;
  required?: boolean;
}
export interface V2ModalEntitySelectOptions extends V2ModalLabelBase {
  placeholder?: string;
  defaultValues?: Array<string | { id: string; type: "user" | "role" | "channel" }>;
  default_values?: Array<{ id: string; type: "user" | "role" | "channel" }>;
  defaultUsers?: string[];
  defaultRoles?: string[];
  defaultChannels?: string[];
  channelTypes?: ChannelType[];
  channel_types?: ChannelType[];
  minValues?: number;
  min_values?: number;
  maxValues?: number;
  max_values?: number;
  required?: boolean;
}
export interface V2ModalAnySelectOptions extends V2ModalEntitySelectOptions {
  type?: "string" | "user" | "role" | "mentionable" | "channel";
  options?: V2ModalChoiceOption[];
}
export interface V2ModalFileUploadOptions extends V2ModalLabelBase {
  minValues?: number;
  min_values?: number;
  maxValues?: number;
  max_values?: number;
  fileTypes?: string[];
  file_types?: string[];
  required?: boolean;
}
export interface V2ModalRadioGroupOptions extends V2ModalLabelBase {
  options: Omit<V2ModalChoiceOption, "emoji">[];
  required?: boolean;
}
export interface V2ModalCheckboxGroupOptions extends V2ModalLabelBase {
  options: Omit<V2ModalChoiceOption, "emoji">[];
  minValues?: number;
  min_values?: number;
  maxValues?: number;
  max_values?: number;
  required?: boolean;
}
export interface V2ModalCheckboxOptions extends V2ModalLabelBase {
  default?: boolean;
}
export interface V2ModalColorPickerOptions extends V2ModalLabelBase {
  required?: boolean;
  defaultColor?: AccentColorInput;
  default?: AccentColorInput;
}
export interface V2ModalOptions {
  customId?: string;
  custom_id?: string;
  id?: string;
  title?: string;
}
function wrapLabel(config: any, child: any) {
  const labelText = config?.label !== undefined && config?.label !== null ? String(config.label).trim() : "";
  if (!labelText) {
    throw new Error("[V2ModalBuilder] Modal input components wrapped in Label (type 18) require a non-empty label (1-45 chars).");
  }
  const wrapper: any = {
    type: helpers_js_1.LABEL_TYPE,
    label: helpers_js_1.clipText(labelText, 45),
    component: child,
  };
  if (config.id !== undefined && Number.isInteger(config.id) && config.id > 0) {
    wrapper.id = config.id;
  }
  if (config.description !== undefined && config.description !== null && String(config.description).trim() !== "") {
    wrapper.description = helpers_js_1.clipText(config.description, 100);
  }
  return wrapper;
}

function normalizeDefaultValues(config: any, kind: any) {
  if (Array.isArray(config.defaultValues) && config.defaultValues.length > 0) {
    return config.defaultValues.map((entry: any) =>
      typeof entry === "string" ? { id: entry, type: kind } : entry
    );
  }
  if (Array.isArray(config.default_values) && config.default_values.length > 0) {
    return config.default_values;
  }
  const out = [];
  if (Array.isArray(config.defaultUsers)) {
    for (const id of config.defaultUsers) out.push({ id: String(id), type: "user" });
  }
  if (Array.isArray(config.defaultRoles)) {
    for (const id of config.defaultRoles) out.push({ id: String(id), type: "role" });
  }
  if (Array.isArray(config.defaultChannels)) {
    for (const id of config.defaultChannels) out.push({ id: String(id), type: "channel" });
  }
  return out.length > 0 ? out : undefined;
}

function normalizeChoiceOptions(options: any, maxCount: any, minCount: any, contextName: any) {
  if (!Array.isArray(options) || options.length < minCount || options.length > maxCount) {
    throw new RangeError(`[V2ModalBuilder] ${contextName} requires between ${minCount} and ${maxCount} options.`);
  }
  return options.map((opt: any) => {
    const label = helpers_js_1.clipText(String(opt.label ?? "").trim(), 100);
    const value = String(opt.value ?? label).slice(0, 100);
    if (!label || !value) {
      throw new Error(`[V2ModalBuilder] ${contextName} options require non-empty label and value.`);
    }
    const item: any = { label, value };
    if (opt.description !== undefined && opt.description !== null && String(opt.description).trim() !== "") {
      item.description = helpers_js_1.clipText(opt.description, 100);
    }
    if (opt.default !== undefined) {
      item.default = Boolean(opt.default);
    }
    if (opt.emoji) {
      const parsed = helpers_js_1.parseEmoji(opt.emoji);
      if (parsed) item.emoji = parsed;
    }
    return item;
  });
}

function resolveModalCustomId(config: any, prefix: any) {
  const id = config.customId ?? config.custom_id ?? config.id;
  if (typeof id === "string" && id.trim().length > 0) {
    return id.trim();
  }
  return helpers_js_1.generateCustomId(prefix);
}

/**
 * Fluent builder for modern Discord Modals using Label (18) and all official modal components:
 * TextDisplay (10), TextInput (4), String/User/Role/Mentionable/Channel Select (3,5,6,7,8),
 * FileUpload (19), RadioGroup (21), CheckboxGroup (22), Checkbox (23), and ColorPicker (28).
 */
class V2ModalBuilder {
  customId: string = "";
  title: string = "";
  components: Record<string, any>[] = [];

  constructor(options: V2ModalOptions = {}) {
    if (options && typeof options === "object") {
      if (options.customId !== undefined || options.custom_id !== undefined || options.id !== undefined) {
        this.customId = String(options.customId ?? options.custom_id ?? options.id);
      }
      if (options.title !== undefined) {
        this.title = String(options.title);
      }
    }
  }

  setCustomId(customId: string): this {
    this.customId = String(customId);
    return this;
  }

  setTitle(title: string): this {
    this.title = String(title);
    return this;
  }

  addTextDisplay(content: string | Array<string | false | null | undefined>, options: { id?: number; ignoreEmpty?: boolean } = {}): this {
    const text = Array.isArray(content)
      ? content.filter((l: any) => l !== false && l !== null && l !== undefined).join("\n")
      : String(content ?? "");
    helpers_js_1.validateTextContent(text, options);
    const node: any = { type: discord_js_1.ComponentType?.TextDisplay ?? 10, content: text };
    if (options.id !== undefined && Number.isInteger(options.id) && options.id > 0) node.id = options.id;
    this.components.push(node);
    return this;
  }

  addTextInput(config: V2ModalTextInputOptions = {} as any as any): this {
    const styleRaw = config.style;
    const style =
      styleRaw === 2 || String(styleRaw || "").toLowerCase() === "paragraph"
        ? discord_js_1.TextInputStyle?.Paragraph ?? 2
        : discord_js_1.TextInputStyle?.Short ?? 1;

    const child: any = {
      type: discord_js_1.ComponentType?.TextInput ?? 4,
      custom_id: resolveModalCustomId(config, "txt"),
      style,
    };

    if (config.placeholder !== undefined && String(config.placeholder) !== "") {
      child.placeholder = helpers_js_1.clipText(config.placeholder, 100);
    }
    if (config.value !== undefined && config.value !== null) {
      child.value = String(config.value).slice(0, 4000);
    }
    if (config.minLength !== undefined || config.min_length !== undefined) {
      child.min_length = Number(config.minLength ?? config.min_length);
    }
    if (config.maxLength !== undefined || config.max_length !== undefined) {
      child.max_length = Number(config.maxLength ?? config.max_length);
    }
    if (config.required !== undefined) {
      child.required = Boolean(config.required);
    }

    this.components.push(wrapLabel(config, child));
    return this;
  }

  addStringSelect(config: V2ModalStringSelectOptions = {} as any as any): this {
    const options = normalizeChoiceOptions(config.options, 25, 1, "StringSelect");
    const child: any = {
      type: discord_js_1.ComponentType?.StringSelect ?? 3,
      custom_id: resolveModalCustomId(config, "sel"),
      options,
    };
    if (config.placeholder) child.placeholder = helpers_js_1.clipText(config.placeholder, 150);
    if (config.minValues !== undefined || config.min_values !== undefined) {
      child.min_values = Number(config.minValues ?? config.min_values);
    }
    if (config.maxValues !== undefined || config.max_values !== undefined) {
      child.max_values = Number(config.maxValues ?? config.max_values);
    }
    if (config.required !== undefined) child.required = Boolean(config.required);
    this.components.push(wrapLabel(config, child));
    return this;
  }

  #addEntitySelect(type: any, kind: any, config: any = {}) {
    const child: any = {
      type,
      custom_id: resolveModalCustomId(config, kind),
    };
    if (config.placeholder) child.placeholder = helpers_js_1.clipText(config.placeholder, 150);
    const defaults = normalizeDefaultValues(config, kind === "mentionable" ? "user" : kind);
    if (defaults) child.default_values = defaults;
    if (type === (discord_js_1.ComponentType?.ChannelSelect ?? 8)) {
      const chTypes = config.channelTypes ?? config.channel_types;
      if (Array.isArray(chTypes) && chTypes.length > 0) {
        child.channel_types = chTypes;
      }
    }
    if (config.minValues !== undefined || config.min_values !== undefined) {
      child.min_values = Number(config.minValues ?? config.min_values);
    }
    if (config.maxValues !== undefined || config.max_values !== undefined) {
      child.max_values = Number(config.maxValues ?? config.max_values);
    }
    if (config.required !== undefined) child.required = Boolean(config.required);
    this.components.push(wrapLabel(config, child));
    return this;
  }

  addUserSelect(config: V2ModalEntitySelectOptions = {} as any as any): this {
    return this.#addEntitySelect(discord_js_1.ComponentType?.UserSelect ?? 5, "user", config as any);
  }

  addRoleSelect(config: V2ModalEntitySelectOptions = {} as any as any): this {
    return this.#addEntitySelect(discord_js_1.ComponentType?.RoleSelect ?? 6, "role", config as any);
  }

  addMentionableSelect(config: V2ModalEntitySelectOptions = {} as any as any): this {
    return this.#addEntitySelect(discord_js_1.ComponentType?.MentionableSelect ?? 7, "mentionable", config as any);
  }

  addChannelSelect(config: V2ModalEntitySelectOptions = {} as any as any): this {
    return this.#addEntitySelect(discord_js_1.ComponentType?.ChannelSelect ?? 8, "channel", config as any);
  }

  addSelect(config: V2ModalAnySelectOptions = {} as any as any): this {
    const type = String(config.type || "string").toLowerCase();
    switch (type) {
      case "user":
        return this.addUserSelect(config);
      case "role":
        return this.addRoleSelect(config);
      case "mentionable":
        return this.addMentionableSelect(config);
      case "channel":
        return this.addChannelSelect(config);
      case "string":
      default:
        return this.addStringSelect(config as any);
    }
  }

  addFileUpload(config: V2ModalFileUploadOptions = {} as any as any): this {
    const minValues = config.minValues ?? config.min_values;
    const maxValues = config.maxValues ?? config.max_values;
    const fileTypes = config.fileTypes ?? config.file_types;

    if (minValues !== undefined && (minValues < 0 || minValues > 10)) {
      throw new RangeError("[V2ModalBuilder] FileUpload minValues must be between 0 and 10.");
    }
    if (maxValues !== undefined && (maxValues < 1 || maxValues > 10)) {
      throw new RangeError("[V2ModalBuilder] FileUpload maxValues must be between 1 and 10.");
    }
    if (Array.isArray(fileTypes) && fileTypes.length > 10) {
      throw new RangeError("[V2ModalBuilder] FileUpload fileTypes cannot exceed 10 entries.");
    }

    const child: any = {
      type: helpers_js_1.FILE_UPLOAD_TYPE,
      custom_id: resolveModalCustomId(config, "upload"),
    };
    if (minValues !== undefined) child.min_values = Number(minValues);
    if (maxValues !== undefined) child.max_values = Number(maxValues);
    if (config.required !== undefined) child.required = Boolean(config.required);
    if (Array.isArray(fileTypes) && fileTypes.length > 0) {
      child.file_types = fileTypes.map(String);
    }
    this.components.push(wrapLabel(config, child));
    return this;
  }

  addRadioGroup(config: V2ModalRadioGroupOptions = {} as any as any): this {
    const options = normalizeChoiceOptions(config.options, 10, 2, "RadioGroup").map(({ emoji, ...rest }: any) => rest);
    const child: any = {
      type: helpers_js_1.RADIO_GROUP_TYPE,
      custom_id: resolveModalCustomId(config, "radio"),
      options,
    };
    if (config.required !== undefined) child.required = Boolean(config.required);
    this.components.push(wrapLabel(config, child));
    return this;
  }

  addCheckboxGroup(config: V2ModalCheckboxGroupOptions = {} as any as any): this {
    const options = normalizeChoiceOptions(config.options, 10, 1, "CheckboxGroup").map(({ emoji, ...rest }: any) => rest);
    const minValues = config.minValues ?? config.min_values;
    const maxValues = config.maxValues ?? config.max_values;
    const child: any = {
      type: helpers_js_1.CHECKBOX_GROUP_TYPE,
      custom_id: resolveModalCustomId(config, "cbg"),
      options,
    };
    if (minValues !== undefined) child.min_values = Number(minValues);
    if (maxValues !== undefined) child.max_values = Number(maxValues);
    if (config.required !== undefined) child.required = Boolean(config.required);
    this.components.push(wrapLabel(config, child));
    return this;
  }

  addCheckbox(config: V2ModalCheckboxOptions = {} as any as any): this {
    const child: any = {
      type: helpers_js_1.CHECKBOX_TYPE,
      custom_id: resolveModalCustomId(config, "cb"),
    };
    if (config.default !== undefined) child.default = Boolean(config.default);
    this.components.push(wrapLabel(config, child));
    return this;
  }

  addColorPicker(config: V2ModalColorPickerOptions = {} as any as any): this {
    const child: any = {
      type: helpers_js_1.COLOR_PICKER_TYPE,
      custom_id: resolveModalCustomId(config, "color"),
    };
    if (config.required !== undefined) child.required = Boolean(config.required);
    const colorInput = config.defaultColor !== undefined ? config.defaultColor : config.default;
    if (colorInput !== undefined && colorInput !== null) {
      const resolved = helpers_js_1.resolveAccentColor(colorInput);
      if (resolved !== null) child.default = resolved;
    }
    this.components.push(wrapLabel(config, child));
    return this;
  }

  toJSON(): { custom_id: string; title: string; components: Record<string, any>[] } {
    if (!this.customId || !this.customId.trim()) {
      throw new Error("[V2ModalBuilder] customId is required.");
    }
    if (!this.title || !this.title.trim()) {
      throw new Error("[V2ModalBuilder] title is required.");
    }
    return {
      custom_id: this.customId.trim().slice(0, 100),
      title: helpers_js_1.clipText(this.title, 45),
      components: [...this.components],
    };
  }

  build(): ModalBuilder | V2ModalBuilder {
    const json = this.toJSON();
    if (typeof discord_js_1.ModalBuilder === "function" && typeof discord_js_1.ColorPickerBuilder === "function") {
      try {
        return new (discord_js_1 as any).ModalBuilder(json);
      } catch {
        return this;
      }
    }
    return this;
  }

  /**
   * Extracts a flat `customId -> value` record from a Discord ModalSubmitInteraction
   * across all modern modal component types (TextInput, Selects, FileUpload, RadioGroup,
   * CheckboxGroup, Checkbox, and ColorPicker).
   */
  static extractFields(interaction: ModalSubmitInteraction | Record<string, any>): Record<string, any> {
    const result: any = {};
    if (!interaction || typeof interaction !== "object") return result;

    const visit = (node: any) => {
      if (!node || typeof node !== "object") return;
      const customId = node.customId ?? node.custom_id;
      const type = node.type;

      if (type === helpers_js_1.LABEL_TYPE && node.component) {
        visit(node.component);
        return;
      }
      if (Array.isArray(node.components)) {
        for (const child of node.components) visit(child);
        return;
      }

      if (!customId) return;

      if (type === 4 || type === helpers_js_1.RADIO_GROUP_TYPE || type === helpers_js_1.CHECKBOX_TYPE || type === helpers_js_1.COLOR_PICKER_TYPE) {
        result[customId] = node.value ?? null;
      } else if ([3, 5, 6, 7, 8, helpers_js_1.FILE_UPLOAD_TYPE, helpers_js_1.CHECKBOX_GROUP_TYPE].includes(type)) {
        result[customId] = Array.isArray(node.values) ? node.values : [];
      } else if ("values" in node && Array.isArray(node.values)) {
        result[customId] = node.values;
      } else if ("value" in node) {
        result[customId] = node.value ?? null;
      }
    };

    const interactionData: any = interaction;
    const topComponents = interactionData.components ?? interactionData.data?.components ?? [];
    if (Array.isArray(topComponents)) {
      for (const comp of topComponents) visit(comp);
    }

    if (interaction.fields?.fields && typeof interaction.fields.fields.values === "function") {
      for (const field of interaction.fields.fields.values()) {
        visit(field);
      }
    }

    return result;
  }
}

export { V2ModalBuilder };
