import { addDefaultAddons, confirmPaths, type DefaultAddon } from "./addons.js";
import { hasDisplay, largestDisplay } from "./display.js";
import { clampScreenToDisplay, clampWindowDimensions, clampWindowPosition, fixHardwareConcurrency, fixNavigatorArch, followBaselineProtection, fromFpgen, fromPreset, generateFingerprint, generateRandomFontSubset, generateRandomVoiceSubset, getRandomPreset, identitySalt, identitySeed, raiseScreenToModernFloor, Screen, setMediaDevicesDefaults } from "./fingerprints.js";
import { getGeolocation } from "./geolocation.js";
import { selectGpu } from "./gpudisplay.js";
import { type Gpu, hostGpu } from "./host_rendering.js";
import { type ProxyConfig, publicIP, publicIPv6 } from "./ip.js";
import { effectiveVersionMin, ensureBrowserProfileDir, ensureCamoufoxInstalled, getPath, launchPath, resolvedPlaywrightVersionStr, selectedLaunchPath } from "./pkgman.js";
import { VirtualDisplay } from "./virtdisplay.js";
type ListOrString = string | string[];
export type TargetOS = "mac" | "win" | "lin";
type EnvVars = Record<string, string | number | boolean>;
export declare const CACHE_PREFS: Record<string, any>;
export declare const WINDOWS_BEHAVIOUR_PREFS: Record<string, any>;
/** The host OS in fonts.json / target_os terms ('mac', 'win', 'lin'). */
declare function hostOsKey(): TargetOS | null;
/** shutil.disk_usage(path).total */
declare function diskTotal(p: string): number;
/**
 * Half the capacity of the disk a stock Firefox profile would live on, in KB.
 *
 * That is the number Gecko's own GetTemporaryStorageLimit() would compute on
 * this machine, and it is what `dom.quotaManager.temporaryStorage.fixedLimit`
 * takes. The disk a stock profile lives on, not the one Playwright's throwaway
 * profile lands on: on a host whose temp directory is a tmpfs, that profile
 * sits on a RAM-sized volume no real Firefox profile would.
 */
declare function stockProfileDiskCapacityKb(): number | null;
/**
 * Injection points: everything launchOptions() reaches outside this module.
 * Mirrors the names the Python tests monkeypatch on camoufox.utils.
 */
export declare const utilsDeps: {
    osName: () => TargetOS;
    installDir: () => string;
    hostOsKey: typeof hostOsKey;
    diskTotal: typeof diskTotal;
    stockProfileDiskCapacityKb: typeof stockProfileDiskCapacityKb;
    hasDisplay: typeof hasDisplay;
    largestDisplay: typeof largestDisplay;
    getScreenCons: (headless?: boolean) => Screen | null;
    print: (line: string) => void;
    ensureBrowserProfileDir: typeof ensureBrowserProfileDir;
    ensureCamoufoxInstalled: typeof ensureCamoufoxInstalled;
    addDefaultAddons: typeof addDefaultAddons;
    confirmPaths: typeof confirmPaths;
    installedVerStr: () => string;
    effectiveVersionMin: typeof effectiveVersionMin;
    resolvedPlaywrightVersionStr: typeof resolvedPlaywrightVersionStr;
    getPath: typeof getPath;
    launchPath: typeof launchPath;
    selectedLaunchPath: typeof selectedLaunchPath;
    identitySalt: typeof identitySalt;
    identitySeed: typeof identitySeed;
    generateFingerprint: (options: Parameters<typeof generateFingerprint>[0]) => Promise<Record<string, any>>;
    fromFpgen: typeof fromFpgen;
    fromPreset: typeof fromPreset;
    getRandomPreset: typeof getRandomPreset;
    fixNavigatorArch: typeof fixNavigatorArch;
    fixHardwareConcurrency: typeof fixHardwareConcurrency;
    followBaselineProtection: typeof followBaselineProtection;
    clampScreenToDisplay: typeof clampScreenToDisplay;
    clampWindowDimensions: typeof clampWindowDimensions;
    clampWindowPosition: typeof clampWindowPosition;
    raiseScreenToModernFloor: typeof raiseScreenToModernFloor;
    generateRandomFontSubset: typeof generateRandomFontSubset;
    generateRandomVoiceSubset: typeof generateRandomVoiceSubset;
    setMediaDevicesDefaults: typeof setMediaDevicesDefaults;
    hostGpu: typeof hostGpu;
    selectGpu: typeof selectGpu;
    firefoxGpus: (targetOs: string) => Promise<[string, string][]>;
    webglForGpu: (targetOs: string, vendor: string, renderer: string, seed?: import("python-random").Seed) => Promise<import("./webgl.js").WebGLData>;
    sampleWebglForScreen: (targetOs: string, width?: number | null | undefined, height?: number | null | undefined, seed?: import("python-random").Seed, cores?: number | null | undefined) => Promise<import("./webgl.js").WebGLData>;
    publicIp: typeof publicIP;
    publicIpv6: typeof publicIPv6;
    getGeolocation: typeof getGeolocation;
    validateConfig: (config: Record<string, any>, p?: string | null) => void;
    getEnvVars: (config: Record<string, any>, uaOs: string, p?: string | null) => EnvVars;
};
/**
 * json.dumps(value, ensure_ascii=True, separators=(',', ':')): compact, every
 * non-ASCII (and DEL) character \u-escaped, floats in Python's repr.
 */
