/**
 * WebGL identities from the Firefox devices fpgen recorded, the twin of webgl.py.
 * One device supplies every WebGL1 and WebGL2 value, so the two never disagree,
 * and the draws run in a fixed order so a seed gives the same device in both.
 */
import { type Seed } from "python-random";
export type TargetOS = "win" | "mac" | "lin";
/** The config keys a WebGL identity sets. */
export interface WebGLData {
    "webGl:vendor": string;
    "webGl:renderer": string;
    webGl2Enabled?: boolean;
    [key: string]: any;
}
/**
 * Every (vendor, renderer) that fpgen has seen Firefox report on this OS.
 *
 * A GPU outside this set has no recorded WebGL parameters behind it, so an
 * identity naming it could only borrow another device's.
 */
export declare function firefoxGpus(targetOs: string): Array<[string, string]>;
/**
 * fpgen's `webgl` and `webgl2` values as Camoufox config keys. `webgl2` is
 * `[]` for a device without WebGL2.
 *
 * Read the values with parsePyJson, as Python reads them, so an integral
 * float and an integer past 2**53 reach CAMOU_CONFIG as the same digits.
 */
export declare function toConfig(webgl: Record<string, any>, webgl2: any, targetOs: string): WebGLData;
/**
 * The WebGL config of a device with this GPU, as Firefox on `targetOs`
 * reports it.
 *
 * @throws ValueError for a GPU fpgen has never seen Firefox report on that OS:
 * it has no recorded parameters, and another device's would contradict it.
 */
export declare function webglForGpu(targetOs: string, vendor: string, renderer: string, seed?: Seed): WebGLData;
/**
 * Draw a GPU for a synthetic identity, weighted as fpgen records Firefox on
 * `targetOs`, and its WebGL config.
 *
 * Only GPUs the rest of the identity can stand beside are drawn: never a
 * software rasteriser, a GPU the OS cannot report, the resistFingerprinting
 * mask, a discrete GPU behind a netbook panel, or an Intel Mac GPU beside
 * cores or a panel no Intel Mac has. The screen is left alone:
 * it has already been reconciled with the real display and the window (#499).
 *
 * @throws ValueError when no recorded GPU fits.
 */
export declare function sampleWebglForScreen(targetOs: string, width?: number | null, height?: number | null, seed?: Seed, cores?: number | null): WebGLData;
