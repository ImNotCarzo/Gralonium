import { InteractionBuilder, Interactions } from "./builders/InteractionBuilder.js";
import { Client, Collection, REST, Routes } from "discord.js";
import { CommandBuilder } from "./builders/CommandBuilder.js";
import { ParamsBuilder } from "./builders/ParamsBuilder.js";
import { EventBuilder } from "./builders/EventBuilder.js";
import { GroupBuilder } from "./builders/GroupBuilder.js";
import type * as GraloniumPlugins from "./Plugins.js";
import { Context } from "./Context.js";
import type { Gralonium } from "./Client.js";
import { V2PersistentRouter } from "./views/V2PersistentRouter.js";
import { resolve, sep } from "node:path";
import { randomUUID } from "node:crypto";
import { collectModules } from "./loader/discovery.js";
import { buildApplicationCommands, syncGuilds } from "./loader/applicationCommands.js";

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

function contains(parent: string, child: string): boolean {
  return parent === child || child.startsWith(parent.endsWith(sep) ? parent : parent + sep);
}

interface DirRecord {
  cacheKeys: Set<string>;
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
  #dirRecords: Map<string, DirRecord>;
  #loading = new Map<string, Promise<void>>();

  constructor(options: LoaderOptions) {
    if (!(options?.client instanceof Client) || !options.client.ops || typeof options.client.getContext !== "function") {
      throw new SyntaxError("Invalid client provided in options");
    }

    this.client = options.client;
    this.commands = { normal: null, group: null };
    this.interactions = {
      autocomplete: new Collection(),
      button: new Collection(),
      chatInput: new Collection(),
      modalSubmit: new Collection(),
      overflowMenu: new Collection(),
      userContextMenu: new Collection(),
      messageContextMenu: new Collection(),
      channelSelectMenu: new Collection(),
      roleSelectMenu: new Collection(),
      stringSelectMenu: new Collection(),
      userSelectMenu: new Collection(),
      mentionableSelectMenu: new Collection(),
      anyInteraction: new Collection(),
    };
    this.globalPlugins = [];
    this.rest = this.client.rest;
    this.interactionMatchers = new Map();
    this.localizer = null;
    this.#eventHandlers = new Map();
    this.#loadedSignature = new Set();
    this.#dirRecords = new Map();
  }

  /**
   * Registers a global command localization transformer executed before syncing application commands.
   */
  setLocalizer(localizer: CommandLocalizer | null): this {
    this.localizer = typeof localizer === "function" ? localizer : null;
    return this;
  }

  #moduleSignature(moduleData: any, file: string) {
    if (moduleData instanceof V2PersistentRouter) {
      return `V2PersistentRouter:${moduleData.namespace}`;
    }
    const data = moduleData?.data;
    if (data instanceof V2PersistentRouter) {
      return `V2PersistentRouter:${data.namespace}`;
    }
    const type = data instanceof CommandBuilder ? "CommandBuilder" : data instanceof GroupBuilder ? "GroupBuilder" :
      data instanceof InteractionBuilder ? "InteractionBuilder" : "EventBuilder";
    if (data instanceof EventBuilder) {
      // Several files may listen to the same event name; only the same file loaded twice is a duplicate.
      return `${type}:${data.name}:${file}`;
    }
    if (data instanceof InteractionBuilder) {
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

  #assertValidModule(moduleData: any) {
    if (
      moduleData instanceof V2PersistentRouter ||
      moduleData?.data instanceof V2PersistentRouter
    ) {
      return;
    }

    if (!moduleData?.data) {
      throw new Error("Invalid module: missing data builder.");
    }

    const { data } = moduleData;
    if (!(data instanceof GroupBuilder)) {
      if (!(data instanceof CommandBuilder || data instanceof EventBuilder || data instanceof InteractionBuilder)) {
        throw new Error("Invalid module: unsupported data builder.");
      }
      if (typeof moduleData.code !== "function") {
        throw new Error(`Invalid module "${data.name || "unknown"}": missing code function.`);
      }
    }
    if (data instanceof InteractionBuilder && !Object.hasOwn(this.interactions, data.type)) {
      throw new Error(`Invalid interaction type: ${data.type}.`);
    }

    if (moduleData.data instanceof CommandBuilder) {
      if (!moduleData.data.name) throw new Error("Invalid command module: name is required.");
      if (!moduleData.data.description) throw new Error(`Invalid command "${moduleData.data.name}": description is required.`);
    }

    if (moduleData.data instanceof GroupBuilder) {
      if (!moduleData.data.name) throw new Error("Invalid group module: name is required.");
      if (!Array.isArray(moduleData.data.commands)) {
        throw new Error(`Invalid group "${moduleData.data.name}": commands must be an array.`);
      }
    }
  }

  #attachEvent(moduleData: any) {
    const eventData = moduleData.data;
    const key = `${eventData.name}:${randomUUID()}`;
    const handler = (...args: any[]) => {
      if (eventData.once) this.#eventHandlers.delete(key);
      return moduleData.code(this.client, ...args);
    };

    this.#eventHandlers.set(key, { eventName: eventData.name, handler });

    if (eventData.once) this.client.once(eventData.name, handler);
    else this.client.on(eventData.name, handler);

