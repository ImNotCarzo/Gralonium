import { ClientEvents } from "discord.js";
export interface EventDataBuilder {
    name: keyof ClientEvents;
    once: boolean;
    description?: string;
}
// Constructor declarativo para registrar listeners de eventos en el Loader.
class EventBuilder {
  name: string;
  once: boolean;
  description: string;

  constructor(options?: EventDataBuilder) {
    this.name = options?.name ?? "";
    this.once = options?.once ?? false;
    this.description = options?.description ?? "...";
  }

  toJSON(): { name: string; description: string; } {
    return {
      name: this.name,
      description: this.description,
    };
  }
}

export { EventBuilder };
