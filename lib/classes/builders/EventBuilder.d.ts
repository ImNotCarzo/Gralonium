import { ClientEvents } from "discord.js";
export interface EventDataBuilder {
    name: keyof ClientEvents;
    once: boolean;
    description?: string;
}
declare class EventBuilder {
    name: string;
    once: boolean;
    description: string;
    constructor(options?: EventDataBuilder);
    toJSON(): {
        name: string;
        description: string;
    };
}
export { EventBuilder };
