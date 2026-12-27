"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EventBuilder = void 0;
// Constructor declarativo para registrar listeners de eventos en el Loader.
class EventBuilder {
    name;
    once;
    description;
    constructor(options) {
        this.name = options?.name ?? "";
        this.once = options?.once ?? false;
        this.description = options?.description ?? "...";
    }
    toJSON() {
        return {
            name: this.name,
            description: this.description,
        };
    }
}
exports.EventBuilder = EventBuilder;
//# sourceMappingURL=EventBuilder.js.map