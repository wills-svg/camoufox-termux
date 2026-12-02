/**
 * Camoufox version constants.
 *
 * TypeScript twin of python/src/camoufox/__version__.py.
 */
export declare class CONSTRAINTS {
    /**
     * The minimum and maximum supported versions of the Camoufox browser.
     */
    static readonly MIN_VERSION: string;
    static readonly MAX_VERSION: string;
    /**
     * [playwrightVersion, browserBuild]: from that Playwright on, the browser must
     * be at least that build (1.61 sends viewport fields beta.29 rejects). Keyed on
     * Playwright so only users who would break are moved to a newer browser.
     */
    static readonly PLAYWRIGHT_BROWSER_FLOORS: ReadonlyArray<readonly [readonly number[], string]>;
    /**
     * The browser interface built from this tree. Every browser release
     * declares it in its manifest.json (ci/release.py reads it from the Python
     * twin), and this library accepts browsers from MIN_INTERFACE up to it.
     * Raise it when a browser change would break released libraries; raise
     * MIN_INTERFACE when this library can no longer drive older browsers.
     * Releases from before manifests carried the field are interface 1.
     */
    static readonly INTERFACE: number;
    static readonly MIN_INTERFACE: number;
}
/** Version of this launcher library. Kept in step with package.json and
 *  pythonlib's pyproject.toml. */
export declare const LIBRARY_VERSION = "0.5.9";
