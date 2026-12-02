/**
 * TypeScript twin of python/src/camoufox/exceptions.py.
 *
 * The Python hierarchy leans on builtin bases (FileNotFoundError, ValueError,
 * ImportError) that have no JS analogue; those become plain Error subclasses
 * here. Every relationship that callers actually catch on -- LocaleError,
 * VirtualDisplayError -- is preserved.
 */
/** The Python twin relies on the builtin FileNotFoundError; JS has no such
 *  class, so version-lookup misses raise this instead. */
export declare class FileNotFoundError extends Error {
    constructor(message?: string);
}
export declare class UnsupportedVersion extends Error {
    constructor(message?: string);
}
export declare class MissingRelease extends Error {
    constructor(message?: string);
}
/** Raised when a downloaded asset does not match its expected sha256 digest. */
export declare class CorruptedDownload extends Error {
    constructor(message?: string);
}
export declare class UnsupportedArchitecture extends Error {
    constructor(message?: string);
}
export declare class UnsupportedOS extends Error {
    constructor(message?: string);
}
export declare class InvalidPropertyType extends Error {
    constructor(message?: string);
}
export declare class InvalidAddonPath extends FileNotFoundError {
    constructor(message?: string);
}
export declare class LocaleError extends Error {
    constructor(message?: string);
}
export declare class InvalidIP extends Error {
    constructor(message?: string, options?: ErrorOptions);
}
export declare class InvalidProxy extends Error {
    constructor(message?: string, options?: ErrorOptions);
}
export declare class UnknownIPLocation extends LocaleError {
    constructor(message?: string);
}
export declare class InvalidLocale extends LocaleError {
    constructor(message?: string);
    static invalidInput(locale: string): InvalidLocale;
}
export declare class UnknownTerritory extends InvalidLocale {
    constructor(message?: string);
}
export declare class UnknownLanguage extends InvalidLocale {
    constructor(message?: string);
}
export declare class NotInstalledGeoIPExtra extends Error {
    constructor(message?: string);
}
export declare class NonFirefoxFingerprint extends Error {
    constructor(message?: string);
}
export declare class InvalidOS extends Error {
    constructor(message?: string);
}
export declare class VirtualDisplayError extends Error {
    constructor(message?: string);
}
export declare class CannotFindXvfb extends VirtualDisplayError {
    constructor(message?: string);
}
export declare class CannotExecuteXvfb extends VirtualDisplayError {
    constructor(message?: string);
}
export declare class VirtualDisplayNotSupported extends VirtualDisplayError {
    constructor(message?: string);
}
export declare class GpuDisplayError extends VirtualDisplayError {
    constructor(message?: string);
}
export declare class NoGpuFound extends GpuDisplayError {
    constructor(message?: string);
}
export declare class AmbiguousGpuSelection extends GpuDisplayError {
    constructor(message?: string);
}
export declare class GpuNotFound extends GpuDisplayError {
    constructor(message?: string);
}
export declare class CannotFindXorg extends GpuDisplayError {
    constructor(message?: string);
}
export declare class CannotExecuteXorg extends GpuDisplayError {
    constructor(message?: string);
}
export declare class GpuVtTakeover extends GpuDisplayError {
    constructor(message?: string);
}
export declare class GpuSoftwareFallback extends GpuDisplayError {
    constructor(message?: string);
}
export declare class CamoufoxNotInstalled extends FileNotFoundError {
    constructor(message?: string);
}
/** Raised when Camoufox's required runtime directory cannot be prepared. */
export declare class ProfileDirectoryError extends Error {
    constructor(message?: string, options?: ErrorOptions);
}
