/**
 * WebGL identities from the Firefox devices fpgen recorded, the twin of webgl.py.
 * One device supplies every WebGL1 and WebGL2 value, so the two never disagree,
 * and the draws run in a fixed order so a seed gives the same device in both.
 */
import { lookupPossibilities, traceWithEvidence, } from "fpgen-js";
import { Random } from "python-random";
import { gpuFitsMachine, gpuFitsOs } from "./coherence.js";
import { FPGEN_OS, gpuScreenIsPlausible, isSoftwareRenderer, } from "./fingerprints.js";
import { comparePyStr, KeyError, orjsonDumps, parsePyJson, pyStr, pyStrRepr, ValueError, } from "./pycompat.js";
// Extensions a release Firefox never exposes (draft extensions behind
// webgl.enable-draft-extensions, or mobile-only): fpgen's corpus carries some
// of them, and a spoofed list that names one is a tell on its own.
const NEVER_EXPOSED_EXTENSIONS = new Set([
    "WEBGL_multi_draw",
    "WEBGL_clip_cull_distance",
    "EXT_texture_norm16",
    "WEBGL_compressed_texture_etc1",
]);
// OVR_multiview2 depends on the graphics backend: ANGLE's D3D11 backend has it
// on every Windows GPU, a Linux or macOS host driver may not, and the browser
// answers from the spoofed list without asking the host.
const HOST_DEPENDENT_EXTENSIONS = new Set([
    "OVR_multiview2",
]);
// Extensions the claimed OS's backend exposes on every GPU in Firefox 156,
// which fpgen's Firefox 146 records lack. ANGLE sets depthClampEXT
// unconditionally on D3D11 (renderer11_utils.cpp); 146's ANGLE did not.
const BACKEND_EXTENSIONS = {
    win: ["EXT_depth_clamp"],
};
// Firefox 158 (bug 1854003) exposes EXT_polygon_offset_clamp wherever the GL
// backend clamps polygon offsets: ANGLE's D3D11 backend from feature level 10_0,
// which WebGL2 needs, and Linux desktop GL drivers (ARB_polygon_offset_clamp,
// core in GL 4.6), whose recordings have EXT_depth_clamp. macOS release builds
// run WebGL on CGL's GL 4.1, which lacks it.
const POLYGON_OFFSET_CLAMP = "EXT_polygon_offset_clamp";
const ALIASED_LINE_WIDTH_RANGE = "33902";
// What Firefox reports under privacy.resistFingerprinting, which a Camoufox
// identity otherwise does not present.
const RFP_RENDERER = "Mozilla";
function filteredExtensions(targetOs) {
    if (targetOs === "win")
        return NEVER_EXPOSED_EXTENSIONS;
    return new Set([...NEVER_EXPOSED_EXTENSIONS, ...HOST_DEPENDENT_EXTENSIONS]);
}
function fpgenOs(targetOs) {
    const name = FPGEN_OS[targetOs];
    if (name === undefined)
        throw new KeyError(pyStrRepr(targetOs));
    return name;
}
/**
 * Evidence fixing `node` to exactly the value stored as `text`.
 *
 * A dict passed to fpgen as a condition is flattened into one condition per
 * leaf, and each leaf replaces the node's evidence, so only the last one
 * applies. Pinning the value's own lookup index is exact.
 */
function pin(node, text) {
    const index = lookupPossibilities(node, false)?.get(text);
    if (index === undefined)
        throw new KeyError(pyStrRepr(text));
    return [node, index];
}
const traceCache = new Map();
/** fpgen's distribution of `target` for Firefox on `targetOs`, in its order. */
function trace(target, targetOs, pinned = []) {
    const key = JSON.stringify([target, targetOs, pinned]);
    let results = traceCache.get(key);
    if (!results) {
        results = traceWithEvidence(target, { browser: "Firefox", os: fpgenOs(targetOs) }, {}, new Map(pinned.map(([node, index]) => [node, new Set([index])])));
        traceCache.set(key, results);
    }
    return results;
}
function choose(rng, results) {
    return rng.choices(results, {
        weights: results.map((result) => result.probability),
    })[0];
}
/**
 * Every (vendor, renderer) that fpgen has seen Firefox report on this OS.
 *
 * A GPU outside this set has no recorded WebGL parameters behind it, so an
 * identity naming it could only borrow another device's.
 */
