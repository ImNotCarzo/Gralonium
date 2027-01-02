import type { Loader } from "../Loader.js";
export declare function resolvePrefix(content: string, prefixes: string | string[]): string | null;
/** Only inspect the two routing tokens. Preserve the untouched tail for quoted arguments. */
export declare function resolvePrefixRoute(loader: Loader, body: string): {
    command: {
        data: import("../builders/CommandBuilder.js").CommandBuilder;
        params?: import("../builders/ParamsBuilder.js").ParamsBuilder;
        plugins?: import("../Loader.js").Plugin[];
        code: (ctx: import("../Context.js").Context) => Promise<void>;
    };
    group: {
        data: import("../builders/GroupBuilder.js").GroupBuilder;
    };
    argsBody: string;
} | {
    command: {
        data: import("../builders/CommandBuilder.js").CommandBuilder;
        params?: import("../builders/ParamsBuilder.js").ParamsBuilder;
        plugins?: import("../Loader.js").Plugin[];
        code: (ctx: import("../Context.js").Context) => Promise<void>;
    };
    group: null;
    argsBody: string;
} | null;
