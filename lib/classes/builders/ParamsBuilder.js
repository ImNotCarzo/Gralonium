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
exports.ParamsBuilder = void 0;
const discord_js_1 = __importStar(require("discord.js"));
const CommandBuilder_js_1 = __importStar(require("./CommandBuilder.js"));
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
    ...CAMEL_TO_SNAKE_KEYS.map(([camel]) => camel),
    "nameLocalizations",
    "descriptionLocalizations",
]);
function normalizeChoices(choices) {
    if (!Array.isArray(choices))
        return undefined;
    return choices.map((choice) => {
        const out = {
            name: String(choice.name),
            value: choice.value,
        };
        const nameLocs = CommandBuilder_js_1.normalizeNameLocalizations(choice.name_localizations ?? choice.nameLocalizations);
        if (nameLocs) {
            out.name_localizations = nameLocs;
        }
        return out;
    });
}
class ParamsBuilder {
    params = [];
    quoted = true;
    setQuoted(value) {
        this.quoted = value;
        return this;
    }
    #normalizeParam(param, type) {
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
        const nameLocs = CommandBuilder_js_1.normalizeNameLocalizations(normalized.name_localizations ?? normalized.nameLocalizations);
        if (nameLocs) {
            normalized.name_localizations = nameLocs;
        }
        else {
            delete normalized.name_localizations;
        }
        const descLocs = CommandBuilder_js_1.normalizeDescriptionLocalizations(normalized.description_localizations ?? normalized.descriptionLocalizations);
        if (descLocs) {
            normalized.description_localizations = descLocs;
        }
        else {
            delete normalized.description_localizations;
        }
        delete normalized.nameLocalizations;
        delete normalized.descriptionLocalizations;
        if (normalized.choices !== undefined) {
            normalized.choices = normalizeChoices(normalized.choices);
        }
        return normalized;
    }
    addString(param) {
        this.params.push(this.#normalizeParam(param, discord_js_1.ApplicationCommandOptionType.String));
        return this;
    }
    addNumber(param) {
        this.params.push(this.#normalizeParam(param, discord_js_1.ApplicationCommandOptionType.Number));
        return this;
    }
    addInteger(param) {
        this.params.push(this.#normalizeParam(param, discord_js_1.ApplicationCommandOptionType.Integer));
        return this;
    }
    addBoolean(param) {
        this.params.push(this.#normalizeParam(param, discord_js_1.ApplicationCommandOptionType.Boolean));
        return this;
    }
    addMember(param) {
        this.params.push(this.#normalizeParam(param, discord_js_1.ApplicationCommandOptionType.User));
        return this;
    }
    addUser(param) {
        return this.addMember(param);
    }
    addChannel(param) {
        this.params.push(this.#normalizeParam(param, discord_js_1.ApplicationCommandOptionType.Channel));
        return this;
    }
    addRole(param) {
        this.params.push(this.#normalizeParam(param, discord_js_1.ApplicationCommandOptionType.Role));
        return this;
    }
    addAttachment(param) {
        this.params.push(this.#normalizeParam(param, discord_js_1.ApplicationCommandOptionType.Attachment));
        return this;
    }
    addMentionable(param) {
        this.params.push(this.#normalizeParam(param, discord_js_1.ApplicationCommandOptionType.Mentionable));
        return this;
    }
    /**
     * Serializes options cleanly for Discord ApplicationCommand registration,
     * omitting prefix-only runtime fields such as `ellipsis` and `value`.
     */
    toJSON() {
        return this.params.map((param) => {
            const json = {};
            for (const [key, val] of Object.entries(param)) {
                if (INTERNAL_RUNTIME_KEYS.has(key) || val === undefined)
                    continue;
                json[key] = val;
            }
            return json;
        });
    }
}
exports.ParamsBuilder = ParamsBuilder;
//# sourceMappingURL=ParamsBuilder.js.map