export declare function pyJsonDumpsAscii(value: unknown): string;
/**
 * orjson.dumps(config): compact, UTF-8, insertion order. JavaScript has one
 * number type, so the Python int/float split is carried the way pycompat
 * carries it: a safe-integer number is an int, a bigint is an int beyond
 * 2**53, a PyFloat is an integral float, and any other number is a float.
 */
export declare function configJson(value: unknown): string;
/**
 * Warn when a caller's own binary is older than their Playwright needs.
 *
 * A managed install below the floor is simply upgraded (pkgman resolves it),
 * but `executable_path` deliberately bypasses that. That leaves the one
 * pairing nothing checks: an old build driven by Playwright >= 1.61, which
 * sends viewport fields the older Juggler schema rejects. Warns rather than
 * raises: the default no-viewport path still works on an old build. A build
 * with no version.json beside it tells us nothing, so it is left alone.
 */
export declare function warnIfExecutablePredatesPlaywright(executablePath?: string | null): void;
/**
 * Pass the launcher's Firefox prefs to browser/settings/camoufox.cfg, which applies them
 * at STARTUP (CAMOU_PREFS_1..N, chunked like CAMOU_CONFIG).
 *
 * Playwright's non-persistent launch writes no user.js: firefoxUserPrefs only
 * reach the browser at runtime, through juggler's Browser.enable, after
 * startup. Anything Gecko reads during startup therefore raced or never
 * applied.
 */
export declare function getPrefEnvVars(prefs: Record<string, any>): Record<string, string>;
/**
 * Gets the environment variables for Camoufox: the chunked CAMOU_CONFIG, plus
 * the Linux fontconfig pointer.
 *
 * `executablePath` is the caller's own executable, when they supplied one. The
 * bundled fontconfig is read from beside that binary rather than from the
 * managed install, the same way loadProperties() treats properties.json.
 */
export declare function getEnvVars(configMap: Record<string, any>, userAgentOs: string, executablePath?: string | null): EnvVars;
/**
 * Validates the config map.
 */
export declare function validateConfig(configMap: Record<string, any>, executablePath?: string | null): void;
/**
 * Validates the type of the value. (Python's bool is an int, so a boolean
 * passes the numeric checks there, and here.)
 */
export declare function validateType(value: any, expectedType: string): boolean;
/**
 * Validates that every `voices` entry is a complete voice object.
 */
export declare function validateVoices(voices: any): void;
/**
 * Gets the OS from the config if the user agent is set, otherwise returns the
 * OS of the current system.
 */
export declare function getTargetOs(config: Record<string, any>): TargetOS;
/**
 * Determines the OS from the user agent string.
 */
export declare function determineUaOs(userAgent: string): TargetOS;
/**
 * Determines a sane viewport size for Camoufox if being ran in headful mode.
 *
 * Bounds are CSS pixels, the unit Firefox lays its windows out in -- see
 * display.ts for why that differs from the monitor's physical size.
 */
