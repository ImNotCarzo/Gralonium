"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolvePrefix = resolvePrefix;
exports.resolvePrefixRoute = resolvePrefixRoute;
function matchesPrefix(content, prefix) {
    // Punctuation has no case. For ASCII names, only normalize the head.
    if (/^[\x00-\x7f]*$/.test(prefix)) {
        if (content.startsWith(prefix))
            return true;
        if (!/[a-z]/i.test(prefix))
            return false;
        return content.slice(0, prefix.length).toLowerCase().startsWith(prefix.toLowerCase());
    }
    return content.toLowerCase().startsWith(prefix.toLowerCase());
}
function resolvePrefix(content, prefixes) {
    if (typeof prefixes === "string")
        return matchesPrefix(content, prefixes) ? prefixes : null;
    for (const prefix of prefixes) {
        if (matchesPrefix(content, prefix))
            return prefix;
    }
    return null;
}
function matches({ data }, token) {
    if (!data.as_prefix)
        return false;
    if (data.name.toLowerCase() === token)
        return true;
    for (const alias of data.aliases ?? [])
        if (alias.toLowerCase() === token)
            return true;
    return false;
}
/** Only inspect the two routing tokens. Preserve the untouched tail for quoted arguments. */
function resolvePrefixRoute(loader, body) {
    const head = /^(\S+)\s*/u.exec(body);
    if (!head)
        return null;
    const trigger = head[1].toLowerCase();
    const rest = body.slice(head[0].length);
    const group = loader.commands.group?.find(entry => matches(entry, trigger));
    if (group) {
        const next = /^(\S+)\s*/u.exec(rest);
        const token = next?.[1].toLowerCase() ?? "";
        const command = group.data.commands.find(entry => matches(entry, token)) ??
            group.data.commands.find(entry => entry.data.fallback && entry.data.as_prefix);
        if (command)
            return { command, group, argsBody: next ? rest.slice(next[0].length) : rest };
    }
    const command = loader.commands.normal?.find(entry => matches(entry, trigger));
    return command ? { command, group: null, argsBody: rest } : null;
}
//# sourceMappingURL=prefix.js.map