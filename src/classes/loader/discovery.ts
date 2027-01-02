import { readdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { GroupBuilder } from "../builders/GroupBuilder.js";
import { EventBuilder } from "../builders/EventBuilder.js";
import { V2PersistentRouter } from "../views/V2PersistentRouter.js";

// TypeScript otherwise rewrites import() to require() in CommonJS output.
const importESM = new Function("specifier", "return import(specifier)") as (specifier: string) => Promise<any>;
let revision = 0;

export interface CollectedModule {
  module: any;
  file: string;
}

async function discover(dir: string, files: string[]) {
  const entries = await readdir(dir, { withFileTypes: true });
  // Preserve deterministic registration/alias precedence across platforms.
  entries.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
  for (const entry of entries) {
    if (entry.isDirectory()) await discover(join(dir, entry.name), files);
    else if (/\.(?:c|m)?js$/.test(entry.name)) files.push(join(dir, entry.name));
  }
}

function isDirectModule(item: any): boolean {
  return item instanceof V2PersistentRouter || item?.data instanceof GroupBuilder ||
    (typeof item?.code === "function" && Boolean(item.data || item.name));
}

function normalize(item: any) {
  if (!item || typeof item !== "object") return null;
  if (item instanceof V2PersistentRouter) return item;
  if (!item.data && typeof item.name === "string" && typeof item.code === "function") {
    return { data: new EventBuilder({ name: item.name, once: Boolean(item.once), description: item.description }), code: item.code };
  }
  return item;
}

export async function collectModules(dir: string, reload: boolean) {
  const files: string[] = [];
  try {
    await discover(dir, files);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") throw new Error(`Path not found: ${dir}`);
    throw error;
  }

  // A per-load parent avoids retaining old modules via this file's module.children.
  const load = createRequire(__filename);
  const cacheKeys = new Set<string>();
  for (const file of files) {
    if (file.endsWith(".mjs")) continue;
    const key = load.resolve(file);
    cacheKeys.add(key);
    if (reload) delete load.cache[key];
  }
  const suffix = reload ? `?reload=${++revision}` : "";
  const collected: CollectedModule[] = [];
  for (const file of files) {
    const exports = file.endsWith(".mjs") ? await importESM(pathToFileURL(file).href + suffix) : load(file);
    // Support both exports.data = { data, code } and module.exports = { data, code }.
    const exported = exports?.default ?? exports;
    const data = exports?.data ?? exported?.data;
    // Helper files can export arbitrary arrays; only infer a batch for module-shaped entries.
    const direct = Array.isArray(exported)
      ? exported.every(item => isDirectModule(item) || item?.data instanceof V2PersistentRouter)
      : isDirectModule(exported);
    const mod = direct ? exported : data;
    if (!mod) continue;
    for (const item of Array.isArray(mod) ? mod : [mod]) {
      const module = normalize(item);
      if (module) collected.push({ module, file });
    }
  }
  return { collected, cacheKeys };
}
