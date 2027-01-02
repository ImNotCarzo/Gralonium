import type { ContainerBuilder } from "discord.js";
import type { ComponentsV2Builder } from "../ComponentsV2Builder.js";
export declare function initBuilderClass(ctor: typeof ComponentsV2Builder): void;
export declare function createBuilder(...args: ConstructorParameters<typeof ComponentsV2Builder>): ComponentsV2Builder;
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
    lastKindByTarget: {
        inside: string | null;
        outside: string | null;
    };
}
export declare function initBuilderState(target: object, state: V2BuilderState): V2BuilderState;
export declare function getBuilderState(target: object): V2BuilderState;