export declare function getScreenCons(headless?: boolean): Screen | null;
/**
 * Checks if the target OS is valid.
 */
export declare function checkValidOs(osValue: ListOrString): void;
/**
 * Merges new keys/values from the source into the target, given that the key
 * does not exist in the target.
 */
export declare function mergeInto(target: Record<string, any>, source: Record<string, any>): void;
/**
 * Sets a new key/value into the target, given that the key does not exist.
 */
export declare function setInto(target: Record<string, any>, key: string, value: any): void;
/**
 * Checks if a domain is set in the config.
 */
export declare function isDomainSet(config: Record<string, any>, ...properties: string[]): boolean;
/** The CAMOU_CONFIG chunks of a set of launch options, reassembled in order. */
export declare function camouConfigBlob(fromOptions: Record<string, any>): string;
/**
 * The core count the browser must be pinned to for these launch options, or
 * null: the identity's navigator.hardwareConcurrency when this host can honour
 * it (see cpu_affinity), so a page measuring parallelism sees the reported
 * number.
 */
export declare function pinnedCoreCount(fromOptions: Record<string, any>): number | null;
/**
 * PID of the process that will spawn the browser (its children inherit the
 * CPU affinity set on it). Python's driver is a separate Node process;
 * playwright-core runs in this one.
 */
export declare function driverPid(): number;
/**
 * Whether the CAMOU_CONFIG in a set of launch options spoofs any window
 * dimension. The config is chunked across CAMOU_CONFIG_<n> env vars, so
 * reassemble it in index order before looking.
 */
export declare function spoofsWindowDimensions(fromOptions: Record<string, any>): boolean;
/**
 * Playwright emulates four media features on every context it creates, whether
 * or not the caller asked: `colorScheme` defaults to "light" and reducedMotion /
 * forcedColors / contrast to their no-preference values. That is an override,
 * not a passthrough -- the page then reports it whatever the host is set to. The
 * JS API's `null` (Python's "no-override") is Playwright's own opt-out: it sends
 * no emulation at all and the browser answers from the host.
 */
export declare const STOCK_MEDIA_DEFAULTS: {
    readonly colorScheme: null;
    readonly reducedMotion: null;
    readonly forcedColors: null;
    readonly contrast: null;
};
/**
 * Default newPage()/newContext() to the host's own media features.
 *
 * Explicit colorScheme / reducedMotion / forcedColors / contrast from the caller
 * always wins; this only replaces Playwright's silent defaults.
 */
export declare function attachStockMediaDefaults<T>(target: T): T;
/**
 * Warn when newPage()/newContext() asks for isMobile: Camoufox only has desktop
 * identities, and Juggler ignores the option (TargetRegistry.js).
 */
export declare function attachDesktopOnlyWarning<T>(target: T): T;
/** The machine a browser's contexts must claim: its OS and, if hardware, its GPU. */
export type HostIdentity = [TargetOS | null, Gpu | null];
/**
 * Whether the canvas is covered, and the host GPU the identity claims.
 *
 * The canvas renders on the host, so the identity claims the host's GPU when it
 * can: on the host's OS, with no GPU named, on a hardware GPU fpgen has
 * recorded there. A software renderer matches any GPU, and with WebGL off no GPU
 * is claimed. Any other identity contradicts the pixels, so the canvas is
 * covered unless the caller chose canvas_noise: false.
 */
export declare function planRendering(targetOs: string | null, canvasNoise: boolean | null | undefined, namedGpu: boolean, webglDisabled: boolean, probe: () => Promise<Gpu | null>): Promise<[boolean, Gpu | null]>;
/**
 * For a launch without the canvas placeholder, the machine its contexts must
 * claim: the host's OS, and the host GPU it claims (planRendering). Only for
 * the default `canvasNoise` (undefined); a caller who chose it, or built the
 * options, keeps their contexts as they ask. Read before the launch, so a
 * failed probe leaves no browser behind.
 */
