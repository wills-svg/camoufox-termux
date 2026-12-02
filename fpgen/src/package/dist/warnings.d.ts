/** warnings.yml, loaded once. */
export declare function loadWarnings(): Record<string, string>;
export interface RecordedWarning {
    category: string;
    message: string;
}
/**
 * Emit a warning. While a `recordWarnings()` block is active the warning is
 * captured instead of printed, as Python's catch_warnings(record=True) does.
 */
export declare function warn(message: string, category?: string): void;
/**
 * Run `fn`, capturing every warning it emits (sync or async) instead of
 * printing it. Scoped by AsyncLocalStorage, so concurrent work outside the
 * block is not captured; nested blocks capture into the innermost one.
 */
export declare function recordWarnings<T>(fn: () => T | Promise<T>): Promise<{
    result?: T;
    error?: unknown;
    warnings: RecordedWarning[];
}>;
/**
 * Emitted when a caller has a setting enabled that can cause detection.
 */
export declare class LeakWarning extends Error {
    constructor(message: string);
    /**
     * Warns the caller if a passed parameter can cause leaks.
     */
    static warn(warningKey: string, iKnowWhatImDoing?: boolean): void;
}
/**
 * Emitted when part of an identity could not be drawn and a substitute was used.
 */
export declare class FallbackWarning extends Error {
    constructor(message: string);
    /**
     * Warns that `what` failed with `error` and the identity uses `instead`,
     * with a block of versions and the error for the user to paste into an issue.
     */
    static warn(what: string, instead: string, error: unknown, identity?: string | null): void;
}
