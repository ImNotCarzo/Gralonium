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
exports.V2PersistentRouter = void 0;
exports.createPersistentRouter = createPersistentRouter;
const discord_js_1 = __importStar(require("discord.js"));
const V2Adaptive_js_1 = __importStar(require("./V2Adaptive.js"));
const DEFAULT_MESSAGES = Object.freeze({
    guildOnly: "Esta acción solo está disponible dentro de un servidor.",
    notOwner: "No tienes autorización para usar esta acción.",
    missingUserPerms: "No tienes permisos suficientes para ejecutar esta acción.",
    missingBotPerms: "No tengo permisos suficientes en este servidor para completar esta acción.",
    selfTarget: "No puedes aplicar esta acción sobre ti mismo.",
    guildOwnerTarget: "No puedes aplicar esta acción sobre el dueño del servidor.",
    userHierarchy: "Tu rol más alto no supera al del usuario objetivo.",
    botHierarchy: "Mi rol más alto no supera al del usuario objetivo.",
    memberNotFound: "El usuario objetivo ya no se encuentra en este servidor.",
    invalidArgs: "Los datos de esta acción no son válidos o expiraron.",
    inFlight: "⏳ Esta acción ya se está procesando.",
    error: "Ocurrió un error al procesar esta acción.",
});
const SNOWFLAKE_REGEX = /^\d{15,22}$/;
function normalizeSchemaField(field, index) {
    if (typeof field === "string") {
        let raw = field.trim();
        const optional = raw.endsWith("?");
        if (optional)
            raw = raw.slice(0, -1).trim();
        const colonIdx = raw.indexOf(":");
        const name = colonIdx === -1 ? raw : raw.slice(0, colonIdx).trim();
        const type = colonIdx === -1 ? "string" : raw.slice(colonIdx + 1).trim().toLowerCase();
        return { name: name || `arg${index}`, type: type || "string", optional };
    }
    if (field && typeof field === "object") {
        return {
            name: String(field.name || `arg${index}`),
            type: String(field.type || "string").toLowerCase(),
            optional: Boolean(field.optional),
            default: field.default,
        };
    }
    return { name: `arg${index}`, type: "string", optional: true };
}
function parseSchema(schema, parts, separator) {
    if (!Array.isArray(schema) || schema.length === 0) {
        return { ok: true, args: {} };
    }
    const parsed = {};
    for (let i = 0; i < schema.length; i += 1) {
        const spec = normalizeSchemaField(schema[i], i);
        const isRest = spec.type === "rest";
        const rawValue = isRest ? parts.slice(i).join(separator) : parts[i];
        const missing = rawValue === undefined || rawValue === "";
        if (missing) {
            if (!spec.optional) {
                return { ok: false, field: spec.name, reason: `Missing required argument "${spec.name}".` };
            }
            parsed[spec.name] = spec.default !== undefined ? spec.default : null;
            if (isRest)
                break;
            continue;
        }
        switch (spec.type) {
            case "snowflake":
            case "id": {
                if (!SNOWFLAKE_REGEX.test(rawValue)) {
                    return { ok: false, field: spec.name, reason: `Argument "${spec.name}" must be a Discord snowflake.` };
                }
                parsed[spec.name] = rawValue;
                break;
            }
            case "int":
            case "integer": {
                const num = Number(rawValue);
                if (!Number.isInteger(num)) {
                    return { ok: false, field: spec.name, reason: `Argument "${spec.name}" must be an integer.` };
                }
                parsed[spec.name] = num;
                break;
            }
            case "number":
            case "float": {
                const num = Number(rawValue);
                if (!Number.isFinite(num)) {
                    return { ok: false, field: spec.name, reason: `Argument "${spec.name}" must be a number.` };
                }
                parsed[spec.name] = num;
                break;
            }
            case "bool":
            case "boolean": {
                const lowered = String(rawValue).toLowerCase().trim();
                if (["true", "1", "yes", "si", "sí"].includes(lowered)) {
                    parsed[spec.name] = true;
                }
                else if (["false", "0", "no"].includes(lowered)) {
                    parsed[spec.name] = false;
                }
                else {
                    return { ok: false, field: spec.name, reason: `Argument "${spec.name}" must be a boolean.` };
                }
                break;
            }
            case "rest":
            case "string":
            default: {
                parsed[spec.name] = rawValue;
                break;
            }
        }
        if (isRest)
            break;
    }
    return { ok: true, args: parsed };
}
function hasRequiredPermissions(sourcePerms, required) {
    if (!required || (Array.isArray(required) && required.length === 0))
        return true;
    if (!sourcePerms)
        return false;
    if (typeof sourcePerms.has === "function") {
        return sourcePerms.has(required);
    }
    try {
        const resolved = new discord_js_1.PermissionsBitField(sourcePerms);
        return resolved.has(required);
    }
    catch {
        return false;
    }
}
function getHighestPosition(member) {
    return member?.roles?.highest?.position ?? 0;
}
/**
 * Memory-light stateless router for persistent component customIds (`namespace:action:...`),
 * providing typed argument parsing, anti-double-click in-flight locking, and declarative
 * permission and role-hierarchy checks.
 */