export declare function hostIdentity(fromOptions: Record<string, any>, canvasNoise: boolean | undefined): Promise<HostIdentity | null>;
/**
 * The OS and GPU a new context on `browser` claims (null: drawn).
 *
 * On a browser without the canvas placeholder they are the host's, since the
 * canvas renders there; asking for anything else throws.
 */
export declare function contextIdentity(browser: any, os: string | undefined, preset: Record<string, any> | undefined): [string | undefined, Gpu | null];
/**
 * Normalise a context-options object onto the JS API's `viewport: null`,
 * defaulting to it when the caller expressed no preference. Playwright-Python
 * takes `no_viewport=True`; a caller-supplied `noViewport` is accepted and
 * translated.
 */
export declare function applyNoViewport(opts: Record<string, any>): Record<string, any>;
/**
 * Default newPage()/newContext() to no viewport.
 *
 * Playwright applies a 1280x720 viewport by default, which makes Juggler ask
 * the content window to become 1280x720 (TargetRegistry.updateViewportSize).
 * When Camoufox is pinning the window to a spoofed size, that request can
 * never be satisfied, and awaitViewportDimensions has no timeout -- so the
 * second newPage() hangs forever (daijro/camoufox#666). An explicit viewport
 * from the caller always wins.
 */
export declare function attachNoViewportDefault<T>(target: T): T;
/** The headless modes NewBrowser and launchServer accept. */
export type Headless = boolean | "virtual" | "virtual-gpu";
/** The options of the display headless="virtual-gpu" starts. */
export interface GpuDisplayOptions {
    /** The GPU for headless="virtual-gpu": an index, a render or card node, a
     * PCI address, vendor:device ids or a vendor name. Defaults to
     * $CAMOUFOX_GPU, or the host's only GPU. */
    gpu?: string | number;
    /** Fail the launch (the default) when the browser on the GPU display does
     * not render on the GPU; false warns instead. */
    require_gpu?: boolean;
}
/**
 * Start the display headless="virtual" or "virtual-gpu" asks for.
 *
 * Takes the display's own options out of `options` and points the launch at
 * the display. Returns the display, or null, and the headless value to launch
 * with.
 */
export declare function startVirtualDisplay(headless: Headless | undefined, debug: boolean | undefined, options: LaunchOptions & GpuDisplayOptions): Promise<[VirtualDisplay | null, boolean | undefined]>;
/**
 * Attaches the virtual display to the browser's cleanup, and on a GPU display
 * checks the browser renders on the GPU. (Python has an async and a sync
 * variant; playwright-core has one API.)
 */
export declare function attachVirtualDisplay<T>(browser: T, virtualDisplay?: VirtualDisplay | null): Promise<T>;
/**
 * The Firefox version of the build about to launch: the named executable's own
 * application.ini, or the installed release. A named executable without one
 * throws, since claiming another build's version would leak in the UA.
 */
