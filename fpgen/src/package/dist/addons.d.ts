/**
 * Default addons. Each browser release bundles them, extracted, under
 * addons/<name>/ beside its binary (browser/scripts/fetch-ubo.py).
 */
export declare const DefaultAddons: {
    readonly UBO: "UBO";
};
export type DefaultAddon = keyof typeof DefaultAddons;
/**
 * Confirms that the addon paths are valid.
 */
export declare function confirmPaths(paths: string[]): void;
/**
 * Returns the path to the addon the build at executablePath bundles.
 */
export declare function getAddonPath(addonName: string, executablePath: string): string;
/**
 * Adds the default addons the build at executablePath bundles, minus any
 * specified in excludeList, to addonsList.
 */
export declare function addDefaultAddons(addonsList: string[], excludeList: DefaultAddon[] | undefined, executablePath: string): void;
