export type { TargetOS } from "./webgl.js";
type Config = Record<string, any>;
export declare const SUPPORTED_OS: readonly ["linux", "macos", "windows"];
export type SupportedOS = (typeof SUPPORTED_OS)[number];
/** The fpgen -> Camoufox config mapping. */
export declare const FPGEN_DATA: Readonly<Record<string, Record<string, string>>>;
export declare const FPGEN_OS: Readonly<Record<string, string>>;
export interface ScreenBounds {
    minWidth?: number | null;
    maxWidth?: number | null;
    minHeight?: number | null;
    maxHeight?: number | null;
}
/**
 * A bound on the screen a generated fingerprint may claim (the twin of the
 * Python dataclass that replaced browserforge's Screen).
 */
export declare class Screen {
    minWidth: number | null;
    maxWidth: number | null;
    minHeight: number | null;
    maxHeight: number | null;
    constructor({ minWidth, maxWidth, minHeight, maxHeight, }?: ScreenBounds);
    /** The bound as fpgen conditions: a predicate per field. */
    asConditions(): Record<string, (value: unknown) => boolean>;
    /** dataclasses.asdict(), with the Python field names (for identitySalt). */
    toPyDict(): Record<string, number | null>;
}
export interface Preset {
    navigator?: Record<string, any>;
    screen?: Record<string, any>;
    webgl?: Record<string, any>;
    timezone?: string;
    fonts?: string[];
    speechVoices?: Array<string | VoiceObject>;
    [key: string]: any;
}
export interface PresetBundle {
    presets?: Partial<Record<SupportedOS, Preset[]>>;
    [key: string]: any;
}
export declare const PRESETS_FILE: string;
export declare const PRESETS_V150_FILE: string;
/** Firefox major version at which the v150 preset bundle becomes preferred. */
export declare const PRESETS_V150_MIN_FF = 149;
export declare const MACOS_MARKER_FONTS: readonly string[];
export declare const LINUX_MARKER_FONTS: readonly string[];
export declare const WINDOWS_MARKER_FONTS: readonly string[];
/** The full OS font lists (fonts.json). */
export declare function loadOsFonts(): Record<string, string[]>;
export declare const ESSENTIAL_FONTS_MACOS: readonly string[];
export declare const ESSENTIAL_FONTS_WINDOWS: readonly string[];
export declare const ESSENTIAL_FONTS_LINUX: readonly string[];
/**
 * Fonts only a Windows 11 base has: a Windows identity whose font list
 * contains them presents Windows 11, and the rest of the identity must agree.
 */
export declare const WINDOWS_11_MARKER_FONTS: ReadonlySet<string>;
/**
 * The entropy that makes identitySeed() belong to ONE identity.
 *
 * Pass whatever the caller pinned the identity with -- an fpgen fingerprint,
 * a preset, the caller's own config -- for a salt that is stable across
 * launches of that identity; pass nothing for a fresh, random one. The salt
 * is the first 8 bytes (big-endian) of the SHA-256 of the orjson
 * serialization with sorted keys, exactly as Python computes it, so a pinned
 * identity draws the same fonts, voices, GPU and noise seeds in both
 * launchers. (Integral floats and integers above 2**53 only hash like
 * Python's when they arrive as PyFloat / bigint -- see pycompat.parsePyJson.)
 */
export declare function identitySalt(pinned?: unknown): bigint;
/**
 * The UA with the browser's version taken out, for identitySeed(). A saved
 * identity on a newer browser claims the new engine version and nothing else
 * changes, so the seed must not move with it (Python: versionless_ua).
 */
export declare function versionlessUa(userAgent: string): string;
/**
 * A seed for the per-identity draws: a pure function of the presented
 * identity (UA without its version, platform, screen, cores) and its salt --
 * zlib.crc32 of the values' Python str() joined by "|".
 */
export declare function identitySeed(config: Config, salt?: number | bigint): number;
/**
 * audio:seed is gone: the browser renders audio as stock Firefox does. A
 * caller's seed is dropped with a warning rather than sent to a browser that
 * would noise with it (a released one) or ignore it (this one).
 */
export declare function dropAudioSeed(config: Record<string, unknown>): void;
/**
 * The font list of one plausible machine of the given OS
 * (`_generate_random_font_subset`): one OS-version base by weight, never
 * subsetted, then each addition unit at its own measured probability, then
 * the marker fonts.
 *
 * @param locale gates the units the manifest marks `requiresLocale`.
 * @param native the identity is the host's own OS (macOS / Windows), where the
 *   real system fonts are used: only the OS base is claimed.
 */
