import type { ApplicationCommandType, ApplicationIntegrationType, InteractionContextType } from "discord.js";
import type { LocalizationMap } from "./CommandBuilder.js";
import * as discord_js_1 from "discord.js";
import * as CommandBuilder_js_1 from "./CommandBuilder.js";
export enum Interactions {
  AnyInteraction = "anyInteraction",
  Autocomplete = "autocomplete",
  Button = "button",
  ChatInput = "chatInput",
  MessageContextMenu = "messageContextMenu",
  Modal = "modalSubmit",
  MenuActionItem = "overflowMenu",
  OverflowMenu = "overflowMenu",
  UserContextMenu = "userContextMenu",
  ChannelSelectMenu = "channelSelectMenu",
  RoleSelectMenu = "roleSelectMenu",
  StringSelectMenu = "stringSelectMenu",
  UserSelectMenu = "userSelectMenu",
  MentionableSelectMenu = "mentionableSelectMenu",
}
export type InteractionMatcher = RegExp | ((key: string, interaction: any) => boolean);
export interface InteractionDataBuilder {
  name?: string;
  type: Interactions;
  description?: string;
  prefix?: string;
  match?: InteractionMatcher;
  as_command?: boolean;
  guildOnly?: boolean;
  defaultMemberPermissions?: string | bigint;
  integrationTypes?: Array<ApplicationIntegrationType | number>;
  contexts?: Array<InteractionContextType | number>;
  nameLocalizations?: LocalizationMap;
  name_localizations?: LocalizationMap;
  descriptionLocalizations?: LocalizationMap;
  description_localizations?: LocalizationMap;
}
/**
 * Builder describing an interaction handler loaded by Gralonium.
 * Supports exact `name`/`customId` matching, `prefix` / `match` routing,
 * localizations, and context-menu application command metadata.
 */
class InteractionBuilder {
  name?: string;
  type: Interactions;
  description: string;
  prefix?: string;
  match?: InteractionMatcher;
  as_command: boolean;
  guildOnly: boolean | undefined;
  defaultMemberPermissions?: string | bigint | undefined;
  integrationTypes?: Array<ApplicationIntegrationType | number>;
  contexts?: Array<InteractionContextType | number>;
  nameLocalizations?: LocalizationMap;
  descriptionLocalizations?: LocalizationMap;

  constructor(options?: InteractionDataBuilder) {
    this.name = options?.name;
    this.type = options?.type || Interactions.ChatInput;
    this.description = options?.description || "...";
    this.prefix = options?.prefix;
    this.match = options?.match;
    this.as_command = options?.as_command ?? true;
    this.guildOnly = options?.guildOnly;
    this.defaultMemberPermissions = options?.defaultMemberPermissions;
    this.integrationTypes = options?.integrationTypes;
    this.contexts = options?.contexts;
    this.nameLocalizations = CommandBuilder_js_1.normalizeNameLocalizations(
      options?.nameLocalizations ?? options?.name_localizations
    );
    this.descriptionLocalizations = CommandBuilder_js_1.normalizeDescriptionLocalizations(
      options?.descriptionLocalizations ?? options?.description_localizations
    );
  }

  setName(name: string): this {
    this.name = name;
    return this;
  }

  setDescription(description: string): this {
    this.description = description;
    return this;
  }

  /**
   * Matches any interaction key (`customId` or `commandName`) starting with `prefix`.
   */
  setPrefix(prefix: string): this {
    this.prefix = prefix;
    return this;
  }

  /**
   * Sets a RegExp or predicate `(key, interaction) => boolean` for dynamic interaction routing.
   */
  setMatcher(matcher: InteractionMatcher): this {
    this.match = matcher;
    return this;
  }

  setNameLocalizations(locales?: LocalizationMap | null): this {
    this.nameLocalizations = CommandBuilder_js_1.normalizeNameLocalizations(locales);
    return this;
  }

  setDescriptionLocalizations(locales?: LocalizationMap | null): this {
    this.descriptionLocalizations = CommandBuilder_js_1.normalizeDescriptionLocalizations(locales);
    return this;
  }

  setIntegrationTypes(...types: Array<ApplicationIntegrationType | number | Array<ApplicationIntegrationType | number>>): this {
    this.integrationTypes = types.flat();
    return this;
  }

  setContexts(...contexts: Array<InteractionContextType | number | Array<InteractionContextType | number>>): this {
    this.contexts = contexts.flat();
    return this;
  }

