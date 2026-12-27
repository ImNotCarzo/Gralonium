import type { ApplicationIntegrationType, InteractionContextType } from "discord.js";
import * as shapeshift_1 from "@sapphire/shapeshift";
export type LocalizationMap = Record<string, string>;
export interface CommandDataBuilder {
  name: string;
  aliases?: string[];
  description?: string;
  as_prefix?: boolean;
  as_slash?: boolean;
  fallback?: true;
  guildOnly?: boolean;
  multiple_args?: boolean;
  defaultMemberPermissions?: string | bigint;
  userPermissions?: string[];
  botPermissions?: string[];
  guards?: Array<(ctx: any) => boolean | Promise<boolean>>;
  cooldown?: { seconds: number; bucket?: string };
  integrationTypes?: Array<ApplicationIntegrationType | number>;
  contexts?: Array<InteractionContextType | number>;
  nameLocalizations?: LocalizationMap;
  name_localizations?: LocalizationMap;
  descriptionLocalizations?: LocalizationMap;
  description_localizations?: LocalizationMap;
}
const memberPermissionPredicate = shapeshift_1.s
  .union(shapeshift_1.s.bigint.transform((value: any) => value.toString()), shapeshift_1.s.number.safeInt.transform((value: any) => value.toString()), shapeshift_1.s.string.regex(/^\d+$/))
  .nullish;
const permissionStringPredicate = shapeshift_1.s.string.lengthGreaterThan(0);
const permissionArrayPredicate = shapeshift_1.s.array(permissionStringPredicate);

function validateDefaultMemberPermissions(permissions: unknown): string | null | undefined {
  return memberPermissionPredicate.parse(permissions);
}

// Valida que la lista de permisos sea un arreglo de cadenas no vacías.
function validatePermissionList(permissions: any) {
  return permissionArrayPredicate.parse(permissions);
}

function normalizeLocaleMap(map: any, maxLength: any) {
  if (!map || typeof map !== "object" || Array.isArray(map)) return undefined;
  const out = {};
  let hasEntries = false;
  for (const [locale, raw] of Object.entries(map)) {
    if (typeof raw !== "string") continue;
    const trimmed = raw.trim();
    if (!trimmed) continue;
    out[locale] = trimmed.slice(0, maxLength);
    hasEntries = true;
  }
  return hasEntries ? out : undefined;
}

/**
 * Normalizes a localization map for Discord command/option names (max 32 chars).
 */
function normalizeNameLocalizations(map?: LocalizationMap | null): LocalizationMap | undefined {
  return normalizeLocaleMap(map, 32);
}

/**
 * Normalizes a localization map for Discord descriptions (max 100 chars).
 */
function normalizeDescriptionLocalizations(map?: LocalizationMap | null): LocalizationMap | undefined {
  return normalizeLocaleMap(map, 100);
}

class CommandBuilder {
  name: string;
  aliases: string[];
  description: string;
  as_prefix: boolean;
  as_slash: boolean;
  fallback: boolean;
  guildOnly: boolean | undefined;
  multiple_args?: boolean;
  defaultMemberPermissions?: string | bigint | undefined;
  userPermissions: string[];
  botPermissions: string[];
  guards: Array<(ctx: any) => boolean | Promise<boolean>>;
  cooldown?: { seconds: number; bucket?: string };
  integrationTypes?: Array<ApplicationIntegrationType | number>;
  contexts?: Array<InteractionContextType | number>;
  nameLocalizations?: LocalizationMap;
  descriptionLocalizations?: LocalizationMap;

