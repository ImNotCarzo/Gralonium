import { InteractionBuilder } from "./builders/InteractionBuilder.js";
import { Collection, REST } from "discord.js";
import { CommandBuilder } from "./builders/CommandBuilder.js";
import { ParamsBuilder } from "./builders/ParamsBuilder.js";
import { EventBuilder } from "./builders/EventBuilder.js";
import { GroupBuilder } from "./builders/GroupBuilder.js";
import { Plugins as GraloniumPlugins } from "../main.js";
import { Context } from "./Context.js";
import { Gralonium } from "./Client.js";
import { V2PersistentRouter } from "./views/V2PersistentRouter.js";
import * as discord_js_1 from "discord.js";
import * as fs_1 from "fs";
import * as path_1 from "path";
import * as process_1 from "process";
import * as crypto_1 from "crypto";
import * as url_1 from "url";
import * as Client_js_1 from "./Client.js";
import * as CommandBuilder_js_1 from "./builders/CommandBuilder.js";
import * as GroupBuilder_js_1 from "./builders/GroupBuilder.js";
import * as EventBuilder_js_1 from "./builders/EventBuilder.js";
import * as InteractionBuilder_js_1 from "./builders/InteractionBuilder.js";
import * as V2PersistentRouter_js_1 from "./views/V2PersistentRouter.js";
export interface ModuleData<T extends unknown = unknown, K extends any[] = any[]> {
  data: CommandBuilder | GroupBuilder | InteractionBuilder | EventBuilder | V2PersistentRouter;
  plugins?: T extends CommandBuilder ? (typeof GraloniumPlugins[] | Plugin[]) : never;
  params?: T extends CommandBuilder ? ParamsBuilder : never;
  code?: T extends CommandBuilder
    ? (ctx: Context) => Promise<void>
    : T extends InteractionBuilder
    ? (interaction: any) => Promise<void>
    : T extends EventBuilder
    ? (bot: Gralonium, ...args: K) => Promise<void>
    : undefined;
}
export type AsyncFunction<S, T> = (args: S) => Promise<T>;
export type SyncFunction<S, T> = (args: S) => T;
export type Plugin = AsyncFunction<Context, boolean> | SyncFunction<Context, boolean> | Promise<(ctx: Context) => Promise<boolean>>;
export interface CommandStructures {
  normal: {
    data: CommandBuilder;
    params?: ParamsBuilder;
    plugins?: Plugin[];
    code: (ctx: Context) => Promise<void>;
  };
  group: {
    data: GroupBuilder;
  };
}
export enum Types {
  Normal = "normal",
  Group = "group",
}
export type Command<K extends keyof CommandStructures = "normal"> = CommandStructures[K];
interface GraloniumCollected {
  normal: Collection<string, Command<"normal">> | null;
  group: Collection<string, Command<"group">> | null;
}
interface LoaderOptions {
  client: Gralonium;
}
export interface CommandHelpingObject extends Command<Types.Normal> {
  group: Command<Types.Group> | null;
}
export interface GroupHelpingObject {
  data: GroupBuilder;
  subcommands: CommandHelpingObject[];
}
type InteractionTypes =
  | "autocomplete"
  | "button"
  | "chatInput"
  | "messageContextMenu"
  | "modalSubmit"
  | "overflowMenu"
  | "userContextMenu"
  | "channelSelectMenu"
  | "roleSelectMenu"
  | "stringSelectMenu"
  | "userSelectMenu"
  | "mentionableSelectMenu"
  | "anyInteraction";
export type CommandLocalizer = (
  commandJSON: Record<string, any>
) => Record<string, any> | void | Promise<Record<string, any> | void>;
const isValidFile = (file: any) => {
  if (file.endsWith(".d.ts")) return false;
  return file.endsWith(".js") || file.endsWith(".cjs") || file.endsWith(".mjs");
};

const dynamicImport = new Function("specifier", "return import(specifier)") as (
  specifier: string
) => Promise<any>;

interface CollectedModule {
  module: any;
  file: string;
}

