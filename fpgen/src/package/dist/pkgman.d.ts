import type { Writable } from "node:stream";
/**
 * Ensure Firefox's Linux application directory exists before startup.
 *
 * Firefox probes ~/.camoufox even when Playwright supplies a temporary profile.
 * On a read-only HOME -- the normal shape for a container that bakes the bundle
 * in as root and runs as a non-root user -- a missing directory makes startup
 * stall with no diagnostic, surfacing as a launch timeout rather than as a
 * permissions error. An existing directory may itself still be read-only, which
 * is fine: Firefox only needs it to be there.
 */
export declare function ensureBrowserProfileDir(env?: Record<string, unknown>): string | undefined;
/**
 * Parse a semver string into a comparable tuple.
 */
export declare function parseSemver(version: string): number[];
/**
 * A comparable browser version string (up to 5 parts).
 */
export declare class Version {
    readonly build: string;
    readonly version?: string;
    readonly sortedRel: number[];
    constructor(build: string, version?: string);
    get fullString(): string;
    /** Whether the build channel is alpha (like "alpha.26"). */
    get isAlpha(): boolean;
    compare(other: Version): number;
    equals(other: Version): boolean;
    lessThan(other: Version): boolean;
    greaterOrEqual(other: Version): boolean;
    isSupported(): boolean;
    /**
     * Read the version from version.json at the given path.
     */
    static fromPath(dir?: string): Version;
    static buildMinMax(): [Version, Version];
}
export declare const VERSION_MIN: Version, VERSION_MAX: Version;
/**
 * Seams the Python tests reach with monkeypatch (VERSION_MIN,
 * _resolved_playwright_version, CamoufoxFetcher). Production code never
 * reassigns these.
 */
export declare const pkgmanDeps: {
    versionMin: () => Version;
    resolvedPlaywrightVersion: () => number[] | null;
    /** The fetcher the auto-install path runs `install()` on. */
    newFetcher: () => Promise<{
        install(): Promise<unknown>;
    }>;
};
/**
 * The resolved playwright-core version string, or null when it cannot be read.
 * The Python twin asks importlib.metadata for `playwright`; the npm package
 * that plays that role here is playwright-core.
 */
export declare function resolvedPlaywrightVersionRaw(): string | null;
/** An installed npm package's version, or null if it cannot be read. */
export declare function installedPackageVersion(name: string): string | null;
/** The installed Playwright version, or null if it cannot be determined. */
export declare function resolvedPlaywrightVersion(): number[] | null;
/** The installed Playwright version for messages ("the installed version"
 *  when it cannot be read). */
export declare function resolvedPlaywrightVersionStr(): string;
/**
 * The lowest browser build this install can actually talk to.
 *
 * VERSION_MIN, raised by whatever the resolved Playwright requires. When the
 * Playwright version cannot be read we fall back to VERSION_MIN rather than
 * assuming the worst: a spurious forced re-download is worse than leaving a
 * working install alone, and package.json caps Playwright anyway.
 */
export declare function effectiveVersionMin(): Version;
/** One `versions:` entry of a browser repo in repos.yml. */
export interface BrowserVersionConstraint {
    python_library?: {
        min?: string;
        max?: string;
    };
    /** Absent means "assume every build is supported". */
    browser?: {
        stable?: {
            min?: string;
            max?: string;
        };
        prerelease?: {
            min?: string;
            max?: string;
        };
        min?: string;
        max?: string;
    } | null;
}
/** One `browsers:` entry of repos.yml. */
export interface BrowserRepoEntry {
    /** Primary repo first, then fallbacks: a comma-separated string or a list. */
    repo: string | string[];
    name: string;
    pattern?: string;
    versions?: BrowserVersionConstraint[];
}
/**
 * Configuration for a Camoufox repository.
 */
