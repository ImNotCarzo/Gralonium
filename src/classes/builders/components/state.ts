import type { ContainerBuilder } from "discord.js";
import type { ComponentsV2Builder } from "../ComponentsV2Builder.js";

// The public builder supplies its constructor once. Internal templates and
// standalone collapsibles can then create children without importing their parent.
let Builder: typeof ComponentsV2Builder;
export function initBuilderClass(ctor: typeof ComponentsV2Builder) {
  Builder = ctor;
}

export function createBuilder(...args: ConstructorParameters<typeof ComponentsV2Builder>): ComponentsV2Builder {
  return new Builder(...args);
}

/**
 * Internal container descriptor tracked by the builder until serialization.
 */
export interface V2ContainerEntry {
  kind: "container";
  builder: ContainerBuilder;
  items: any[];
  hasContent: boolean;
  hasOverflow: boolean;
  hasCollapsible: boolean;
  attached: boolean;
  [key: string]: any;
}

/**
 * Mutable state of a `ComponentsV2Builder` instance. Kept in a module-level `WeakMap`
 * so serializer / block / interaction modules can operate on it without exposing
 * private `#` fields across modules.
 */
export interface V2BuilderState {
  topLevel: any[];
  activeContainerEntry: V2ContainerEntry;
  placement: "inside" | "outside";
  currentRowItems: any[];
  currentRowPlacement: any;
  files: any[];
  defaultSafeMentions: boolean;
  disallowCollapsible: boolean;
  lastKindByTarget: { inside: string | null; outside: string | null };
}

const STATES = new WeakMap<object, V2BuilderState>();

export function initBuilderState(target: object, state: V2BuilderState): V2BuilderState {
  STATES.set(target, state);
  return state;
}

export function getBuilderState(target: object): V2BuilderState {
  const state = STATES.get(target);
  if (!state) {
    throw new TypeError("[ComponentsV2Builder] Builder state has not been initialised.");
  }
  return state;
}
