export declare const ARCH_MAP: Record<string, string>;
export declare const OS_MAP: Record<string, "mac" | "win" | "lin">;
export declare const OS_NAME: "mac" | "win" | "lin";
export declare const INSTALL_DIR: string;
/**
 * The data files both launchers read. They live in python/src/camoufox/, the one
 * copy in the repo; `pnpm build` copies them into dist/data-files/ for the npm
 * tarball, so one seed draws one identity in either launcher.
 */
export declare const DATA_FILES: readonly string[];
/**
 * Where DATA_FILES are read from: dist/data-files/ in a built package, else
 * python/src/camoufox/ itself when running from src/ in the repo.
 */
export declare const LOCAL_DATA: string;
/** A data file (relative to LOCAL_DATA), parsed as YAML or JSON by its extension. */
export declare function loadDataFile<T = any>(file: string): T;
/** Values both launchers use, kept in one file (python/src/camoufox/launcher-constants.json). */
export interface LauncherConstants {
    markerFonts: Record<"win" | "mac" | "lin", string[]>;
    windows11MarkerFonts: string[];
    plausibleCoreCounts: number[];
    appleSiliconCores: number[];
    appleSiliconPanels: Record<string, [number, number][]>;
    intelMacIgpCores: number[];
    intelMacDgpuExtraCores: number[];
    plausibleDpr: Record<string, number[]>;
    macNoveltyVoices: string[];
    macEloquenceVoices: string[];
    baselineTaskbarHeight: Record<"win" | "mac" | "lin", number>;
    baselineMultiTouchPoints: number;
    cachePrefs: Record<string, any>;
    windowsBehaviourPrefs: Record<string, any>;
}
export declare const LAUNCHER_CONSTANTS: Readonly<LauncherConstants>;
export declare const OS_ARCH_MATRIX: Record<string, string[]>;
export declare const LAUNCH_FILE: Record<string, string>;
/** click.style: ANSI-styled text, plain when stdout is not a colour terminal. */
export declare function style(text: string, { fg, bold, dim }?: {
    fg?: string | null;
    bold?: boolean;
    dim?: boolean;
}): string;
/** Print a bold, optionally coloured message, as the Python twin's `rich` print. */
export declare function rprint(msg: string, fg?: string, nl?: boolean): void;