interface DirRecord {
  files: string[];
  signatures: string[];
  eventKeys: string[];
  routerNamespaces: string[];
  normal: string[];
  groups: string[];
  interactions: { type: InteractionTypes; key: string; moduleData: any }[];
}

class Loader {
  client: Gralonium;
  commands: GraloniumCollected;
  interactions: Record<InteractionTypes, Collection<string, ModuleData<InteractionBuilder>>>;
  globalPlugins: Plugin[];
  rest: REST;
  interactionMatchers: Map<string, any[]>;
  localizer: CommandLocalizer | null;
  #eventHandlers: Map<string, { eventName: string; handler: (...args: any[]) => any }>;
  #loadedSignature: Set<string>;
  #loadedRouterNamespaces: Set<string>;
  #dirRecords: Map<string, DirRecord>;

  constructor(options: LoaderOptions) {
    if (!(options?.client instanceof Client_js_1.Gralonium)) {
      throw new SyntaxError("Invalid client provided in options");
    }

    this.client = options.client;
    this.commands = { normal: null, group: null };
    this.interactions = {
      autocomplete: new discord_js_1.Collection(),
      button: new discord_js_1.Collection(),
      chatInput: new discord_js_1.Collection(),
      modalSubmit: new discord_js_1.Collection(),
      overflowMenu: new discord_js_1.Collection(),
      userContextMenu: new discord_js_1.Collection(),
      messageContextMenu: new discord_js_1.Collection(),
      channelSelectMenu: new discord_js_1.Collection(),
      roleSelectMenu: new discord_js_1.Collection(),
      stringSelectMenu: new discord_js_1.Collection(),
      userSelectMenu: new discord_js_1.Collection(),
      mentionableSelectMenu: new discord_js_1.Collection(),
      anyInteraction: new discord_js_1.Collection(),
    };
    this.globalPlugins = [];
    this.rest = new discord_js_1.REST();
    this.interactionMatchers = new Map();
    this.localizer = options.client?.ops?.localizeCommand ?? null;
    this.#eventHandlers = new Map();
    this.#loadedSignature = new Set();
    this.#loadedRouterNamespaces = new Set();
    this.#dirRecords = new Map();
  }

  /**
   * Registers a global command localization transformer executed before syncing application commands.
   */
  setLocalizer(localizer: CommandLocalizer | null): this {
    this.localizer = typeof localizer === "function" ? localizer : null;
    return this;
  }

