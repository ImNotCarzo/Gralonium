"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildApplicationCommands = buildApplicationCommands;
exports.syncGuilds = syncGuilds;
const discord_js_1 = require("discord.js");
function serialize(command, type) {
    const options = command.params?.toJSON?.() ?? command.params?.params ?? [];
    return { ...command.data.toJSON(), type, options };
}
/** Produce fresh payloads each time: localizers may mutate their input. */
async function buildApplicationCommands(loader) {
    const payload = [];
    const signatures = new Set();
    function add(entry, kind) {
        const signature = `${entry.type}:${entry.name}`;
        if (signatures.has(signature))
            throw new Error(`Duplicate ${kind} detected during sync: ${entry.name}`);
        signatures.add(signature);
        payload.push(entry);
    }
    for (const command of loader.commands.normal?.values() ?? []) {
        if (command.data.as_slash)
            add(serialize(command, discord_js_1.ApplicationCommandType.ChatInput), "slash command name");
    }
    for (const { data } of loader.commands.group?.values() ?? []) {
        if (!data.as_slash)
            continue;
        let group;
        const names = new Set();
        for (const command of data.commands) {
            if (!command.data.as_slash)
                continue;
            if (!group) {
                group = { ...data.toJSON(), type: discord_js_1.ApplicationCommandType.ChatInput, options: [] };
                add(group, "slash command name");
            }
            const sub = serialize(command, discord_js_1.ApplicationCommandOptionType.Subcommand);
            if (names.has(sub.name))
                throw new Error(`Duplicate subcommand "${sub.name}" in group "${group.name}".`);
            names.add(sub.name);
            for (const field of ["default_member_permissions", "dm_permission"]) {
                if (sub[field] === undefined && group[field] !== undefined)
                    sub[field] = group[field];
            }
            group.options.push(sub);
        }
    }
    for (const bucket of [loader.interactions.userContextMenu, loader.interactions.messageContextMenu]) {
        for (const { data } of bucket.values()) {
            if (!("toCommandJSON" in data) || data.as_command === false || !data.name)
                continue;
            const entry = data.toCommandJSON();
            if (entry)
                add(entry, "context menu command");
        }
    }
    const localize = loader.localizer ?? loader.client.ops.localizeCommand;
    if (localize) {
        for (let i = 0; i < payload.length; i++) {
            const transformed = await localize(payload[i]);
            if (transformed && typeof transformed === "object")
                payload[i] = transformed;
        }
    }
    return payload;
}
/** Bound simultaneous REST requests without serializing small syncs. */
async function syncGuilds(rest, clientId, guildIDs, body) {
    const ids = new Set(guildIDs).values();
    let failure;
    async function worker() {
        while (!failure) {
            const next = ids.next();
            if (next.done)
                return;
            try {
                await rest.put(discord_js_1.Routes.applicationGuildCommands(clientId, next.value), { body });
            }
            catch (error) {
                failure ??= { error };
            }
        }
    }
    await Promise.all(Array.from({ length: Math.min(4, guildIDs.length) }, worker));
    if (failure)
        throw failure.error;
}
//# sourceMappingURL=applicationCommands.js.map