export declare function generateRandomFontSubset(targetOs: string, seed?: number | bigint | null, native?: boolean, locale?: string | null): string[];
export interface VoiceObject {
    name: string;
    lang: string;
    voiceUri: string;
    isDefault: boolean;
    isLocalService: boolean;
}
export declare const MAC_NOVELTY_VOICES: ReadonlySet<string>;
export declare const MAC_ELOQUENCE_VOICES: ReadonlySet<string>;
/** A voiceUri matching what real Firefox emits for the OS backend. */
export declare function voiceUri(osKey: string, name: string, lang: string): string;
/**
 * The speech voice list for the given OS as MaskConfig voice objects
 * (`_generate_random_voice_subset`), following the measured per-OS model in
 * voice-manifests.json. Seeded by the identity so it always reports the same
 * list. No voice is marked default: stock Firefox marks none.
 */
export declare function generateRandomVoiceSubset(targetOs: string, locale?: string | null, seed?: number | bigint | null): VoiceObject[];
/**
 * Coerce a preset's `speechVoices` into MaskConfig voice objects: presets
 * store "Name:lang:type" strings, which MaskConfig drops. Objects pass through.
 */
export declare function normalizePresetVoices(voices: Array<string | VoiceObject>, targetOs: string): VoiceObject[];
/**
 * Logical CPUs this process may run on (affinity aware), as they were before
 * any launch pinned it: see cpu_affinity.hostCoreCount().
 */
export declare function hostCpuCount(): number | null;
/**
 * Core counts real desktop machines ship with, from the recorded fingerprint
 * corpus. 2 is excluded: no Apple Silicon part has 2 cores, and 85% of macOS
 * identities draw an Apple GPU (see fingerprints.py).
 */
export declare const PLAUSIBLE_CORE_COUNTS: readonly number[];
export interface HostCpu {
    /** Logical CPUs of the host (default: hostCpuCount()). */
    cpuCount?: number | null;
    /** Whether the host can pin processes to cores (default: cpu_affinity.supported()). */
    canPinHost?: boolean;
}
/**
 * navigator.hardwareConcurrency = the host's parallelism, snapped DOWN into
 * PLAUSIBLE_CORE_COUNTS -- or the fingerprint's own value (snapped, capped by
 * the host) when the browser can be pinned to that many cores.
 *
 * @param canPin false when nothing will pin the browser (launchServer, or
 *   launchOptions used directly); undefined/null: whatever the host supports.
 * @param host overrides for the host probes (tests).
 */
export declare function fixHardwareConcurrency(config: Config, canPin?: boolean | null, host?: HostCpu): void;
/** Force navigator.platform AND navigator.oscpu to match the UA's arch (Linux). */
export declare function fixNavigatorArch(config: Config, targetOs: string): void;
export declare const BASELINE_TASKBAR_HEIGHT: Record<string, number>;
export declare const BASELINE_MULTI_TOUCH_POINTS: number;
/**
 * Claim the available screen and touch points the browser will report.
 * clampWindowDimensions then fits the window inside that screen.
 */
export declare function followBaselineProtection(config: Config, targetOs: string): void;
/** Enforce inner <= outer <= avail <= screen on both axes. */
export declare function clampWindowDimensions(config: Config): void;
/**
 * Shrink screen.width/height down to the bounds of the real display, keeping
 * the taskbar delta. Run clampWindowDimensions afterwards.
 */
export declare function clampScreenToDisplay(config: Config, maxWidth: number | null | undefined, maxHeight: number | null | undefined): void;
/** Keep the window box inside the screen: 0 <= screenX/Y <= screen - outer. */
export declare function clampWindowPosition(config: Config): void;
/** The smallest screen mainstream hardware still ships. */
export declare const MODERN_SCREEN_FLOOR: readonly [number, number];
/**
 * Lift netbook-era screen geometry to the modern floor, keeping the
 * screen-to-avail gaps. Call BEFORE clampScreenToDisplay.
 */
export declare function raiseScreenToModernFloor(config: Config): void;
/**
 * Draw one machine's media devices for `osKey` ('win'|'mac'|'lin'): the
 * mediaDevices:* config keys, counts plus aligned label and group lists.
 */
export declare function drawMediaDevices(osKey: string, seed: number | bigint | null | undefined): Config;
/**
 * Give the identity a plausible set of media devices, drawn from the common
 * desktop population for its OS and seeded by the identity. Nothing is drawn
 * when the caller already set any mediaDevices: key.
 */