export declare class RepoConfig {
    repos: string[];
    name: string;
    pattern: string;
    stableMin?: string;
    stableMax?: string;
    prereleaseMin?: string;
    prereleaseMax?: string;
    constructor(init: {
        repos: string[];
        name: string;
        pattern: string;
        stableMin?: string;
        stableMax?: string;
        prereleaseMin?: string;
        prereleaseMax?: string;
    });
    /** Primary GitHub repo. */
    get repo(): string;
    static loadRepos(spoofLibraryVersion?: string): RepoConfig[];
    static getDefaultName(): string;
    static fromEntry(entry: BrowserRepoEntry, spoofLibraryVersion?: string): RepoConfig;
    static getDefault(): RepoConfig;
    static findByName(name: string): RepoConfig | undefined;
    getOsName(spoofOs?: string): string;
    getArch(spoofArch?: string): string;
    /**
     * Build the asset regex from the config pattern string.
     */
    buildPattern(spoofOs?: string, spoofArch?: string): RegExp;
    /**
     * Check if a build is within the supported range for its channel.
     */
    isVersionSupported(version: Version, isPrerelease?: boolean): boolean;
}
export interface GitHubAsset {
    name: string;
    browser_download_url: string;
    id?: number;
    size?: number;
    updated_at?: string;
    created_at?: string;
    digest?: string;
}
export interface GitHubRelease {
    prerelease?: boolean;
    assets: GitHubAsset[];
}
/** Whether this library speaks a browser's declared interface. */
export declare function interfaceSupported(iface: number): boolean;
/**
 * The browser interface a GitHub release declares in its manifest.json. A
 * release without a manifest, or a manifest without the field, predates the
 * field and is interface 1.
 */
export declare function releaseInterface(release: GitHubRelease): Promise<number>;
/** The interface recorded in an install's version.json at install time. */
export declare function installedInterface(installPath: string): number;
/** Why a browser needs a newer package, and the command that gets one. */
export declare function upgradeMessage(version: Version, iface: number): string;
export declare function incompatibleMessage(version: Version, iface: number): string;
/** A build the last `camoufox sync` found that needs a newer package. */
export interface IncompatibleBuild {
    repo: string;
    version: string;
    build: string;
    interface: number;
}
/**
 * Warn once when the last `camoufox sync` found a browser release that needs
 * a newer package. Reads the sync cache, so a launch makes no request.
 */
export declare function warnIfPackageOutdated(): void;
/** Test hook: forget that the warning was already issued. */
export declare function resetOutdatedWarning(): void;
/**
 * Information about an available Camoufox version on GitHub.
 */
export declare class AvailableVersion {
    version: Version;
    url: string;
    isPrerelease: boolean;
    assetId?: number;
    assetSize?: number;
    assetUpdatedAt?: string;
    sha256?: string;
    assetCreatedAt?: string;
    interface: number;
    constructor(init: {
        version: Version;
        url: string;
        isPrerelease: boolean;
        assetId?: number;
        assetSize?: number;
        assetUpdatedAt?: string;
        sha256?: string;
        assetCreatedAt?: string;
        interface?: number;
    });
    /** First 8 hex chars of the sha256, or empty when unknown. */
    get sha8(): string;
    get display(): string;
    toMetadata(): Record<string, any>;
}
/**
 * Handles fetching and installing Camoufox.
 */
export declare class CamoufoxFetcher {
    githubRepos: string[];
    githubRepo: string;
    isPrerelease: boolean;
    repoConfig: RepoConfig;
    arch: string;
    pattern: RegExp;
    installedSha256?: string;
    installedCreatedAt?: string;
    installedInterface: number;
    _versionObj?: Version;
    _selectedVersion?: AvailableVersion;
    _url?: string;
    constructor(repoConfig?: RepoConfig, selectedVersion?: AvailableVersion);
    /**
     * The Python constructor calls fetch_latest() inline; downloads are async in
     * JS, so callers do `await new CamoufoxFetcher().init()` instead.
     */
    init(): Promise<this>;
    /** First 8 hex chars of the installed asset sha, or empty. */
    get installedSha8(): string;
    /**
     * Match a release asset against version constraints, OS, and arch.
     */
    checkAsset(asset: GitHubAsset, release?: GitHubRelease): [Version, string] | null;
    /**
     * Whether a release whose asset checkAsset() matched may be used. The
     * Python twin decides this inside check_asset(); reading a manifest is
     * async here, so it is a separate step.
     */
    acceptRelease(release: GitHubRelease, [version]: [Version, string]): Promise<boolean>;
    missingAssetError(): never;
    protected getReleases(githubRepo: string): Promise<GitHubRelease[]>;
    /**
     * Fetch the first matching release asset, trying fallback repos on failure.
     */
    getAsset(): Promise<[Version, string]>;
    getPlatformArch(): string;
    /**
     * Fetch the latest camoufox release for the current platform.
     */
    fetchLatest(): Promise<void>;
    static downloadFile(file: Writable, url: string): Promise<void>;
    /**
     * Download and install camoufox to a versioned subdirectory.
     */
    install(replace?: boolean): Promise<boolean>;
    get url(): string;
    get version(): string;
    get build(): string;
    get verstr(): string;
}
/**
 * Fetch all supported versions from GitHub for the current platform. With
 * includeIncompatible, builds that need a newer package are returned too
 * (check `interfaceSupported(v.interface)`) instead of being reported.
 */
