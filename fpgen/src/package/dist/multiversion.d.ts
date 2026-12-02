import { type AvailableVersion, type CamoufoxFetcher, Version } from "./pkgman.js";
export declare const BROWSERS_DIR: string;
export declare const CONFIG_FILE: string;
export declare const REPO_CACHE_FILE: string;
export declare const COMPAT_FLAG: string;
export interface CamoufoxConfig {
    active_version?: string | null;
    channel?: string;
    pinned?: string;
    pinned_sha?: string;
    geoip?: string;
    [key: string]: unknown;
}
/**
 * Load user config from disk, or return an empty object.
 */
export declare function loadConfig(): CamoufoxConfig;
/**
 * Get the default repo's stable channel string (like official/stable).
 */
export declare function getDefaultChannel(): string;
/**
 * Save user config to disk.
 */
export declare function saveConfig(config: CamoufoxConfig): void;
export interface CachedVersion {
    version: string;
    build: string;
    url: string;
    is_prerelease?: boolean;
    asset_id?: number;
    asset_size?: number;
    asset_updated_at?: string;
    sha256?: string;
    created_at?: string;
    interface?: number;
}
export interface RepoCache {
    repos?: Array<{
        name: string;
        versions?: CachedVersion[];
    }>;
    [key: string]: unknown;
}
/**
 * Load cached repo data from disk.
 */
export declare function loadRepoCache(): RepoCache;
/**
 * Save repo cache to disk.
 */
export declare function saveRepoCache(cache: RepoCache): void;
/**
 * Keep one cache entry per version-build, the newest by created_at.
 */
export declare function latestPerBuild(versions: CachedVersion[]): CachedVersion[];
/**
 * Information about an installed Camoufox version.
 */
export declare class InstalledVersion {
    repoName: string;
    version: Version;
    path: string;
    isActive: boolean;
    isPrerelease: boolean;
    assetId?: number;
    assetSize?: number;
    assetUpdatedAt?: string;
    sha256?: string;
    createdAt?: string;
    constructor(init: {
        repoName: string;
        version: Version;
        path: string;
        isActive?: boolean;
        isPrerelease?: boolean;
        assetId?: number;
        assetSize?: number;
        assetUpdatedAt?: string;
        sha256?: string;
        createdAt?: string;
    });
    /** Folder name, e.g. 150.0.2-beta.25-8020db3b. */
    get folderName(): string;
    /** Path relative to INSTALL_DIR, e.g. browsers/official/150.0.2-beta.25. */
    get relativePath(): string;
    /** Channel display string (like official/stable/134.0.2-beta.20). */
    get channelPath(): string;
    /**
     * Compare with an available version and return change indicators.
     */
    getChanges(available: AvailableVersion): string[];
}
/**
 * The install folder for a catalog item: version-build-sha8/, else a legacy
 * version-build/ when its sha matches or `count` says the item is unambiguous.
 */
export declare function findInstall(versionBuild: string, sha256: string | undefined, installed: InstalledVersion[], count?: number): InstalledVersion | null;
/**
 * Scan browsers/ for installed versions, sorted by repo then version descending.
 */
export declare function listInstalled(): InstalledVersion[];
/**
 * Get the path to the active version, or null if no version is active.
 */
export declare function getActivePath(): string | null;
/**
 * Set the active version by its relative path.
 */
export declare function setActive(relativePath: string): void;
/**
 * Find an installed version by path, build, full version, or repo/build.
 */
export declare function findInstalledVersion(specifier: string): string | null;
/**
 * Install to browsers/{repoName}/{version}-{build}-{sha8}; the suffix is
 * omitted when the release carries no sha.
 */
export declare function installVersioned(fetcher: CamoufoxFetcher, replace?: boolean): Promise<boolean>;
/**
 * Remove a specific version installation.
 */
export declare function removeVersion(versionPath: string): boolean;
/**
 * Short tag to tell coexisting installs apart: date, else sha8.
 */
export declare function installedLabel(iv: InstalledVersion): string;
/**
 * Print installed versions as a tree.
 */
export declare function printTree(showHeader?: boolean, showPaths?: boolean): void;
