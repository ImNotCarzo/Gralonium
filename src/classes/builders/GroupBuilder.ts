import type { ApplicationIntegrationType, InteractionContextType } from "discord.js";
import type { LocalizationMap } from "./CommandBuilder.js";
import { Command, Types } from "../Loader.js";
import * as CommandBuilder_js_1 from "./CommandBuilder.js";
type GroupBuilderOptions = {
  name: string;
  aliases?: string[];
  description?: string;
  as_slash?: boolean;
  as_prefix?: boolean;
  guildOnly?: boolean;
  defaultMemberPermissions?: string | bigint;
  userPermissions?: string[];
  botPermissions?: string[];
  guards?: Array<(ctx: any) => boolean | Promise<boolean>>;
  integrationTypes?: Array<ApplicationIntegrationType | number>;
  contexts?: Array<InteractionContextType | number>;
  nameLocalizations?: LocalizationMap;
  name_localizations?: LocalizationMap;
  descriptionLocalizations?: LocalizationMap;
  description_localizations?: LocalizationMap;
};
export {};
class GroupBuilder {
  name: string;
  aliases: string[];
  description: string;
  commands: Command<Types.Normal>[];
  as_slash: boolean;
  as_prefix: boolean;
  guildOnly: boolean | undefined;
  defaultMemberPermissions?: string | bigint | undefined;
  userPermissions: string[];
  botPermissions: string[];
  guards: Array<(ctx: any) => boolean | Promise<boolean>>;
  integrationTypes?: Array<ApplicationIntegrationType | number>;
  contexts?: Array<InteractionContextType | number>;
  nameLocalizations?: LocalizationMap;
  descriptionLocalizations?: LocalizationMap;

  constructor(options?: GroupBuilderOptions) {
    this.commands = [];
    this.name = options?.name ?? "";
    this.aliases = options?.aliases ?? [];
    this.description = options?.description ?? "...";
    this.as_prefix = options?.as_prefix ?? true;
    this.as_slash = options?.as_slash ?? true;
    this.guildOnly = options?.guildOnly;
    this.defaultMemberPermissions = options?.defaultMemberPermissions;
    this.userPermissions = CommandBuilder_js_1.validatePermissionList(options?.userPermissions ?? []);
    this.botPermissions = CommandBuilder_js_1.validatePermissionList(options?.botPermissions ?? []);
    this.guards = options?.guards ?? [];
    this.integrationTypes = options?.integrationTypes;
    this.contexts = options?.contexts;
    this.nameLocalizations = CommandBuilder_js_1.normalizeNameLocalizations(
      options?.nameLocalizations ?? options?.name_localizations
    );
    this.descriptionLocalizations = CommandBuilder_js_1.normalizeDescriptionLocalizations(
      options?.descriptionLocalizations ?? options?.description_localizations
    );
  }

  setName(name: string): GroupBuilder {
    this.name = name;
    return this;
  }

  setDescription(description: string): GroupBuilder {
    this.description = description;
    return this;
  }

  addCommand(command: Command<Types.Normal>): GroupBuilder {
    this.commands.push(command);
    return this;
  }

  setGuards(...guards?: Array<(ctx: any) => boolean | Promise<boolean>>): GroupBuilder {
    this.guards = guards;
    return this;
  }

  setUserPermissions(...permissions?: string[]): GroupBuilder {
    this.userPermissions = CommandBuilder_js_1.validatePermissionList(permissions);
    return this;
  }

  setBotPermissions(...permissions?: string[]): GroupBuilder {
    this.botPermissions = CommandBuilder_js_1.validatePermissionList(permissions);
    return this;
  }

  allowPrefix(allow: boolean): GroupBuilder {
    this.as_prefix = allow;
    return this;
  }

  allowSlash(allow: boolean): GroupBuilder {
    this.as_slash = allow;
    return this;
  }

  setIntegrationTypes(...types?: Array<ApplicationIntegrationType | number | Array<ApplicationIntegrationType | number>>): GroupBuilder {
    this.integrationTypes = types.flat();
    return this;
  }

  setContexts(...contexts?: Array<InteractionContextType | number | Array<InteractionContextType | number>>): GroupBuilder {
    this.contexts = contexts.flat();
    return this;
  }

  setNameLocalizations(locales?: LocalizationMap | null): GroupBuilder {
    this.nameLocalizations = CommandBuilder_js_1.normalizeNameLocalizations(locales);
    return this;
  }

  setDescriptionLocalizations(locales?: LocalizationMap | null): GroupBuilder {
    this.descriptionLocalizations = CommandBuilder_js_1.normalizeDescriptionLocalizations(locales);
    return this;
  }

  toJSON(): { name: string; description: string; options: any[]; default_member_permissions: string | null | undefined; dm_permission: boolean | undefined; name_localizations?: LocalizationMap; description_localizations?: LocalizationMap; integration_types?: Array<ApplicationIntegrationType | number>; contexts?: Array<InteractionContextType | number>; } {
    const defaultMemberPermissions =
      this.defaultMemberPermissions !== undefined
        ? CommandBuilder_js_1.validateDefaultMemberPermissions(this.defaultMemberPermissions)
        : undefined;
    return {
      name: this.name,
      description: String(this.description ?? "...").slice(0, 100),
      options: [],
      ...(defaultMemberPermissions !== undefined ? { default_member_permissions: defaultMemberPermissions } : {}),
      ...(typeof this.guildOnly === "boolean" ? { dm_permission: !this.guildOnly } : {}),
      ...(this.nameLocalizations ? { name_localizations: this.nameLocalizations } : {}),
      ...(this.descriptionLocalizations ? { description_localizations: this.descriptionLocalizations } : {}),
      ...(this.integrationTypes !== undefined ? { integration_types: this.integrationTypes } : {}),
      ...(this.contexts !== undefined ? { contexts: this.contexts } : {}),
    };
  }
}

export { GroupBuilder };