export declare function listAvailableVersions(repoConfig?: RepoConfig, includePrerelease?: boolean, spoofOs?: string, spoofArch?: string, includeIncompatible?: boolean): Promise<AvailableVersion[]>;
/**
 * The supported builds the release tagged `tag` holds for this platform, read
 * with one API call per repo of the source. Empty when no repo has the tag.
 */
export declare function taggedVersions(repoConfig: RepoConfig, tag: string): Promise<AvailableVersion[]>;
/**
 * Get the full version string of the active install.
 */
export declare function installedVerStr(fromDir?: string): string;
/**
 * Whether INSTALL_DIR's root holds a supported build.
 *
 * Only the pre-multiversion flat layout wrote version.json at the root; the
 * versioned layout keeps it under browsers/<repo>/<version>/. A missing root
 * version.json means "no legacy install here", so the caller should fall
 * through to a fetch rather than raise. The alpha.1 floor masked this: no
 * install was ever unsupported, so this branch was never reached.
 */
export declare function rootInstallSupported(): boolean;
/**
 * Full path to the active camoufox folder.
 *
 * This is the Python twin's camoufox_path(download_if_missing=False): it is
 * called from synchronous path helpers, and a download is asynchronous in JS.
 * `ensureCamoufoxInstalled()` is the download_if_missing=True half;
 * `launchOptions()` awaits it before any path lookup, so first-run
 * auto-download behaviour is preserved.
 */
export declare function camoufoxPath(): string;
/**
 * Resolve the active browser, downloading it first when nothing usable is
 * installed. The async counterpart to the Python twin's camoufox_path().
 */
export declare function ensureCamoufoxInstalled(): Promise<string>;
/**
 * A file the build ships, found from its executable: beside it, or in
 * Contents/Resources when the executable is a macOS app bundle's Contents/MacOS/.
 */
export declare function buildFile(executablePath: string, name: string): string;
/** Get the path to a file in the camoufox directory. */
export declare function getPath(file: string): string;
/**
 * Get the path to the camoufox executable.
 */
export declare function launchPath(browserPath?: string): string;
/**
 * The executable of the installed build `specifier` names (the `browser`
 * launch option). Like `camoufox set`, it overrides the pairing: it never
 * downloads, and it warns when the build is not the paired one.
 */
export declare function selectedLaunchPath(specifier: string): string;
export type ProgressCallback = (downloaded: number, total: number) => void;
/**
 * Download a file from the given URL. Streams into `buffer` when one is given,
 * otherwise accumulates and returns the bytes.
 *
 * An HTTP error raises requests' "<status> Client Error: ... for url: ..."
 * message, like the Python twin; see request() for network failures.
 */
export declare function webdl(url: string, desc?: string, bar?: boolean, buffer?: Writable | null, { progressCallback }?: {
    progressCallback?: ProgressCallback;
}): Promise<Buffer>;
/**
 * Check a downloaded file against its expected sha256 digest.
 *
 * Takes the downloaded bytes or the path of the file they were written to.
 * Raises CorruptedDownload on mismatch. Skips (with a warning) when no digest
 * is known, so installs from sources that publish no digest still work.
 */
export declare function verifySha256(buffer: Buffer | Uint8Array | string, expected: string | null | undefined, desc?: string): void;
/**
 * Extract a zip file to the given path.
 */
export declare function unzip(zipFile: Buffer | string, extractPath: string, desc?: string, bar?: boolean): void;
/**
 * chmod -R 755 on POSIX so the freshly-extracted binaries are executable.
 * (The zip does not carry usable permission bits on every platform.)
 */
export declare function makeExecutable(dir: string): void;
/**
 * Format an asset timestamp as "Mon D", or "Mon D, YYYY" when the year differs.
 */
export declare function formatAssetDate(iso?: string, now?: Date): string;