export function firefoxGpus(targetOs) {
    return trace("gpu", targetOs.toLowerCase()).map((result) => [
        result.value.vendor,
        result.value.renderer,
    ]);
}
/** The extensions the shipped Firefox adds on this device's backend. */
function backendExtensions(targetOs, webgl, hasWebgl2) {
    const extensions = BACKEND_EXTENSIONS[targetOs] ?? [];
    if ((targetOs === "win" && hasWebgl2) ||
        (targetOs === "lin" &&
            webgl.supportedExtensions.includes("EXT_depth_clamp"))) {
        return [...extensions, POLYGON_OFFSET_CLAMP];
    }
    return extensions;
}
function contextConfig(prefix, webgl, targetOs, backend) {
    const blocked = filteredExtensions(targetOs);
    const extensions = webgl.supportedExtensions.filter((extension) => !blocked.has(extension));
    for (const extension of backend) {
        if (extensions.includes(extension))
            continue;
        // Firefox lists them in WebGLExtensionID order: alphabetical, ignoring case.
        const at = extensions.findIndex((other) => other.toLowerCase() > extension.toLowerCase());
        extensions.splice(at === -1 ? extensions.length : at, 0, extension);
    }
    return {
        [`${prefix}:supportedExtensions`]: extensions,
        [`${prefix}:parameters`]: Object.fromEntries(Object.entries(webgl.params).map(([pname, param]) => [pname, param.value])),
        [`${prefix}:shaderPrecisionFormats`]: Object.fromEntries(webgl.shaderPrecisionFormats.map((entry) => [
            `${entry.shaderType},${entry.precisionType}`,
            entry.shaderPrecisionFormat,
        ])),
    };
}
/**
 * fpgen's `webgl` and `webgl2` values as Camoufox config keys. `webgl2` is
 * `[]` for a device without WebGL2.
 *
 * Read the values with parsePyJson, as Python reads them, so an integral
 * float and an integer past 2**53 reach CAMOU_CONFIG as the same digits.
 */
export function toConfig(webgl, webgl2, targetOs) {
    const hasWebgl2 = Array.isArray(webgl2)
        ? webgl2.length > 0
        : Object.keys(webgl2 ?? {}).length > 0;
    const backend = backendExtensions(targetOs, webgl, hasWebgl2);
    const config = {
        "webGl:vendor": webgl.vendor,
        "webGl:renderer": webgl.renderer,
        ...contextConfig("webGl", webgl, targetOs, backend),
        webGl2Enabled: hasWebgl2,
    };
    if (hasWebgl2) {
        Object.assign(config, contextConfig("webGl2", webgl2, targetOs, backend));
        // Firefox 156 creates WebGL1 on the same GL profile as WebGL2, so both
        // report one line width range. 146 forced WebGL1 onto a compatibility
        // profile, and fpgen recorded that profile's driver range.
        config["webGl:parameters"][ALIASED_LINE_WIDTH_RANGE] =
            config["webGl2:parameters"][ALIASED_LINE_WIDTH_RANGE];
    }
    // The values are the trace's cached objects; the caller gets its own copy.
    return parsePyJson(orjsonDumps(config, false));
}
function webglConfig(targetOs, gpuText, rng) {
    const gpuPin = pin("gpu", gpuText);
    const webgl = choose(rng, trace("webgl", targetOs, [gpuPin]));
    const webgl2 = choose(rng, trace("webgl2", targetOs, [gpuPin, pin("webgl", webgl.text)]));
    return toConfig(parsePyJson(webgl.text), parsePyJson(webgl2.text), targetOs);
}
/**
 * The WebGL config of a device with this GPU, as Firefox on `targetOs`
 * reports it.
 *
 * @throws ValueError for a GPU fpgen has never seen Firefox report on that OS:
 * it has no recorded parameters, and another device's would contradict it.
 */
export function webglForGpu(targetOs, vendor, renderer, seed) {
    const gpus = firefoxGpus(targetOs);
    if (!gpus.some(([v, r]) => v === vendor && r === renderer)) {
        const pairs = [...gpus]
            .sort((a, b) => comparePyStr(a[0], b[0]) || comparePyStr(a[1], b[1]))
            .map(([v, r]) => `(${pyStrRepr(v)}, ${pyStrRepr(r)})`);
        throw new ValueError(`No recorded WebGL data for vendor ${pyStrRepr(vendor)} and renderer ${pyStrRepr(renderer)} ` +
            `from Firefox on ${fpgenOs(targetOs)}. Possible pairs: [${pairs.join(", ")}]`);
    }
    return webglConfig(targetOs, orjsonDumps({ vendor, renderer }, false), new Random(seed));
}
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
export function sampleWebglForScreen(targetOs, width, height, seed, cores) {
    const candidates = trace("gpu", targetOs).filter((result) => !isSoftwareRenderer(result.value.renderer) &&
        result.value.renderer !== RFP_RENDERER &&
        gpuFitsOs(result.value.renderer, targetOs) &&
        gpuFitsMachine(result.value.renderer, targetOs, cores, width, height) &&
        gpuScreenIsPlausible(result.value.renderer, width, height));
    if (!candidates.length) {
        throw new ValueError(`No recorded ${targetOs} GPU fits a ${pyStr(width)}x${pyStr(height)} screen`);
    }
    const rng = new Random(seed);
    return webglConfig(targetOs, choose(rng, candidates).text, rng);
}