    return key;
  }

  #detachEvent(key: string) {
    const entry = this.#eventHandlers.get(key);
    if (!entry) return;
    this.client.off(entry.eventName, entry.handler);
    this.#eventHandlers.delete(key);
  }

  #storeInteraction(moduleData: any) {
    const records: { type: InteractionTypes; key: string; moduleData: any }[] = [];
    const interaction = moduleData.data;

    if (interaction.type === Interactions.AnyInteraction) {
      const key = randomUUID();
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

    const removed = new Set<any>();
    for (const { type, key, moduleData } of record.interactions) {
      if (key) {
        const bucket = (this.interactions as Record<string, Collection<string, any>>)[type];
        if (bucket && bucket.get(key) === moduleData) {
          bucket.delete(key);
        }
      } else removed.add(moduleData);
    }
    if (removed.size) {
      for (const [type, matchers] of this.interactionMatchers) {
        const filtered = matchers.filter(entry => !removed.has(entry));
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
    }
    for (const signature of record.signatures) {
      this.#loadedSignature.delete(signature);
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
    const absoluteDir = resolve(dir);
    // Serialize overlapping directory trees in request order, not I/O completion order.
    const pending: Promise<void>[] = [];
    for (const [path, done] of this.#loading) {
      if (contains(path, absoluteDir) || contains(absoluteDir, path)) pending.push(done);
    }
    let release!: () => void;
    const done = new Promise<void>(resolve => { release = resolve; });
    this.#loading.set(absoluteDir, done);
    try {
      if (pending.length) await Promise.all(pending);
      return await this.#loadDirectory(absoluteDir, reload);
    } finally {
      if (this.#loading.get(absoluteDir) === done) this.#loading.delete(absoluteDir);
      release();
    }
  }

  async #loadDirectory(absoluteDir: string, reload: boolean) {
    if (!reload && this.#dirRecords.has(absoluteDir)) {
      throw new Error(`Directory already loaded: ${absoluteDir}. Pass reload=true to reload it.`);
    }
    const modules: any[] = [];
    const { collected, cacheKeys } = await collectModules(absoluteDir, reload);

    // Validate the entire replacement before detaching any live handlers.
    const replaced = new Set<string>();
    const directories: string[] = [];
    if (reload) {
      for (const [loadedDir, record] of this.#dirRecords) {
        if (!contains(absoluteDir, loadedDir)) continue;
        directories.push(loadedDir);
        for (const signature of record.signatures) replaced.add(signature);
      }
    }
    const signatures = new Set<string>();
    for (const { module, file } of collected) {
      this.#assertValidModule(module);
      const signature = this.#moduleSignature(module, file);
      if (signatures.has(signature) || (this.#loadedSignature.has(signature) && !replaced.has(signature))) {
        throw new Error(`Duplicate module detected for ${signature}.`);
      }
      signatures.add(signature);
    }
    for (const directory of directories) {
      for (const key of this.#dirRecords.get(directory)!.cacheKeys) {
        if (!cacheKeys.has(key)) delete require.cache[key];
      }
      this.#unloadDirectory(directory);
    }
    for (const signature of signatures) this.#loadedSignature.add(signature);

    const record: DirRecord = {
      cacheKeys,
      signatures: [...signatures],
      eventKeys: [],
      routerNamespaces: [],
      normal: [],
      groups: [],
      interactions: [],
    };

    for (const { module: moduleData } of collected) {
      if (
        moduleData instanceof V2PersistentRouter ||
        moduleData.data instanceof V2PersistentRouter
      ) {
        const router =
          moduleData instanceof V2PersistentRouter ? moduleData : moduleData.data;
        if (typeof this.client.registerPersistentRouter === "function") {
          this.client.registerPersistentRouter(router);
        } else {
          this.client.persistentRouters?.set?.(router.namespace, router);
        }
        record.routerNamespaces.push(router.namespace);
        modules.push(moduleData);
        continue;
      }

      if (moduleData.data instanceof EventBuilder) {
        record.eventKeys.push(this.#attachEvent(moduleData));
        modules.push(moduleData);
        continue;
      }

      if (moduleData.data instanceof InteractionBuilder) {
        record.interactions.push(...this.#storeInteraction(moduleData));
        modules.push(moduleData);
        continue;
      }

      if (moduleData.data instanceof CommandBuilder) {
        if (!this.commands.normal) this.commands.normal = new Collection();
        this.commands.normal.set(moduleData.data.name, moduleData);
        record.normal.push(moduleData.data.name);
        modules.push(moduleData);
        continue;
      }

      if (moduleData.data instanceof GroupBuilder) {
        if (!this.commands.group) this.commands.group = new Collection();
        this.commands.group.set(moduleData.data.name, moduleData);
        record.groups.push(moduleData.data.name);
        modules.push(moduleData);
      }
    }

    this.#dirRecords.set(absoluteDir, record);
    return modules;
  }

  walkCommands(sorter?: (a: Command<Types>, b: Command<Types>) => number): CommandHelpingObject[] {
    const output: CommandHelpingObject[] = [];

    for (const command of this.commands.normal?.values() ?? []) {
      output.push({ ...command, group: null });
    }

    if (this.commands.group) {
      for (const group of this.commands.group.values()) {
        for (const command of group.data.commands) {
          output.push({ ...command, group });
        }
      }
    }

    return sorter ? output.sort(sorter) : output;
  }

  /**
   * Builds all application command payloads (ChatInput slash commands + User/Message Context Menus)
   * and applies the configured localization hook if set.
   */
  async buildApplicationCommands(): Promise<Record<string, any>[]> {
    return buildApplicationCommands(this);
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
      await this.rest.put(Routes.applicationCommands(this.client.user.id), { body: payload });
      return payload;
    }

    await syncGuilds(this.rest, this.client.user.id, guildIDs, payload);

    return payload;
  }
}

export { Loader };
