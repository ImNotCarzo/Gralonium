export interface CollectedModule {
    module: any;
    file: string;
}
export declare function collectModules(dir: string, reload: boolean): Promise<{
    collected: CollectedModule[];
    cacheKeys: Set<string>;
}>;
