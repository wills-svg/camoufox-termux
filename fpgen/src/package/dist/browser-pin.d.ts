/**
 * The browser build this copy of the library was released with.
 *
 * Twin of python/src/camoufox/browser_pin.py, reading the same
 * `browser-pin.json` (a DATA_FILES entry). Every published package is stamped
 * with the one browser release built from the same sources; by default the
 * library fetches and launches exactly that build. An explicit user choice
 * (`camoufox set ...`) is kept, with a warning at launch. A development
 * checkout carries `{}` and pins nothing.
 */
/** Test seam, like pkgmanDeps: where the pin is read from. */
export declare const browserPinDeps: {
    file: string;
};
export interface BrowserPin {
    tag: string;
    repo: string;
    repoName: string;
    version: string;
    build: string;
}
/** `<firefox version>-<build>`, the form `camoufox set` and the cache use. */
export declare function pinSpec(pin: BrowserPin): string;
/** The stamped pin, or null for an unpinned (development) copy. */
export declare function loadPin(file?: string): BrowserPin | null;
/** The package pin, unless the user explicitly chose otherwise. */
export declare function effectivePin(config: {
    channel?: string;
    pinned?: string;
}): BrowserPin | null;
export declare function pinMatches(pin: BrowserPin, repoName: string, version: string, build: string): boolean;
/** Warn once when an explicitly chosen build is not the one this library pairs with. */
export declare function warnIfUnpaired(repoName: string, version: string, build: string): void;
/** Test hook: forget that the warning was already issued. */
export declare function resetUnpairedWarning(): void;