  #toAbsolutePath(inputPath: any) {
    if (path_1.isAbsolute(inputPath)) return inputPath;
    return path_1.join(process_1.cwd(), inputPath);
  }

  async #collectModules(
    dirPath: string,
    reload: boolean,
    output: CollectedModule[],
    collectedFiles: string[]
  ): Promise<void> {
    const entries = fs_1.readdirSync(dirPath);

    for (const entry of entries) {
      const absolute = path_1.join(dirPath, entry);
      const stat = fs_1.lstatSync(absolute);

      if (stat.isDirectory()) {
        await this.#collectModules(absolute, reload, output, collectedFiles);
        continue;
      }

      if (!isValidFile(entry)) continue;

      let mod: any;
      if (entry.endsWith(".mjs")) {
        const specifier = url_1.pathToFileURL(absolute).href + (reload ? `?reload=${Date.now()}` : "");
        mod = (await dynamicImport(specifier))?.data;
      } else {
        if (reload) {
          try {
            delete require.cache[require.resolve(absolute)];
          } catch {
            /* ignore */
          }
        }
        mod = require(absolute)?.data;
      }

      collectedFiles.push(absolute);

      if (!mod) continue;

      if (Array.isArray(mod)) {
        for (const item of mod) {
          const normalized = this.#normalizeLoadedModule(item);
          if (normalized) output.push({ module: normalized, file: absolute });
        }
      } else {
        const normalized = this.#normalizeLoadedModule(mod);
        if (normalized) output.push({ module: normalized, file: absolute });
      }
    }
  }

  #normalizeLoadedModule(item: any) {
    if (!item || typeof item !== "object") return null;
    if (item instanceof V2PersistentRouter_js_1.V2PersistentRouter) {
      return item;
    }
    if (!item.data && typeof item.name === "string" && typeof item.code === "function") {
      return {
        data: new EventBuilder_js_1.EventBuilder({
          name: item.name,
          once: Boolean(item.once),
          description: item.description,
        }),
        code: item.code,
      };
    }
    return item;
  }

  #moduleSignature(moduleData: any, file: string = "unknown") {
    if (moduleData instanceof V2PersistentRouter_js_1.V2PersistentRouter) {
      return `V2PersistentRouter:${moduleData.namespace}`;
    }
    const data = moduleData?.data;
    if (data instanceof V2PersistentRouter_js_1.V2PersistentRouter) {
      return `V2PersistentRouter:${data.namespace}`;
    }
    const type = data?.constructor?.name || "Unknown";
    if (data instanceof EventBuilder_js_1.EventBuilder) {
      // Several files may listen to the same event name; only the same file loaded twice is a duplicate.
      return `${type}:${data.name}:${file}`;
    }
    if (data instanceof InteractionBuilder_js_1.InteractionBuilder) {
      const kind = data.type || "unknown";
      const patternTag =
        data.name ||
        (data.prefix ? `prefix:${data.prefix}` : undefined) ||
        (data.match ? `match:${String(data.match)}` : undefined) ||
        `file:${file}`;
      return `${type}:${kind}:${patternTag}`;
    }
    const name = data?.name || "unknown";
    return `${type}:${name}`;
  }

  #assertUnique(moduleData: any, file: string) {
    const signature = this.#moduleSignature(moduleData, file);
    if (this.#loadedSignature.has(signature)) {
      throw new Error(`Duplicate module detected for ${signature}.`);
    }

    this.#loadedSignature.add(signature);
    return signature;
  }

  #assertValidModule(moduleData: any) {
    if (
      moduleData instanceof V2PersistentRouter_js_1.V2PersistentRouter ||
      moduleData?.data instanceof V2PersistentRouter_js_1.V2PersistentRouter
    ) {
      return;
    }

    if (!moduleData?.data) {
      throw new Error("Invalid module: missing data builder.");
    }

    if (moduleData.data instanceof CommandBuilder_js_1.CommandBuilder || moduleData.data instanceof EventBuilder_js_1.EventBuilder || moduleData.data instanceof InteractionBuilder_js_1.InteractionBuilder) {
      if (typeof moduleData.code !== "function") {
        throw new Error(`Invalid module "${moduleData.data.name || "unknown"}": missing code function.`);
      }
    }

    if (moduleData.data instanceof CommandBuilder_js_1.CommandBuilder) {
      if (!moduleData.data.name) throw new Error("Invalid command module: name is required.");
      if (!moduleData.data.description) throw new Error(`Invalid command "${moduleData.data.name}": description is required.`);
    }

    if (moduleData.data instanceof GroupBuilder_js_1.GroupBuilder) {
      if (!moduleData.data.name) throw new Error("Invalid group module: name is required.");
      if (!Array.isArray(moduleData.data.commands)) {
        throw new Error(`Invalid group "${moduleData.data.name}": commands must be an array.`);
      }
    }
  }

  #attachEvent(moduleData: any) {
    const eventData = moduleData.data;
    const key = `${eventData.name}:${crypto_1.randomUUID()}`;
    const handler = (...args: any) => moduleData.code?.(this.client, ...args);

    this.#eventHandlers.set(key, { eventName: eventData.name, handler });

    if (eventData.once) this.client.once(eventData.name, handler);
    else this.client.on(eventData.name, handler);

    return key;
  }

  #clearEventHandlers() {
    for (const { eventName, handler } of this.#eventHandlers.values()) {
      this.client.off(eventName, handler);
    }
    this.#eventHandlers.clear();
  }

  #detachEvent(key: string) {
    const entry = this.#eventHandlers.get(key);
    if (!entry) return;
    this.client.off(entry.eventName, entry.handler);
    this.#eventHandlers.delete(key);
  }

  #resetCollectionsForReload() {
    this.commands = { normal: new discord_js_1.Collection(), group: new discord_js_1.Collection() };
    this.#loadedSignature.clear();
    this.interactionMatchers.clear();

    for (const key of Object.keys(this.interactions) as InteractionTypes[]) {
      this.interactions[key].clear();
    }

    for (const ns of this.#loadedRouterNamespaces) {
      this.client?.persistentRouters?.delete?.(ns);
    }
    this.#loadedRouterNamespaces.clear();
  }

  #storeInteraction(moduleData: any) {
    const records: { type: InteractionTypes; key: string; moduleData: any }[] = [];
    const interaction = moduleData.data;

    if (interaction.type === InteractionBuilder_js_1.Interactions.AnyInteraction) {
      const key = crypto_1.randomUUID();
      this.interactions.anyInteraction.set(key, moduleData);
      records.push({ type: "anyInteraction", key, moduleData });
      return records;
    }

    const bucket = (this.interactions as Record<string, Collection<string, ModuleData<InteractionBuilder>>>)[interaction.type];
    if (!bucket) return records;

    if (interaction.name) {
      bucket.set(interaction.name, moduleData);
      records.push({ type: interaction.type, key: interaction.name, moduleData });
    }

    if (typeof interaction.hasPattern === "function" && interaction.hasPattern()) {
      const list = this.interactionMatchers.get(interaction.type) || [];
      list.push(moduleData);
      this.interactionMatchers.set(interaction.type, list);
      records.push({ type: interaction.type, key: "", moduleData });
    }

    return records;
  }

  #unloadDirectory(absoluteDir: string) {
    const record = this.#dirRecords.get(absoluteDir);
    if (!record) return;

    for (const key of record.eventKeys) {
      this.#detachEvent(key);
    }

    for (const { type, key, moduleData } of record.interactions) {
      if (key) {
        const bucket = (this.interactions as Record<string, Collection<string, any>>)[type];
        if (bucket && bucket.get(key) === moduleData) {
          bucket.delete(key);
        }
      }
      const matchers = this.interactionMatchers.get(type);
      if (matchers?.length) {
        const filtered = matchers.filter((entry) => entry !== moduleData);
        if (filtered.length) this.interactionMatchers.set(type, filtered);
        else this.interactionMatchers.delete(type);
      }
    }

    for (const name of record.normal) {
      this.commands.normal?.delete(name);
    }
    for (const name of record.groups) {
      this.commands.group?.delete(name);
    }
    for (const ns of record.routerNamespaces) {
      this.client?.persistentRouters?.delete?.(ns);
      this.#loadedRouterNamespaces.delete(ns);
    }
    for (const signature of record.signatures) {
      this.#loadedSignature.delete(signature);
    }
    for (const file of record.files) {
      try {
        if (require.cache[require.resolve(file)]) delete require.cache[require.resolve(file)];
      } catch {
        /* ignore */
      }
    }

    this.#dirRecords.delete(absoluteDir);
  }

  /**
   * Resolves a dynamically matched interaction handler (`prefix` or `match`) for a given type and key.
   */
  resolvePatternInteraction(type: InteractionTypes, key: string, interaction?: any): ModuleData<InteractionBuilder> | null {
    const matchers = this.interactionMatchers.get(type);
    if (!matchers?.length) return null;

    for (const moduleData of matchers) {
      if (moduleData.data?.matches?.(key, interaction)) {
        return moduleData;
      }
    }
    return null;
  }

  async load(dir: string, reload: boolean = false): Promise<Array<ModuleData<InteractionBuilder | CommandBuilder | EventBuilder | GroupBuilder | V2PersistentRouter, any[]> | V2PersistentRouter>> {
    const modules: any[] = [];
    const absoluteDir = this.#toAbsolutePath(dir);

    if (!fs_1.existsSync(absoluteDir)) {
      throw new Error(`Path not found: ${absoluteDir}`);
    }

    if (this.#dirRecords.has(absoluteDir)) {
      if (!reload) {
        throw new Error(`Directory already loaded: ${absoluteDir}. Pass reload=true to reload it.`);
      }
      this.#unloadDirectory(absoluteDir);
    } else if (reload) {
      for (const loadedDir of [...this.#dirRecords.keys()]) {
        if (loadedDir === absoluteDir || loadedDir.startsWith(absoluteDir + path_1.sep)) {
          this.#unloadDirectory(loadedDir);
        }
      }
    }

    const collected: CollectedModule[] = [];
    const files: string[] = [];
    await this.#collectModules(absoluteDir, reload, collected, files);

    const record: DirRecord = {
      files,
      signatures: [],
      eventKeys: [],
      routerNamespaces: [],
      normal: [],
      groups: [],
      interactions: [],
    };

    for (const { module: moduleData, file } of collected) {
      this.#assertValidModule(moduleData);
      record.signatures.push(this.#assertUnique(moduleData, file));

      if (
        moduleData instanceof V2PersistentRouter_js_1.V2PersistentRouter ||
        moduleData.data instanceof V2PersistentRouter_js_1.V2PersistentRouter
      ) {
        const router =
          moduleData instanceof V2PersistentRouter_js_1.V2PersistentRouter ? moduleData : moduleData.data;
        if (typeof this.client.registerPersistentRouter === "function") {
          this.client.registerPersistentRouter(router);
        } else {
          this.client.persistentRouters?.set?.(router.namespace, router);
        }
        this.#loadedRouterNamespaces.add(router.namespace);
        record.routerNamespaces.push(router.namespace);
        modules.push(moduleData);
        continue;
      }

      if (moduleData.data instanceof EventBuilder_js_1.EventBuilder) {
        record.eventKeys.push(this.#attachEvent(moduleData));
        modules.push(moduleData);
        continue;
      }

      if (moduleData.data instanceof InteractionBuilder_js_1.InteractionBuilder) {
        record.interactions.push(...this.#storeInteraction(moduleData));
        modules.push(moduleData);
        continue;
      }

      if (moduleData.data instanceof CommandBuilder_js_1.CommandBuilder) {
        if (!this.commands.normal) this.commands.normal = new discord_js_1.Collection();
        this.commands.normal.set(moduleData.data.name, moduleData);
        record.normal.push(moduleData.data.name);
        modules.push(moduleData);
        continue;
      }

      if (moduleData.data instanceof GroupBuilder_js_1.GroupBuilder) {
        if (!this.commands.group) this.commands.group = new discord_js_1.Collection();
        this.commands.group.set(moduleData.data.name, moduleData);
        record.groups.push(moduleData.data.name);
        modules.push(moduleData);
      }
    }

    this.#dirRecords.set(absoluteDir, record);
    return modules;
  }

  walkCommands(sorter: (command: Command<Types>) => number = () => 0): CommandHelpingObject[] {
    const output = [];

    if (this.commands.normal) {
      output.push(...this.commands.normal.map((command: any) => ({ ...command, group: null })));
    }

    if (this.commands.group) {
      for (const group of this.commands.group.values()) {
        for (const command of group.data.commands) {
          output.push({ ...command, group });
        }
      }
    }

    return output.sort(sorter);
  }

  #serializeCommandParams(paramsBuilder: any) {
    if (!paramsBuilder) return [];
    if (typeof paramsBuilder.toJSON === "function") {
      return paramsBuilder.toJSON();
    }
    return paramsBuilder.params || [];
  }

  #buildTopLevelSlash(command: any) {
    const payload = { ...command.data.toJSON() };
    payload.type = discord_js_1.ApplicationCommandType.ChatInput;
    payload.options = this.#serializeCommandParams(command.params);
    return payload;
  }

  #mergeGroupSlashPayload(payloads: any, groupRef: any, commandRef: any) {
    const groupJSON = { ...groupRef.data.toJSON() };
    const subCommandJSON = { ...commandRef.data.toJSON() };

    subCommandJSON.type = 1;
    subCommandJSON.options = this.#serializeCommandParams(commandRef.params);

    if (subCommandJSON.default_member_permissions === undefined && groupJSON.default_member_permissions !== undefined) {
      subCommandJSON.default_member_permissions = groupJSON.default_member_permissions;
    }

    if (subCommandJSON.dm_permission === undefined && groupJSON.dm_permission !== undefined) {
      subCommandJSON.dm_permission = groupJSON.dm_permission;
    }

    const existingIndex = payloads.findIndex((entry: any) => entry.name === groupJSON.name && entry.type === 1);

    if (existingIndex >= 0) {
      payloads[existingIndex].options ||= [];
      if (payloads[existingIndex].options.some((entry: any) => entry.name === subCommandJSON.name)) {
        throw new Error(`Duplicate subcommand "${subCommandJSON.name}" in group "${groupJSON.name}".`);
      }
      payloads[existingIndex].options.push(subCommandJSON);
      return;
    }

    const groupPayload = {
      ...groupJSON,
      type: 1,
      options: [subCommandJSON],
    };

    payloads.push(groupPayload);
  }

  /**
   * Builds all application command payloads (ChatInput slash commands + User/Message Context Menus)
   * and applies the configured localization hook if set.
   */
  async buildApplicationCommands(): Promise<Record<string, any>[]> {
    const commands = this.walkCommands();
    const payload = [];
    const registeredSignatures = new Set();

    for (const command of commands) {
      if (!command.data.as_slash) continue;

      if (!command.group) {
        const built = this.#buildTopLevelSlash(command);
        const sig = `${built.type}:${built.name}`;
        if (registeredSignatures.has(sig)) {
          throw new Error(`Duplicate slash command name detected during sync: ${built.name}`);
        }
        registeredSignatures.add(sig);
        payload.push(built);
        continue;
      }

      if (!command.group.data.as_slash) continue;
      this.#mergeGroupSlashPayload(payload, command.group, command);
      registeredSignatures.add(`${discord_js_1.ApplicationCommandType.ChatInput}:${command.group.data.name}`);
    }

    const contextMenuCollections = [this.interactions.userContextMenu, this.interactions.messageContextMenu];
    for (const collection of contextMenuCollections) {
      for (const entry of collection.values()) {
        const entryData: any = entry?.data;
        if (entryData?.as_command === false || !entryData?.name) continue;
        const built = entryData.toCommandJSON();
        if (!built) continue;
        const sig = `${built.type}:${built.name}`;
        if (registeredSignatures.has(sig)) {
          throw new Error(`Duplicate context menu command detected during sync: ${built.name}`);
        }
        registeredSignatures.add(sig);
        payload.push(built);
      }
    }

    const localizer = this.localizer ?? this.client?.ops?.localizeCommand;
    if (typeof localizer === "function") {
      for (let i = 0; i < payload.length; i += 1) {
        const transformed: any = await localizer(payload[i]);
        if (transformed && typeof transformed === "object") {
          payload[i] = transformed;
        }
      }
    }

    return payload;
  }

  async sync(guildIDs?: string[]): Promise<Record<string, any>[]> {
    if (!this.client.token) {
      throw new Error("Cannot sync application commands before login token is set.");
    }

    if (!this.client.user?.id) {
      throw new Error("Cannot sync application commands before client is ready.");
    }

    this.rest.setToken(this.client.token);

    const payload = await this.buildApplicationCommands();

    if (!guildIDs?.length) {
      await this.rest.put(discord_js_1.Routes.applicationCommands(this.client.user.id), { body: payload });
      return payload;
    }

    const clientId = this.client.user.id;

    await Promise.all(
      guildIDs.map((guildID) =>
        this.rest.put(discord_js_1.Routes.applicationGuildCommands(clientId, guildID), { body: payload })
      )
    );

    return payload;
  }
}

export { Loader };
