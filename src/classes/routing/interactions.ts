import type { Gralonium } from "../Client.js";
import type { Loader } from "../Loader.js";

type Bucket = keyof Loader["interactions"];
const checks: ReadonlyArray<readonly [string, Bucket, "commandName" | "customId"]> = [
  ["isMenuActionItem", "overflowMenu", "customId"],
  ["isOverflowMenu", "overflowMenu", "customId"],
  ["isAutocomplete", "autocomplete", "commandName"],
  ["isButton", "button", "customId"],
  ["isModalSubmit", "modalSubmit", "customId"],
  ["isMessageContextMenuCommand", "messageContextMenu", "commandName"],
  ["isUserContextMenuCommand", "userContextMenu", "commandName"],
  ["isChannelSelectMenu", "channelSelectMenu", "customId"],
  ["isMentionableSelectMenu", "mentionableSelectMenu", "customId"],
  ["isRoleSelectMenu", "roleSelectMenu", "customId"],
  ["isStringSelectMenu", "stringSelectMenu", "customId"],
  ["isUserSelectMenu", "userSelectMenu", "customId"],
];

export function findSlashCommand(loader: Loader, interaction: any) {
  const sub = interaction.options.getSubcommand(false);
  const name = interaction.commandName;
  if (sub) {
    const group = loader.commands.group?.get(name);
    if (!group?.data.as_slash) return null;
    const command = group.data.commands.find(entry => entry.data.name === sub && entry.data.as_slash) ??
      group.data.commands.find(entry => entry.data.fallback && entry.data.as_slash);
    return command ? { command, group } : null;
  }
  const normal = loader.commands.normal;
  const direct = normal?.get(name);
  // Consumers can supply custom collection keys or rename a registered builder.
  const command = direct?.data.name === name && direct?.data.as_slash ? direct :
    normal?.find(entry => entry.data.name === name && entry.data.as_slash);
  return command ? { command, group: null } : null;
}

function lookup(loader: Loader, type: Bucket, key: string, interaction: any) {
  if (!key) return null;
  return loader.interactions[type].get(key) ?? loader.resolvePatternInteraction(type, key, interaction);
}

function match(loader: Loader, interaction: any) {
  for (const [guard, type, prop] of checks) {
    if (typeof interaction[guard] !== "function" || !interaction[guard]()) continue;
    const key = interaction[prop];
    const direct = lookup(loader, type, key, interaction);
    if (direct || type !== "overflowMenu") return direct;
    const parent = interaction.overflowMenuCustomId;
    if (parent && parent !== key) {
      const menu = lookup(loader, type, parent, interaction);
      if (menu) return menu;
    }
    return lookup(loader, "button", key, interaction);
  }
  return null;
}

function invoke(module: any, bot: Gralonium, interaction: any) {
  if (!module?.code) return;
  return module.code.length >= 2 ? module.code(bot, interaction) : module.code(interaction);
}

export async function routeComponent(bot: Gralonium, interaction: any) {
  let handled = false;
  if (bot.persistentRouters?.size && typeof interaction.customId === "string") {
    for (const router of bot.persistentRouters.values()) {
      if (router.matches(interaction.customId) && await router.handle(interaction, bot)) {
        handled = true;
        break;
      }
    }
  }
  if (!handled) {
    const matched = match(bot.loader, interaction);
    if (matched) await invoke(matched, bot, interaction);
  }
  for (const hook of bot.loader.interactions.anyInteraction.values()) await invoke(hook, bot, interaction);
}
