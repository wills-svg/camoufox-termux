export declare const BASELINE_OVERRIDES_PREF = "privacy.baselineFingerprintingProtection.overrides";
export declare const CANVAS_PLACEHOLDER_TARGETS: readonly ["+CanvasImageExtractionPrompt", "+CanvasExtractionBeforeUserInputIsBlocked", "+CanvasExtractionFromThirdPartiesIsBlocked"];
export declare const WEBGPU_BLOCKLIST_PREF = "gfx.blacklist.webgpu";
export declare const FEATURE_STATUS_OK = 1;
export declare const FEATURE_BLOCKED_DEVICE = 4;
/** A GPU as WEBGL_debug_renderer_info reports it: [vendor, renderer]. */
export type Gpu = [string, string];
/** Turn on the canvas placeholder, keeping any baseline overrides already set. */
export declare function addCanvasPlaceholder(prefs: Record<string, any>): void;
export declare function hasCanvasPlaceholder(prefs: Record<string, any>): boolean;
/**
 * Expose navigator.gpu where Firefox on the claimed device has it, with the
 * host's adapter only when `gpu` is the host's hardware GPU.
 *
 * Firefox enables WebGPU on Windows and on Apple Silicon Macs only
 * (dom.webgpu.enabled in StaticPrefList.yaml). Any other adapter would
 * contradict the claimed GPU, so requestAdapter() returns null, as Windows
 * Firefox does on the Microsoft Basic Render Driver. The status is written
 * either way, because a persistent profile saves it and the next startup
 * reads it. Prefs the caller set are kept.
 */
export declare function setWebgpu(prefs: Record<string, any>, targetOs: string, gpu: [string | undefined, string | undefined], host: Gpu | null): void;
/**
 * The [vendor, renderer] this machine's Firefox reports, or null without WebGL.
 *
 * Read from the binary about to launch, with no identity applied, under the
 * same display and the same rendering prefs: headless, Xvfb, a GPU display and
 * a real display can each render on a different device. The strings are the
 * ones Firefox sanitizes itself.
 */
export declare function hostGpu(executablePath: string, headless: boolean, env: Record<string, string | number | boolean>, prefs: Record<string, any>): Promise<Gpu | null>;
/**
 * Whether the host's canvas and WebGL come from a GPU, not a software
 * rasterizer.
 *
 * A host that renders in software matches any GPU on its own OS: it reads as a
 * machine whose driver failed to load.
 */
export declare function rendersOnHardware(gpu: Gpu | null): gpu is Gpu;
