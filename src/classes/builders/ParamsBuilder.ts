import { ApplicationCommandOptionType, ChannelType } from "discord.js";
import type { LocalizationMap } from "./CommandBuilder.js";
import * as discord_js_1 from "discord.js";
import * as CommandBuilder_js_1 from "./CommandBuilder.js";
export interface ParamChoice<V = string | number> {
  name: string;
  value: V;
  name_localizations?: LocalizationMap;
  nameLocalizations?: LocalizationMap;
}
export interface BaseParam {
  /** The name for this parameter. */
  name: string;
  /** The description for this parameter. */
  description: string;
  /** Mark this param as required or not. */
  required?: boolean;
  /** Localized option names. */
  name_localizations?: LocalizationMap;
  nameLocalizations?: LocalizationMap;
  /** Localized option descriptions. */
  description_localizations?: LocalizationMap;
  descriptionLocalizations?: LocalizationMap;
  /** Parameter type. (if needed) */
  type?: ApplicationCommandOptionType;
  /** Parameter default value. */
  value?: any;
  /** Mostly to be used for string. Return all arguments after this parameter (including this one) */
  ellipsis?: boolean;
}
export interface StringParam extends BaseParam {
  /** String choices. */
  choices?: ParamChoice<string>[];
  /** Maximum string length. */
  max_length?: number;
  maxLength?: number;
  /** Minimum string length. */
  min_length?: number;
  minLength?: number;
  /** Mark this command as autocomplete. */
  autocomplete?: boolean;
}
export interface NumberParam extends BaseParam {
  /** Maximum number value. */
  max_value?: number;
  maxValue?: number;
  /** Minimum number value. */
  min_value?: number;
  minValue?: number;
  /** Number choices. */
  choices?: ParamChoice<number | string>[];
  autocomplete?: boolean;
}
export interface IntegerParam extends BaseParam {
  /** Maximum integer value. */
  max_value?: number;
  maxValue?: number;
  /** Minimum integer value. */
  min_value?: number;
  minValue?: number;
  /** Integer choices. */
  choices?: ParamChoice<number | string>[];
  autocomplete?: boolean;
}
export interface ChannelParam extends BaseParam {
  /** An array of allowed channel types. */
  channel_types?: ChannelType[];
  channelTypes?: ChannelType[];
}
export type MentionableParam = BaseParam;
// Mapeo de propiedades camelCase aceptadas hacia las claves snake_case de Discord.
const CAMEL_TO_SNAKE_KEYS = [
  ["minLength", "min_length"],
  ["maxLength", "max_length"],
  ["minValue", "min_value"],
  ["maxValue", "max_value"],
  ["channelTypes", "channel_types"],
];

const INTERNAL_RUNTIME_KEYS = new Set([
  "ellipsis",
  "value",
  ...CAMEL_TO_SNAKE_KEYS.map(([camel]: any) => camel),
  "nameLocalizations",
  "descriptionLocalizations",
]);

function normalizeChoices(choices: any) {
  if (!Array.isArray(choices)) return undefined;
  return choices.map((choice: any) => {
    const out: { name: string; value: any; name_localizations?: Record<string, string> } = {
      name: String(choice.name),
      value: choice.value,
    };
    const nameLocs = CommandBuilder_js_1.normalizeNameLocalizations(
      choice.name_localizations ?? choice.nameLocalizations
    );
    if (nameLocs) {
      out.name_localizations = nameLocs;
    }
    return out;
  });
}

class ParamsBuilder {
  params: BaseParam[] = [];
  quoted: boolean = true;

  setQuoted(value: boolean): ParamsBuilder {
    this.quoted = value;
    return this;
  }

  #normalizeParam(param: any, type: any) {
    const normalized = { ...param, type };

    if (normalized.description !== undefined) {
      normalized.description = String(normalized.description ?? "...").slice(0, 100);
    }

    for (const [camelKey, snakeKey] of CAMEL_TO_SNAKE_KEYS) {
      if (normalized[snakeKey] === undefined && normalized[camelKey] !== undefined) {
        normalized[snakeKey] = normalized[camelKey];
      }
      delete normalized[camelKey];
    }

    const nameLocs = CommandBuilder_js_1.normalizeNameLocalizations(
      normalized.name_localizations ?? normalized.nameLocalizations
    );
    if (nameLocs) {
      normalized.name_localizations = nameLocs;
    } else {
      delete normalized.name_localizations;
    }

    const descLocs = CommandBuilder_js_1.normalizeDescriptionLocalizations(
      normalized.description_localizations ?? normalized.descriptionLocalizations
    );
    if (descLocs) {
      normalized.description_localizations = descLocs;
    } else {
      delete normalized.description_localizations;
    }

    delete normalized.nameLocalizations;
    delete normalized.descriptionLocalizations;

    if (normalized.choices !== undefined) {
      normalized.choices = normalizeChoices(normalized.choices);
    }

    return normalized;
  }

  addString(param: StringParam): ParamsBuilder {
    this.params.push(this.#normalizeParam(param, discord_js_1.ApplicationCommandOptionType.String));
    return this;
  }

  addNumber(param: NumberParam): ParamsBuilder {
    this.params.push(this.#normalizeParam(param, discord_js_1.ApplicationCommandOptionType.Number));
    return this;
  }

  addInteger(param: IntegerParam): ParamsBuilder {
    this.params.push(this.#normalizeParam(param, discord_js_1.ApplicationCommandOptionType.Integer));
    return this;
  }

  addBoolean(param: BaseParam): ParamsBuilder {
    this.params.push(this.#normalizeParam(param, discord_js_1.ApplicationCommandOptionType.Boolean));
    return this;
  }

  addMember(param: BaseParam): ParamsBuilder {
    this.params.push(this.#normalizeParam(param, discord_js_1.ApplicationCommandOptionType.User));
    return this;
  }

  addUser(param: BaseParam): ParamsBuilder {
    return this.addMember(param);
  }

  addChannel(param: ChannelParam): ParamsBuilder {
    this.params.push(this.#normalizeParam(param, discord_js_1.ApplicationCommandOptionType.Channel));
    return this;
  }

  addRole(param: BaseParam): ParamsBuilder {
    this.params.push(this.#normalizeParam(param, discord_js_1.ApplicationCommandOptionType.Role));
    return this;
  }

  addAttachment(param: BaseParam): ParamsBuilder {
    this.params.push(this.#normalizeParam(param, discord_js_1.ApplicationCommandOptionType.Attachment));
    return this;
  }

  addMentionable(param: MentionableParam): ParamsBuilder {
    this.params.push(this.#normalizeParam(param, discord_js_1.ApplicationCommandOptionType.Mentionable));
    return this;
  }

  /**
   * Serializes options cleanly for Discord ApplicationCommand registration,
   * omitting prefix-only runtime fields such as `ellipsis` and `value`.
   */
  toJSON(): Record<string, any>[] {
    return this.params.map((param: any) => {
      const json: Record<string, any> = {};
      for (const [key, val] of Object.entries(param)) {
        if (INTERNAL_RUNTIME_KEYS.has(key) || val === undefined) continue;
        json[key] = val;
      }
      return json;
    });
  }
}

export { ParamsBuilder };