export declare function resolveVerstr(executablePath?: string | null): string;
/** A bound on the screen a generated fingerprint may claim. */
type ScreenConstraint = Screen | {
    min_width?: number;
    max_width?: number;
    min_height?: number;
    max_height?: number;
    minWidth?: number;
    maxWidth?: number;
    minHeight?: number;
    maxHeight?: number;
};
export interface LaunchOptions {
    /** Camoufox properties to use.
     * (read https://github.com/daijro/camoufox/blob/main/README.md) */
    config?: Record<string, any>;
    /** Operating system to use for the fingerprint generation. Can be
     * "windows", "macos", "linux", or a list to randomly choose from. */
    os?: ListOrString;
    /** Whether to block all images. */
    block_images?: boolean;
    /** Whether to block WebRTC entirely. */
    block_webrtc?: boolean;
    /** Whether to block WebGL. To prevent leaks, only use this for special cases. */
    block_webgl?: boolean;
    /** Disables the Cross-Origin-Opener-Policy, allowing elements in cross-origin
     * iframes, such as the Turnstile checkbox, to be clicked. */
    disable_coop?: boolean;
    /** Use a specific WebGL vendor/renderer pair, as [vendor, renderer]. */
    webgl_config?: [string, string];
    /** Calculate longitude, latitude, timezone, country, & locale based on the IP
     * address. Pass the target IP address to use, or `true` to find it. */
    geoip?: string | boolean;
    /** Name of the GeoIP database to use (e.g. "GeoIP AIO by daijro"). */
    geoip_db?: string;
    /** Humanize the cursor movement: `true`, or the MAX duration in seconds. */
    humanize?: boolean | number;
    /** Locale(s) to use. The first listed locale is used for the Intl API. */
    locale?: string | string[];
    /** List of Firefox addons to use (paths to extracted addons). */
    addons?: string[];
    /** Fonts to load into Camoufox (in addition to the target `os`'s). */
    fonts?: string[];
    /** If enabled, OS-specific system fonts will not be passed to Camoufox. */
    custom_fonts_only?: boolean;
    /** Default addons to exclude. */
    exclude_addons?: DefaultAddon[];
    /** Constrains the screen dimensions of the generated fingerprint. */
    screen?: ScreenConstraint;
    /** Set a fixed window size instead of generating a random one. */
    window?: [number, number];
    /** Use a custom fpgen fingerprint. */
    fingerprint?: Record<string, any>;
    /** Opt into real fingerprint presets: `true` for a random bundled preset,
     * or a preset object. */
    fingerprint_preset?: boolean | Record<string, any>;
    /** Firefox version to use. Defaults to the current Camoufox version. */
    ff_version?: number;
    /** Whether to run the browser in headless mode. Defaults to false. */
    headless?: boolean;
    /** Whether to enable running scripts in the main world ("mw:" prefix). */
    main_world_eval?: boolean;
    /** Whether to allow addons to open new tabs. Defaults to false. */
    allow_addon_new_tab?: boolean;
    /** Custom Camoufox browser executable path. */
    executable_path?: string;
    /** Select a specific installed browser version ("official/beta.20",
     * "beta.20", "134.0.2-beta.20"). Never downloaded. Defaults to the paired build. */
    browser?: string;
    /** Firefox user preferences to set. */
    firefox_user_prefs?: Record<string, any>;
    /** Proxy to use for the browser. */
    proxy?: ProxyConfig;
    /** Cache previous pages, requests, etc (uses more memory). */
    enable_cache?: boolean;
    /** Arguments to pass to the browser. */
    args?: string[];
    /** Environment variables to set. Defaults to a copy of process.env. */
    env?: EnvVars;
    /** Suppress leak warnings for options you are deliberately overriding. */
    i_know_what_im_doing?: boolean;
    /** Prints the config being sent to Camoufox. */
    debug?: boolean;
    /** Virtual display number, e.g. ":99". Handled by Camoufox & NewBrowser. */
    virtual_display?: string;
    /** Pin the browser to navigator.hardwareConcurrency cores (Linux/Windows).
     * OFF by default -- it costs real CPU and serializes concurrent launches. */
    pin_cpu_cores?: boolean;
    /** Replace canvas and WebGL readback with random data, as
     * privacy.resistFingerprinting does in LibreWolf, Tor Browser and Mullvad
     * Browser. Stock Firefox does not, so it warns. By default (undefined) the
     * identity on the host's OS claims the GPU the host renders with, uncovered;
     * it is on whenever the identity claims another OS or another GPU
     * (webgl_config, a preset's, or a host GPU fpgen never recorded), whose
     * canvas would otherwise show the host. */
    canvas_noise?: boolean | null;
    /** Additional Firefox launch options, passed straight through to Playwright. */
    [key: string]: any;
}
/**
 * Builds the Playwright Firefox launch options for Camoufox.
 *
 * Accepts all Playwright Firefox launch options, along with the Camoufox ones
 * documented on {@link LaunchOptions}.
 */
export declare function launchOptions({ config, os: targetOsOption, block_images, block_webrtc, block_webgl, disable_coop, webgl_config, geoip, geoip_db, humanize, locale, addons, fonts, custom_fonts_only, exclude_addons, screen, window, fingerprint, fingerprint_preset, ff_version, headless, main_world_eval, allow_addon_new_tab, executable_path, browser, firefox_user_prefs, proxy, enable_cache, args, env, i_know_what_im_doing, debug, virtual_display, pin_cpu_cores, canvas_noise, ...passthrough }?: LaunchOptions): Promise<Record<string, any>>;
export {};
