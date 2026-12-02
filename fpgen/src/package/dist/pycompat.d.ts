/**
 * The handful of CPython / orjson behaviours the identity layer has to
 * reproduce bit-for-bit so that the same inputs yield the same identity in the
 * Python and TypeScript launchers: orjson's JSON bytes (hashed by
 * identity_salt), str() of a value (hashed by identity_seed), zlib.crc32,
 * code-point string ordering, and the float summation builtin sum() uses.
 *
 * JavaScript has one number type where Python has two, so `1.0` and `1` are
 * the same value here. Where the difference reaches a hash, wrap the float in
 * {@link PyFloat}, or read the JSON with {@link parsePyJson}, which keeps the
 * distinction (and keeps integers above 2**53 exact as bigint).
 */
/** A Python float whose value happens to be integral (1.0, 3.4e38...). */
export declare class PyFloat {
    readonly value: number;
    constructor(value: number);
    valueOf(): number;
    toJSON(): number;
    toString(): string;
}
/** Number of a value that may be a PyFloat. */
export declare function num(value: unknown): number;
/** Whether `value` is a Python int (bool counts, as in Python). */
export declare function isPyInt(value: unknown): boolean;
/**
 * JSON.parse that keeps what Python's json.loads would: `1.0` stays a float
 * (a {@link PyFloat} when integral) and an integer beyond 2**53 stays exact
 * (a bigint).
 */
export declare function parsePyJson(text: string): any;
/** A float exactly as orjson serializes it. */
export declare function formatOrjsonFloat(x: number): string;
/** repr(float) / str(float) in CPython. */
export declare function formatPyFloatRepr(x: number): string;
/** Compare two strings by code point, as Python (and UTF-8 bytes) order them. */
export declare function comparePyStr(a: string, b: string): number;
/** type(value).__name__ for a JSON-ish value. */
export declare function pyTypeName(value: unknown): string;
/** isinstance(value, dict) for a JSON-like value. */
export declare function isPlainObject(value: unknown): value is Record<string, any>;
/** Python truthiness of a JSON-like value. */
export declare function pyTruthy(value: unknown): boolean;
/** repr() of a str. */
export declare function pyStrRepr(s: string): string;
/** repr() of a JSON-like value. */
export declare function pyRepr(value: unknown): string;
/** str() of a JSON-like value. */
export declare function pyStr(value: unknown): string;
/**
 * orjson.dumps(value, option=OPT_SORT_KEYS | OPT_NON_STR_KEYS, default=str),
 * as a string (its UTF-8 encoding is orjson's bytes).
 *
 * Plain numbers that are safe integers serialize as Python ints, every other
 * number as a float; use {@link PyFloat} for an integral float and bigint for
 * an integer beyond 2**53. An object with a `toPyDict()` method (the TS twin
 * of a dataclass) serializes as that dict.
 */
export declare function orjsonDumps(value: unknown, sortKeys?: boolean): string;
/**
 * sum() over floats, as CPython 3.12+ computes it (Neumaier-compensated).
 * CPython 3.10/3.11 fold left without compensation; the two differ only in
 * the last bit, and only for sums that lose precision.
 */
export declare function pySumFloats(values: Iterable<number>): number;
/**
 * sum() over a mix of ints and floats, as CPython 3.14 computes it: ints add
 * exactly until the first float, which is added plainly; after that every item
 * is Neumaier-compensated. (3.12/3.13 add those later ints without
 * compensation and 3.10/3.11 compensate nothing, so a sum that loses
 * precision can differ in its last bit there.) A safe
 * integer number counts as an int here, anything else (or a PyFloat) as a
 * float. Returns a number, or a bigint when every item was an int that only
 * a bigint holds exactly.
 */
export declare function pySum(values: Iterable<unknown>): number | bigint;
/** zlib.crc32. */
export declare function crc32(data: Uint8Array | string): number;
/** Python's OSError, for failures Node does not raise as a system error. */
export declare class OSError extends Error {
    name: string;
}
/** Python's ValueError. */
export declare class ValueError extends Error {
    name: string;
}
/** Python's KeyError. */
export declare class KeyError extends Error {
    name: string;
}
declare const PY_ERROR_TESTS: {
    OSError: (e: unknown) => boolean;
    ValueError: (e: unknown) => e is SyntaxError | ValueError;
    KeyError: (e: unknown) => e is KeyError;
};
/** Whether `except (<kinds>)` in the Python twin would catch `error`. */
export declare function isPyError(error: unknown, ...kinds: Array<keyof typeof PY_ERROR_TESTS>): boolean;
export {};