class V2PersistentRouter {
    #namespace;
    #separator;
    #routes = new Map();
    #inFlight = new Set();
    #options;
    #messages;
    constructor(namespace, options = {}) {
        const cleanNamespace = String(namespace || "").trim();
        if (!cleanNamespace) {
            throw new TypeError("[V2PersistentRouter] Non-empty namespace is required.");
        }
        this.#namespace = cleanNamespace;
        this.#separator = String(options.separator || ":");
        this.#options = {
            inFlight: options.inFlight !== undefined ? options.inFlight : "action",
            inFlightSilent: Boolean(options.inFlightSilent),
            guildOnly: Boolean(options.guildOnly),
            onError: typeof options.onError === "function" ? options.onError : null,
        };
        this.#messages = {
            ...DEFAULT_MESSAGES,
            ...(options.inFlightMessage ? { inFlight: options.inFlightMessage } : {}),
            ...(options.messages || {}),
        };
    }
    get namespace() {
        return this.#namespace;
    }
    get separator() {
        return this.#separator;
    }
    get size() {
        return this.#routes.size;
    }
    get activeLocks() {
        return this.#inFlight.size;
    }
    /**
     * Builds a persistent customId prefixed with this router's namespace.
     */
    id(action, ...args) {
        const parts = [this.#namespace, String(action)];
        for (const arg of args) {
            if (arg === undefined || arg === null || arg === "")
                continue;
            parts.push(String(arg));
        }
        const built = parts.join(this.#separator);
        if (built.length > 100) {
            throw new RangeError(`[V2PersistentRouter] Generated customId exceeds Discord's 100-char limit (${built.length}): ${built}`);
        }
        return built;
    }
    scopedId(action, ...args) {
        return this.id(action, ...args);
    }
    matches(customId) {
        if (typeof customId !== "string" || !customId)
            return false;
        return customId === this.#namespace || customId.startsWith(`${this.#namespace}${this.#separator}`);
    }
    parse(customId) {
        if (!this.matches(customId))
            return null;
        if (customId === this.#namespace) {
            return { action: "", parts: [] };
        }
        const remainder = customId.slice(this.#namespace.length + this.#separator.length);
        const segments = remainder.split(this.#separator);
        const action = segments.shift() ?? "";
        return { action, parts: segments };
    }
    on(action, configOrHandler, maybeHandler) {
        const cleanAction = String(action);
        const isConfig = configOrHandler && typeof configOrHandler === "object";
        const handler = isConfig ? configOrHandler.handler ?? maybeHandler : configOrHandler;
        if (typeof handler !== "function") {
            throw new TypeError(`[V2PersistentRouter] Route "${cleanAction}" requires a handler function.`);
        }
        const cfg = isConfig ? configOrHandler : {};
        this.#routes.set(cleanAction, {
            action: cleanAction,
            schema: cfg.schema || null,
            guildOnly: cfg.guildOnly !== undefined ? Boolean(cfg.guildOnly) : this.#options.guildOnly,
            ownerOnly: Boolean(cfg.ownerOnly),
            userPermissions: cfg.userPermissions ?? cfg.permissions ?? null,
            botPermissions: cfg.botPermissions ?? null,
            hierarchy: cfg.hierarchy ?? false,
            allowSelf: Boolean(cfg.allowSelf),
            requireMemberInGuild: cfg.requireMemberInGuild !== false,
            checkBotHierarchy: cfg.checkBotHierarchy !== false,
            inFlight: cfg.inFlight !== undefined ? cfg.inFlight : this.#options.inFlight,
            inFlightSilent: cfg.inFlightSilent !== undefined ? Boolean(cfg.inFlightSilent) : this.#options.inFlightSilent,
            inFlightMessage: cfg.inFlightMessage || this.#messages.inFlight,
            filter: typeof cfg.filter === "function" ? cfg.filter : null,
            handler,
        });
        return this;
    }
    route(action, configOrHandler, maybeHandler) {
        return this.on(action, configOrHandler, maybeHandler);
    }
    action(action, configOrHandler, maybeHandler) {
        return this.on(action, configOrHandler, maybeHandler);
    }
    async #deny(interaction, content) {
        try {
            if (!interaction.replied && !interaction.deferred && typeof interaction.reply === "function") {
                await interaction.reply({ content, flags: discord_js_1.MessageFlags.Ephemeral });
                return;
            }
            if (interaction.deferred && typeof interaction.followUp === "function") {
                await interaction.followUp({ content, flags: discord_js_1.MessageFlags.Ephemeral });
            }
        }
        catch {
            // Ignore closed/expired interaction callback failures.
        }
    }
    #resolveLockKey(route, ctx) {
        const scope = route.inFlight;
        if (!scope || scope === "none")
            return null;
        if (typeof scope === "function")
            return scope(ctx) || null;
        const msgId = ctx.interaction.message?.id || ctx.interaction.id || "0";
        if (scope === "message")
            return `${this.#namespace}:msg:${msgId}`;
        if (scope === "user")
            return `${this.#namespace}:${route.action}:u:${ctx.interaction.user?.id || "0"}`;
        if (scope === "customId")
            return ctx.customId;
        return `${this.#namespace}:${route.action}:${msgId}`;
    }
    async #checkHierarchy(route, ctx) {
        const guild = ctx.guild;
        if (!guild) {
            return this.#messages.guildOnly;
        }
        let resolvedTarget = null;
        if (typeof route.hierarchy === "function") {
            resolvedTarget = await route.hierarchy(ctx);
        }
        else if (typeof route.hierarchy === "string") {
            resolvedTarget = ctx.args?.[route.hierarchy] ?? ctx.parts[0];
        }
        else {
            resolvedTarget = ctx.args?.targetId ?? ctx.args?.userId ?? ctx.args?.memberId ?? ctx.parts[0];
        }
        const targetId = typeof resolvedTarget === "object" && resolvedTarget !== null
            ? resolvedTarget.id ?? resolvedTarget.user?.id
            : resolvedTarget
                ? String(resolvedTarget)
                : null;
        if (!targetId) {
            return this.#messages.invalidArgs;
        }
        if (!route.allowSelf && targetId === ctx.user?.id) {
            return this.#messages.selfTarget;
        }
        if (guild.ownerId && targetId === guild.ownerId) {
            return this.#messages.guildOwnerTarget;
        }
        let targetMember = typeof resolvedTarget === "object" && resolvedTarget !== null && resolvedTarget.roles ? resolvedTarget : null;
        if (!targetMember && guild.members) {
            targetMember = guild.members.cache?.get?.(targetId) ?? null;
            if (!targetMember && typeof guild.members.fetch === "function") {
                targetMember = await guild.members.fetch(targetId).catch(() => null);
            }
        }
        ctx.targetMember = targetMember;
        if (!targetMember && route.requireMemberInGuild) {
            return this.#messages.memberNotFound;
        }
        if (targetMember) {
            const executorId = ctx.user?.id;
            const isGuildOwner = Boolean(guild.ownerId && executorId && guild.ownerId === executorId);
            if (!isGuildOwner) {
                let executorMember = ctx.member?.roles ? ctx.member : guild.members?.cache?.get?.(executorId) ?? null;
                if (!executorMember && executorId && typeof guild.members?.fetch === "function") {
                    executorMember = await guild.members.fetch(executorId).catch(() => null);
                }
                if (executorMember && getHighestPosition(executorMember) <= getHighestPosition(targetMember)) {
                    return this.#messages.userHierarchy;
                }
            }
            if (route.checkBotHierarchy) {
                const botId = ctx.bot?.user?.id ?? ctx.interaction?.client?.user?.id ?? guild.members?.me?.id;
                if (botId && targetId === botId) {
                    return this.#messages.botHierarchy;
                }
                const botMember = guild.members?.me ?? (botId ? guild.members?.cache?.get?.(botId) : null);
                if (botMember && getHighestPosition(botMember) <= getHighestPosition(targetMember)) {
                    return this.#messages.botHierarchy;
                }
            }
        }
        return null;
    }
    async handle(rawInteraction, bot = null) {
        const interaction = V2Adaptive_js_1.unwrapOverflowFallbackInteraction(rawInteraction);
        if (!interaction || !this.matches(interaction.customId)) {
            return false;
        }
        const parsed = this.parse(interaction.customId);
        if (!parsed)
            return false;
        const route = this.#routes.get(parsed.action) || this.#routes.get("*");
        if (!route)
            return false;
        const clientRef = bot || interaction.client || null;
        const ctx = {
            bot: clientRef,
            client: clientRef,
            interaction,
            router: this,
            namespace: this.#namespace,
            action: parsed.action,
            customId: interaction.customId,
            parts: parsed.parts,
            args: {},
            values: Array.isArray(interaction.values) ? interaction.values : [],
            guild: interaction.guild || null,
            channel: interaction.channel || null,
            member: interaction.member || null,
            user: interaction.user || null,
            targetMember: null,
            id: (actionName, ...rest) => this.id(actionName, ...rest),
            reply: (payload, opts) => V2Adaptive_js_1.V2Adaptive.send(interaction, payload, opts),
            replyEphemeral: (payload, opts) => V2Adaptive_js_1.V2Adaptive.send(interaction, payload, { ...(opts || {}), ephemeral: true }),
        };
        if (route.guildOnly && !interaction.guild && !interaction.guildId) {
            await this.#deny(interaction, this.#messages.guildOnly);
            return true;
        }
        if (route.ownerOnly) {
            const owners = clientRef?.ops?.owners || [];
            if (!Array.isArray(owners) || !owners.includes(ctx.user?.id)) {
                await this.#deny(interaction, this.#messages.notOwner);
                return true;
            }
        }
        if (route.userPermissions) {
            const sourcePerms = interaction.memberPermissions ?? interaction.member?.permissions ?? null;
            if (!hasRequiredPermissions(sourcePerms, route.userPermissions)) {
                await this.#deny(interaction, this.#messages.missingUserPerms);
                return true;
            }
        }
        if (route.botPermissions) {
            const botPerms = interaction.appPermissions ?? interaction.guild?.members?.me?.permissions ?? null;
            if (!hasRequiredPermissions(botPerms, route.botPermissions)) {
                await this.#deny(interaction, this.#messages.missingBotPerms);
                return true;
            }
        }
        if (route.schema) {
            const schemaResult = parseSchema(route.schema, parsed.parts, this.#separator);
            if (!schemaResult.ok) {
                await this.#deny(interaction, this.#messages.invalidArgs);
                return true;
            }
            ctx.args = schemaResult.args;
        }
        if (route.hierarchy) {
            const hierarchyError = await this.#checkHierarchy(route, ctx);
            if (hierarchyError) {
                await this.#deny(interaction, hierarchyError);
                return true;
            }
        }
        if (route.filter) {
            const allowed = await route.filter(ctx);
            if (!allowed)
                return true;
        }
        const lockKey = this.#resolveLockKey(route, ctx);
        if (lockKey && this.#inFlight.has(lockKey)) {
            if (route.inFlightSilent && !interaction.replied && !interaction.deferred && typeof interaction.deferUpdate === "function") {
                await interaction.deferUpdate().catch(() => null);
            }
            else {
                await this.#deny(interaction, route.inFlightMessage);
            }
            return true;
        }
        if (lockKey) {
            this.#inFlight.add(lockKey);
        }
        try {
            await route.handler(ctx);
        }
        catch (error) {
            if (this.#options.onError) {
                await this.#options.onError(error, ctx);
            }
            else {
                await this.#deny(interaction, this.#messages.error);
            }
        }
        finally {
            if (lockKey) {
                this.#inFlight.delete(lockKey);
            }
        }
        return true;
    }
    attach(client) {
        if (!client || typeof client.on !== "function") {
            throw new TypeError("[V2PersistentRouter] attach() requires a Discord/Gralonium Client.");
        }
        V2Adaptive_js_1.ensureOverflowInteractionBridge(client);
        const listener = (interaction) => {
            void this.handle(interaction, client);
        };
        client.on("interactionCreate", listener);
        return () => {
            if (typeof client.off === "function") {
                client.off("interactionCreate", listener);
            }
            else if (typeof client.removeListener === "function") {
                client.removeListener("interactionCreate", listener);
            }
        };
    }
}
exports.V2PersistentRouter = V2PersistentRouter;
function createPersistentRouter(namespace, options = {}) {
    return new V2PersistentRouter(namespace, options);
}
//# sourceMappingURL=V2PersistentRouter.js.map