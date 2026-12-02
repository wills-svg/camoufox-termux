/**
 * Stores locale, region, and script information.
 */
export declare class Locale {
    language: string;
    region?: string | undefined;
    script?: string | undefined;
    constructor(language: string, region?: string | undefined, script?: string | undefined);
    get asString(): string;
    /**
     * Converts the locale to an intl config object.
     */
    asConfig(): Record<string, string>;
}
/**
 * Stores geolocation information.
 */
export declare class Geolocation {
    readonly locale: Locale;
    readonly longitude: number;
    readonly latitude: number;
    readonly timezone: string;
    readonly accuracy?: number | undefined;
    constructor(locale: Locale, longitude: number, latitude: number, timezone: string, accuracy?: number | undefined);
    /**
     * Converts the geolocation to a config object.
     */
    asConfig(): Record<string, any>;
}
/**
 * Normalizes and validates a locale code.
 *
 * The script is the LANGUAGE's Suppress-Script ("Latn" for "en"), exactly as
 * pythonlib does -- not the tag's explicit script subtag. Parity note: that
 * makes "en-US" come out as en/Latn/US, and "zh-Hans-CN" as zh/(none)/CN.
 */
export declare function normalizeLocale(locale: string): Locale;
/**
 * Handles a locale input, normalizing it if necessary.
 */
export declare function handleLocale(locale: string, ignoreRegion?: boolean): Promise<Locale>;
/**
 * Handles a list of locales, writing them into the config.
 */
export declare function handleLocales(locales: string | string[], config: Record<string, any>): Promise<void>;
/**
 * numpy's pairwise summation (np.sum over a 1-D float64 array), so the
 * normalised probabilities are bit-identical to the Python selector's.
 */
export declare function pairwiseSum(values: readonly number[]): number;
/**
 * Injection point for the selector's one random draw (tests pin it).
 * `random()` plays numpy's RandomState.random_sample().
 */
export declare const localeDeps: {
    random: () => number;
};
/**
 * numpy.random.choice(items, p=probabilities): searchsorted(right) of one
 * uniform draw in the renormalised CDF.
 */
export declare function weightedChoice<T>(items: readonly T[], p: readonly number[]): T;
/**
 * Selects a random locale based on statistical data. Takes either a territory
 * code or a language code, and generates a Locale.
 */
export declare class StatisticalLocaleSelector {
    /**
     * Calculates a random language based on the territory code, based on the
     * probability that a person speaks the language in the territory.
     */
    private loadTerritoryData;
    /**
     * Calculates a random region for a language based on the total speakers of
     * the language in that region.
     */
    private loadLanguageData;
    /** Normalize probabilities. */
    normalizeProbabilities(items: string[], freq: number[]): [string[], number[]];
    /**
     * Get a random locale based on the territory ISO code.
     */
    fromRegion(region: string): Promise<Locale>;
    /**
     * Get a random locale based on the language.
     */
    fromLanguage(language: string): Promise<Locale>;
}
export declare const SELECTOR: StatisticalLocaleSelector;