  setDefaultMemberPermissions(permissions: string | bigint | undefined): this {
    this.defaultMemberPermissions = permissions;
    return this;
  }

  setGuildOnly(guildOnly: boolean = true): this {
    this.guildOnly = Boolean(guildOnly);
    return this;
  }

  allowCommand(allow: boolean = true): this {
    this.as_command = Boolean(allow);
    return this;
  }

  /**
   * Returns true if this builder uses a dynamic prefix, RegExp, or predicate matcher.
   */
  hasPattern(): boolean {
    return Boolean(this.prefix || this.match);
  }

  /**
   * Evaluates whether a given interaction key (`customId` / `commandName`) matches this handler.
   */
  matches(key: string, interaction?: any): boolean {
    if (this.name !== undefined && this.name !== null && this.name !== "" && key === this.name) {
      return true;
    }
    if (this.prefix && typeof key === "string" && key.startsWith(this.prefix)) {
      return true;
    }
    if (this.match instanceof RegExp) {
      this.match.lastIndex = 0;
      return this.match.test(String(key ?? ""));
    }
    if (typeof this.match === "function") {
      return Boolean(this.match(key, interaction));
    }
    return false;
  }

  toJSON(): { name: string | undefined; description: string; default_member_permissions?: string | null; dm_permission?: boolean; prefix?: string; name_localizations?: LocalizationMap; description_localizations?: LocalizationMap; integration_types?: Array<ApplicationIntegrationType | number>; contexts?: Array<InteractionContextType | number>; } {
    return {
      name: this.name,
      description: String(this.description ?? "...").slice(0, 100),
      ...(this.defaultMemberPermissions !== undefined
        ? {
            default_member_permissions: CommandBuilder_js_1.validateDefaultMemberPermissions(
              this.defaultMemberPermissions
            ),
          }
        : {}),
      ...(typeof this.guildOnly === "boolean" ? { dm_permission: !this.guildOnly } : {}),
      ...(this.prefix !== undefined ? { prefix: this.prefix } : {}),
      ...(this.nameLocalizations ? { name_localizations: this.nameLocalizations } : {}),
      ...(this.descriptionLocalizations ? { description_localizations: this.descriptionLocalizations } : {}),
      ...(this.integrationTypes !== undefined ? { integration_types: this.integrationTypes } : {}),
      ...(this.contexts !== undefined ? { contexts: this.contexts } : {}),
    };
  }

  /**
   * Builds the Discord application command payload for context menu commands (`type: 2` / `type: 3`).
   */
  toCommandJSON(): { name: string | undefined; type: ApplicationCommandType; description?: string; default_member_permissions?: string | null; dm_permission?: boolean; name_localizations?: LocalizationMap; description_localizations?: LocalizationMap; integration_types?: Array<ApplicationIntegrationType | number>; contexts?: Array<InteractionContextType | number>; } | null {
    if (this.as_command === false) {
      return null;
    }

    const commandType =
      this.type === Interactions.UserContextMenu
        ? discord_js_1.ApplicationCommandType.User
        : this.type === Interactions.MessageContextMenu
        ? discord_js_1.ApplicationCommandType.Message
        : discord_js_1.ApplicationCommandType.ChatInput;

    const payload: { name: string | undefined; type: ApplicationCommandType; description?: string; default_member_permissions?: string | null; dm_permission?: boolean; name_localizations?: LocalizationMap; description_localizations?: LocalizationMap; integration_types?: Array<ApplicationIntegrationType | number>; contexts?: Array<InteractionContextType | number>; } = {
      name: this.name,
      type: commandType,
      ...(this.defaultMemberPermissions !== undefined
        ? {
            default_member_permissions: CommandBuilder_js_1.validateDefaultMemberPermissions(
              this.defaultMemberPermissions
            ),
          }
        : {}),
      ...(typeof this.guildOnly === "boolean" ? { dm_permission: !this.guildOnly } : {}),
      ...(this.nameLocalizations ? { name_localizations: this.nameLocalizations } : {}),
      ...(this.integrationTypes !== undefined ? { integration_types: this.integrationTypes } : {}),
      ...(this.contexts !== undefined ? { contexts: this.contexts } : {}),
    };

    if (commandType === discord_js_1.ApplicationCommandType.ChatInput) {
      payload.description = String(this.description ?? "...").slice(0, 100);
      if (this.descriptionLocalizations) {
        payload.description_localizations = this.descriptionLocalizations;
      }
    }

    return payload;
  }
}

export { InteractionBuilder };
