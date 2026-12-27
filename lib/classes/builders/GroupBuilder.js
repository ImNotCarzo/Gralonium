"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.GroupBuilder = void 0;
const CommandBuilder_js_1 = __importStar(require("./CommandBuilder.js"));
class GroupBuilder {
    name;
    aliases;
    description;
    commands;
    as_slash;
    as_prefix;
    guildOnly;
    defaultMemberPermissions;
    userPermissions;
    botPermissions;
    guards;
    integrationTypes;
    contexts;
    nameLocalizations;
    descriptionLocalizations;
    constructor(options) {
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
        this.nameLocalizations = CommandBuilder_js_1.normalizeNameLocalizations(options?.nameLocalizations ?? options?.name_localizations);
        this.descriptionLocalizations = CommandBuilder_js_1.normalizeDescriptionLocalizations(options?.descriptionLocalizations ?? options?.description_localizations);
    }
    setName(name) {
        this.name = name;
        return this;
    }
    setDescription(description) {
        this.description = description;
        return this;
    }
    addCommand(command) {
        this.commands.push(command);
        return this;
    }
    setGuards(...guards) {
        this.guards = guards;
        return this;
    }
    setUserPermissions(...permissions) {
        this.userPermissions = CommandBuilder_js_1.validatePermissionList(permissions);
        return this;
    }
    setBotPermissions(...permissions) {
        this.botPermissions = CommandBuilder_js_1.validatePermissionList(permissions);
        return this;
    }
    allowPrefix(allow) {
        this.as_prefix = allow;
        return this;
    }
    allowSlash(allow) {
        this.as_slash = allow;
        return this;
    }
    setIntegrationTypes(...types) {
        this.integrationTypes = types.flat();
        return this;
    }
    setContexts(...contexts) {
        this.contexts = contexts.flat();
        return this;
    }
    setNameLocalizations(locales) {
        this.nameLocalizations = CommandBuilder_js_1.normalizeNameLocalizations(locales);
        return this;
    }
    setDescriptionLocalizations(locales) {
        this.descriptionLocalizations = CommandBuilder_js_1.normalizeDescriptionLocalizations(locales);
        return this;
    }
    toJSON() {
        const defaultMemberPermissions = this.defaultMemberPermissions !== undefined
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
exports.GroupBuilder = GroupBuilder;
//# sourceMappingURL=GroupBuilder.js.map