  constructor(options?: CommandDataBuilder) {
    this.name = options?.name ?? "";
    this.aliases = options?.aliases ?? [];
    this.description = options?.description ?? "...";
    this.fallback = options?.fallback ?? false;
    this.as_prefix = options?.as_prefix ?? true;
    this.as_slash = options?.as_slash ?? true;
    this.guildOnly = options?.guildOnly;
    this.defaultMemberPermissions = options?.defaultMemberPermissions;
    this.userPermissions = permissionArrayPredicate.parse(options?.userPermissions ?? []);
    this.botPermissions = permissionArrayPredicate.parse(options?.botPermissions ?? []);
    this.guards = options?.guards ?? [];
    this.cooldown = options?.cooldown;
    this.integrationTypes = options?.integrationTypes;
    this.contexts = options?.contexts;
    this.nameLocalizations = normalizeNameLocalizations(options?.nameLocalizations ?? options?.name_localizations);
    this.descriptionLocalizations = normalizeDescriptionLocalizations(
      options?.descriptionLocalizations ?? options?.description_localizations
    );
  }

  setName(name: string): CommandBuilder {
    this.name = name;
    return this;
  }

  setDescription(description: string): CommandBuilder {
    this.description = description;
    return this;
  }

  setAliases(...aliases?: string[]): CommandBuilder {
    this.aliases = aliases;
    return this;
  }

  allowPrefix(allow: boolean): CommandBuilder {
    this.as_prefix = allow;
    return this;
  }

  allowSlash(allow: boolean): CommandBuilder {
    this.as_slash = allow;
    return this;
  }

  allowMultipleArgs(allow: boolean): CommandBuilder {
    this.multiple_args = allow;
    return this;
  }

  setGuards(...guards?: Array<(ctx: any) => boolean | Promise<boolean>>): CommandBuilder {
    this.guards = guards;
    return this;
  }

  setUserPermissions(...permissions?: string[]): CommandBuilder {
    this.userPermissions = permissionArrayPredicate.parse(permissions);
    return this;
  }

  setBotPermissions(...permissions?: string[]): CommandBuilder {
    this.botPermissions = permissionArrayPredicate.parse(permissions);
    return this;
  }

  setCooldown(seconds: number, bucket: string = "USER"): CommandBuilder {
    this.cooldown = { seconds, bucket };
    return this;
  }

  setIntegrationTypes(...types?: Array<ApplicationIntegrationType | number | Array<ApplicationIntegrationType | number>>): CommandBuilder {
    this.integrationTypes = types.flat();
    return this;
  }

  setContexts(...contexts?: Array<InteractionContextType | number | Array<InteractionContextType | number>>): CommandBuilder {
    this.contexts = contexts.flat();
    return this;
  }

  setNameLocalizations(locales?: LocalizationMap | null): CommandBuilder {
    this.nameLocalizations = normalizeNameLocalizations(locales);
    return this;
  }

  setDescriptionLocalizations(locales?: LocalizationMap | null): CommandBuilder {
    this.descriptionLocalizations = normalizeDescriptionLocalizations(locales);
    return this;
  }

  toJSON(): { name: string; description: string; default_member_permissions: string | null | undefined; dm_permission: boolean | undefined; name_localizations?: LocalizationMap; description_localizations?: LocalizationMap; integration_types?: Array<ApplicationIntegrationType | number>; contexts?: Array<InteractionContextType | number>; } {
    const defaultMemberPermissions =
      this.defaultMemberPermissions !== undefined
        ? validateDefaultMemberPermissions(this.defaultMemberPermissions)
        : undefined;
    return {
      name: this.name,
      description: String(this.description ?? "...").slice(0, 100),
      ...(defaultMemberPermissions !== undefined ? { default_member_permissions: defaultMemberPermissions } : {}),
      ...(typeof this.guildOnly === "boolean" ? { dm_permission: !this.guildOnly } : {}),
      ...(this.nameLocalizations ? { name_localizations: this.nameLocalizations } : {}),
      ...(this.descriptionLocalizations ? { description_localizations: this.descriptionLocalizations } : {}),
      ...(this.integrationTypes !== undefined ? { integration_types: this.integrationTypes } : {}),
      ...(this.contexts !== undefined ? { contexts: this.contexts } : {}),
    };
  }
}

export { validateDefaultMemberPermissions, validatePermissionList, normalizeNameLocalizations, normalizeDescriptionLocalizations, CommandBuilder };
