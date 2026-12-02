type Config = Record<string, any>;
/** Core counts Apple Silicon actually ships. */
export declare const APPLE_SILICON_CORES: ReadonlySet<number>;
/**
 * devicePixelRatio by platform, ascending as in coherence.py: the
 * nearest-step repair keeps the first of two equally near steps, so a tie
 * goes to the lower one.
 */
export declare const PLAUSIBLE_DPR: Readonly<Record<string, readonly number[]>>;
/** colorDepth: Firefox reports 24, or 30 on a deep-colour display. */
export declare const PLAUSIBLE_COLOR_DEPTH: ReadonlySet<number>;
/** maxTouchPoints: consumer digitisers top out at 10 contacts. */
export declare const MAX_PLAUSIBLE_TOUCH_POINTS = 10;
/** The browser's own chrome height, in CSS pixels (a property of the binary). */
export declare const BROWSER_CHROME_HEIGHT = 86;
/** navigator.hardwareConcurrency on an Intel Mac, physical or logical. */
export declare const INTEL_MAC_IGP_CORES: ReadonlySet<number>;
/** A discrete GPU adds the desktops to those, up to the 2019 Mac Pro. */
export declare const INTEL_MAC_DGPU_CORES: ReadonlySet<number>;
/** Screens only Apple Silicon Macs have: the notched MacBooks, the 24" iMac. */
export declare const APPLE_SILICON_PANELS: ReadonlySet<string>;
export interface Violation {
    rule: string;
    detail: string;
}
export interface Rule {
    name: string;
    /** Returns a description of the breakage, or null when the identity holds. */
    check: (config: Config, targetOs: string) => string | null;
    /** Repairs the identity in place. null where no correct value is determined. */
    repair: ((config: Config, targetOs: string) => void) | null;
}
/**
 * Whether this renderer string is one the OS can report. Used both to check
 * a finished identity and to filter the WebGL pool before sampling.
 */
export declare function gpuFitsOs(rendererString: string | null | undefined, targetOs: string): boolean;
/**
 * Whether a machine with this GPU has these cores and this screen. Only Intel
 * Macs are modelled; serves the WebGL draw and the finished-identity check.
 */
export declare function gpuFitsMachine(rendererString: string | null | undefined, targetOs: string, cores?: unknown, width?: unknown, height?: unknown): boolean;
export declare const RULES: readonly Rule[];
/** Whether the screen is one no desktop reports (portrait, or tiny). */
export declare function screenIsImplausible(config: Config): boolean;
/**
 * Turn a portrait screen landscape, keeping the panel's own dimensions. Run
 * before the window clamps, which then bound the window to the new screen.
 */
export declare function repairScreenOrientation(config: Config): boolean;
/**
 * Discard values a source supplied that this identity cannot keep (a preset's
 * GPU pair its OS, or its final core count and screen, rule out), so the
 * normal WebGL sampling draws a coherent one instead. Run after the core count
 * and the screen are final. Only values another pool can replace are dropped.
 */
export declare function dropIncoherentSourceValues(config: Config, targetOs: string): Violation[];
/** Every invariant this identity breaks. Empty means coherent. */
export declare function validate(config: Config, targetOs: string): Violation[];
/**
 * Repair what is determined, and report what is left. A rule with no repair
 * cannot be corrected without inventing a machine, so it is returned for the
 * caller to decide about.
 */
export declare function apply(config: Config, targetOs: string): Violation[];
export {};