export declare function setMediaDevicesDefaults(config: Config, salt?: number | bigint): void;
/** Reduce a reported renderer to Gecko's sanitized device bucket. */
export declare function rendererBucket(renderer: string): string;
/** Whether `renderer` is a software rasterizer rather than real hardware. */
export declare function isSoftwareRenderer(renderer: string | null | undefined): boolean;
/** Whether `renderer` is a GPU that plausibly drives a `width` x `height` screen. */
export declare function gpuScreenIsPlausible(renderer: string | null | undefined, width: number | null | undefined, height: number | null | undefined): boolean;
/** The bundled-presets file for a Firefox version (v150 bundle from 149 up). */
export declare function selectPresetsFile(ffVersion?: string | number | null): string;
/** Load the bundled fingerprint presets. */
export declare function loadPresets(ffVersion?: string | number | null): PresetBundle | null;
/**
 * A random preset for the given OS (or OSes), or null when none is bundled.
 * Draws from python-random's module-level `choice` (Python's random.choice).
 */
export declare function getRandomPreset(os?: string | readonly string[] | null, ffVersion?: string | number | null): Preset | null;
/**
 * The appVersion Firefox reports for a browser sending this user agent:
 * "5.0 (<OS tokens>)" without the architecture, the Gecko revision, or the
 * Windows build number.
 */
export declare function appVersionFromUserAgent(userAgent: string | null | undefined): string | null;
/**
 * Convert a real fingerprint preset to CAMOU_CONFIG format.
 *
 * `salt` (identitySalt) keys the font/voice draws; undefined draws a fresh
 * one, so two users of the same recorded device do not share its font list.
 */
export declare function fromPreset(preset: Preset, ffVersion?: string | number | null, salt?: number | bigint | null): Config;
export interface InitValues {
    navigatorPlatform?: string;
    navigatorOscpu?: string;
    navigatorUserAgent?: string;
    navigatorAppVersion?: string;
    hardwareConcurrency?: number;
    webglVendor?: string;
    webglRenderer?: string;
    screenWidth?: number;
    screenHeight?: number;
    screenColorDepth?: number;
    timezone?: string;
    fontList?: string[];
    speechVoices?: Array<string | VoiceObject>;
    webrtcIP?: string;
}
/**
 * The JavaScript init script that calls the per-context window.setXxx()
 * functions. Those self-destruct after their first call, so they must run
 * via addInitScript.
 */
export declare function buildInitScript(values: InitValues): string;
export interface ContextFingerprint {
    init_script: string;
    context_options: Record<string, any>;
    config: Config;
    preset: Preset;
}
/** The OS a navigator.platform value presents, as a Camoufox OS name. */
export declare function targetOsFromPlatform(plat: string): SupportedOS;
/**
 * Fingerprint values for a single per-context identity: the init script plus
 * the Playwright context options (camelCase, for playwright-core).
 *
 * By default an fpgen fingerprint is generated; pass a preset to use a real
 * recorded one instead.
 *
 * @param timezone IANA timezone; takes priority over the preset's.
 * @param locale BCP-47 locale; also sets context_options.locale.
 * @param config_overrides CAMOU_CONFIG keys applied after the config is built
 *   and before the init script is rendered.
 * @param webgl_config The [vendor, renderer] a drawn identity claims, instead
 *   of drawing one.
 */
export declare function generateContextFingerprint({ preset, os, ff_version, webrtc_ip, timezone, locale, config_overrides, webgl_config, }?: {
    preset?: Preset | null;
    os?: string | null;
    ff_version?: string | null;
    webrtc_ip?: string | null;
    timezone?: string | null;
    locale?: string | null;
    config_overrides?: Config | null;
    webgl_config?: [string, string] | null;
}): ContextFingerprint;
/** Converts an fpgen fingerprint to a Camoufox config. */
export declare function fromFpgen(fingerprint: Record<string, any>, ffVersion?: string | number | null): Config;
/** Sets a custom outer window size and centers it in the screen (in place). */
export declare function handleWindowSize(fp: Record<string, any>, outerWidth: number, outerHeight: number): void;
export interface GenerateFingerprintOptions {
    /** Outer window size [width, height], applied after generation. */
    window?: readonly [number, number] | null;
    /** A bound on the generated screen (best-effort, see below). */
    screen?: Screen | null;
    /** Camoufox OS name(s): 'linux', 'macos', 'windows' (or lin/mac/win). */
    os?: string | readonly string[] | null;
    /** Any other fpgen conditions. */
    [condition: string]: any;
}
/**
 * Generates a Firefox fingerprint with fpgen (the model must be installed:
 * `await ensureModel()` from fpgen).
 *
 * `screen` bounds the generated screen; `window` overrides the outer window
 * size afterwards; `os` is Camoufox's name for the platform; anything else is
 * passed to fpgen as a condition.
 */
export declare function generateFingerprint({ window, screen, os, ...conditions }?: GenerateFingerprintOptions): Record<string, any>;
