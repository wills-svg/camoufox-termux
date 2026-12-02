import { Geolocation } from "./locales.js";
export declare const GEOIP_DIR: string;
export declare const MMDB_DIR: string;
export declare const GEOIP_CONFIG: string;
export interface GeoIPRepo {
    name: string;
    urls: Record<string, string | string[]>;
    paths: Record<string, string>;
    extract?: boolean;
    deprecated?: boolean;
    [key: string]: any;
}
/** A reader over an mmdb file: maxminddb.Reader's `get` and `metadata`. */
export interface MmdbReader {
    get(ip: string): any;
    metadata?: {
        buildEpoch: Date;
    };
    close?(): void;
}
/**
 * Whether the mmdb reader is available. Python gates this on the optional
 * `maxminddb` import (`pip install camoufox[geoip]`); here it is the optional
 * `maxmind` package.
 */
export declare function allowGeoip(): boolean;
/**
 * Injection points (tests replace them): opening an mmdb, and downloading.
 */
export declare const geoipDeps: {
    openDatabase(mmdbPath: string): Promise<MmdbReader>;
    downloadMmdb: (source?: string) => Promise<void>;
};
/**
 * Load GeoIP repos and default name from repos.yml.
 */
export declare function loadGeoipRepos(): [GeoIPRepo[], string];
/**
 * Get GeoIP config by name from repos.yml. If omitted, uses the default.
 */
export declare function getGeoipConfigByName(name?: string | null): GeoIPRepo;
/**
 * Warn that a GeoIP source is deprecated and name the default to use instead.
 */
export declare function warnIfDeprecated(config: GeoIPRepo): void;
/**
 * Load the active GeoIP config from disk, falling back to the repos.yml default.
 *
 * A saved deprecated source that the user did not pick explicitly (every
 * cache written before the default changed) resolves to the default.
 */
export declare function loadGeoipConfig(): GeoIPRepo;
/**
 * Save the active GeoIP source name to disk. `explicit` records that the user
 * chose it, so a later default change does not move them off it.
 */
export declare function saveGeoipConfig(config: GeoIPRepo, explicit?: boolean): void;
/**
 * Get the path to the mmdb file for the specified IP version.
 */
export declare function getMmdbPath(ipVersion?: string, config?: GeoIPRepo): string;
/**
 * Checks that the mmdb reader is available.
 */
export declare function geoipAllowed(): void;
/**
 * Downloads the GeoIP database(s) to geoip/mmdb/. A named `source` becomes
 * the user's explicit choice unless `activate` is false.
 */
export declare function downloadMmdb(source?: string, progressCallback?: (downloaded: number, total: number) => void, activate?: boolean): Promise<void>;
/**
 * Check if the GeoIP database needs an update: its data was built over
 * UPDATE_DAYS ago and it was last downloaded over RECHECK_DAYS ago.
 *
 * This reads the build date rather than the file's age, so a source that
 * keeps serving an old build is noticed.
 */
export declare function needsUpdate(config?: GeoIPRepo): Promise<boolean>;
/**
 * Gets the geolocation for an IP address.
 */
export declare function getGeolocation(ip: string, geoipDb?: string): Promise<Geolocation>;
