import type { Gralonium } from "../Client.js";
import type { Loader } from "../Loader.js";
export declare function findSlashCommand(loader: Loader, interaction: any): {
    command: {
        data: import("../builders/CommandBuilder.js").CommandBuilder;
        params?: import("../builders/ParamsBuilder.js").ParamsBuilder;
        plugins?: import("../Loader.js").Plugin[];
        code: (ctx: import("../Context.js").Context) => Promise<void>;
    };
    group: {
        data: import("../builders/GroupBuilder.js").GroupBuilder;
    };
} | {
    command: {
        data: import("../builders/CommandBuilder.js").CommandBuilder;
        params?: import("../builders/ParamsBuilder.js").ParamsBuilder;
        plugins?: import("../Loader.js").Plugin[];
        code: (ctx: import("../Context.js").Context) => Promise<void>;
    };
    group: null;
} | null;
export declare function routeComponent(bot: Gralonium, interaction: any): Promise<void>;
