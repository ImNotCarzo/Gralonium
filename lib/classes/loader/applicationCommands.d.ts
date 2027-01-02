import type { Loader } from "../Loader.js";
import type { REST } from "discord.js";
type Payload = Record<string, any>;
/** Produce fresh payloads each time: localizers may mutate their input. */
export declare function buildApplicationCommands(loader: Loader): Promise<Payload[]>;
/** Bound simultaneous REST requests without serializing small syncs. */
export declare function syncGuilds(rest: REST, clientId: string, guildIDs: string[], body: Payload[]): Promise<void>;
export {};
