/**
 * The launcher entry points: Camoufox(), NewBrowser(), NewContext().
 *
 * TypeScript twin of python/src/camoufox/sync_api.py (and async_api.py, whose
 * names async_api.ts re-exports). The Python library ships a sync and an
 * async variant because Playwright-Python has two APIs; playwright-core has
 * only one (promise-based), so the behaviours of both live here: the
 * no-viewport default, the stock media defaults, CPU-core pinning with its
 * launch lock (async_api), and virtual-display teardown.
 */
import { ensureModel } from "fpgen-js";
import { firefox, } from "playwright-core";
import * as cpuAffinity from "./cpu_affinity.js";
import { generateContextFingerprint } from "./fingerprints.js";
import { ProxyHelper, proxyExitGeo } from "./ip.js";
import { applyNoViewport, attachDesktopOnlyWarning, attachNoViewportDefault, attachStockMediaDefaults, attachVirtualDisplay, contextIdentity, driverPid, hostIdentity, launchOptions, pinnedCoreCount, STOCK_MEDIA_DEFAULTS, spoofsWindowDimensions, startVirtualDisplay, } from "./utils.js";
export async function Camoufox(options = {}) {
    return NewBrowser(firefox, options);
}
export async function NewBrowser(playwright, { headless, from_options, persistent_context, debug, ...kwargs } = {}) {
    const [virtualDisplay, headlessBool] = await startVirtualDisplay(headless, debug, kwargs);
    let fromOptions = from_options;
    // Options the caller built leave its contexts to the caller
    // (hostIdentity).
    let canvasNoise = false;
    try {
        if (!fromOptions || !Object.keys(fromOptions).length) {
            canvasNoise = kwargs.canvas_noise ?? undefined;
            // Opt-in (2026-09-17). Pinning keeps the identity's core count by
            // constraining the browser to that many cores; it costs real CPU,
            // needs a launch lock, and does nothing on macOS. Off, the host's own
            // snapped count is reported, so reported and measurable still agree.
            kwargs.pin_cpu_cores ??= false;
            fromOptions = await launchOptions({
                ...kwargs,
                headless: headlessBool,
                debug,
            });
        }
    }
    catch (error) {
        // A failed launch must not leave the display behind.
        virtualDisplay?.kill();
        throw error;
    }
    // Playwright's default viewport deadlocks Juggler when the window is spoofed
    // to a different size (daijro/camoufox#666), so default to no viewport.
    const noViewportDefault = spoofsWindowDimensions(fromOptions);
    // Pin the driver (and so the browser it is about to spawn) to as many cores
    // as the identity reports, so measurable parallelism matches
    // navigator.hardwareConcurrency; the driver gets its cores back afterwards.
    const pinTo = pinnedCoreCount(fromOptions);
    const launch = () => launchWith(playwright, fromOptions, Boolean(persistent_context), noViewportDefault, virtualDisplay, canvasNoise);
    try {
        if (!pinTo) {
            return await cpuAffinity.withUnpinnedLaunch(launch);
        }
        const pid = driverPid();
        // The browser inherits the driver's mask at spawn, so two concurrent
        // launches must not interleave pin/restore.
        return await cpuAffinity.withPinLock(async () => {
            const previous = cpuAffinity.pin(pid, pinTo);
            try {
                return await launch();
            }
            finally {
                cpuAffinity.restore(pid, previous);
            }
        });
    }
    catch (error) {
        virtualDisplay?.kill();
        throw error;
    }
}
async function launchWith(playwright, fromOptions, persistentContext, noViewportDefault, virtualDisplay, canvasNoise) {
    // Persistent context. Python passes user_data_dir inside the options; the
    // JS API takes it positionally. A user_data_dir alone also selects it.
    const userDataDir = fromOptions.user_data_dir ?? fromOptions.userDataDir;
    if (persistentContext || userDataDir !== undefined) {
        let options = { ...fromOptions };
        delete options.user_data_dir;
        delete options.userDataDir;
        if (noViewportDefault &&
            !("viewport" in options || "noViewport" in options)) {
            options = applyNoViewport(options);
        }
        else if ("noViewport" in options) {
            options = applyNoViewport(options);
        }
        // The persistent context is created by the launch itself, so its media
        // features come from these options rather than from newContext().
        for (const [key, value] of Object.entries(STOCK_MEDIA_DEFAULTS)) {
            if (!(key in options))
                options[key] = value;
        }
        const context = await playwright.launchPersistentContext(userDataDir ?? "", options);
        return attachVirtualDisplay(context, virtualDisplay);
    }
    // Browser
    const identity = await hostIdentity(fromOptions, canvasNoise);
    const browser = await playwright.launch(fromOptions);
    if (noViewportDefault) {
        attachNoViewportDefault(browser);
    }
    attachStockMediaDefaults(browser);
    attachDesktopOnlyWarning(browser);
    browser._camoufoxHostIdentity = identity;
    return attachVirtualDisplay(browser, virtualDisplay);
}
/** snake_case -> camelCase, as camoufox.server.camel_case does. */
export function camelCase(snake) {
    if (snake.length < 2)
        return snake;
    const parts = snake.toLowerCase().split("_");
    const joined = parts
        .map((x) => (x ? x[0].toUpperCase() + x.slice(1) : ""))
        .join("");
    return ((snake[0] === "_" ? "_" : "") + joined[0].toLowerCase() + joined.slice(1));
}
/**
 * Creates a new browser context with a unique fingerprint identity.
 *
 * Each context gets its own identity (navigator, screen, WebGL, fonts,
 * voices), drawn by fpgen unless a preset is given, with its own audio noise
 * seed. All values are applied via addInitScript so they self-destruct before
 * page scripts can detect them.
 */
export async function NewContext(browser, { preset, os, ff_version, webrtc_ip, proxy, geolocation, ...contextOptions } = {}) {
    // Python's fpgen loads its model on import; here it is fetched on first use.
    // launchOptions() awaits it, but a browser from connect() or a custom
    // executable never went through launchOptions().
    await ensureModel();
    // The drawn UA carries fpgen's Firefox version, which must not disagree with
    // the browser the page is actually talking to.
    const ffVersion = ff_version || browser.version().split(".", 1)[0];
    // Auto-derive the WebRTC IP and timezone from the proxy's exit IP when they
    // aren't explicitly provided.
    let webrtcIp = webrtc_ip;
    if (proxy && (!webrtcIp || !("timezoneId" in contextOptions))) {
        const [exitIp, timezone] = await proxyExitGeo(ProxyHelper.asString(proxy));
        webrtcIp ||= exitIp;
        if (!("timezoneId" in contextOptions))
            contextOptions.timezoneId = timezone;
    }
    const [contextOs, webglConfig] = contextIdentity(browser, os, preset);
    const fp = generateContextFingerprint({
        preset: preset,
        os: contextOs,
        ff_version: ffVersion,
        webrtc_ip: webrtcIp,
        webgl_config: webglConfig,
    });
    // Merge the generated context options with user overrides (user wins). They
    // are already Playwright's JS names (userAgent, deviceScaleFactor,
    // timezoneId); re-casing them turned userAgent into `useragent`, which
    // Playwright ignores, so the HTTP User-Agent contradicted navigator's.
    const opts = {
        ...fp.context_options,
        ...contextOptions,
    };
    if (proxy)
        opts.proxy = proxy;
    if (geolocation) {
        opts.geolocation = geolocation;
        opts.permissions ??= ["geolocation"];
    }
    const context = await browser.newContext(opts);
    await context.addInitScript(fp.init_script);
    return context;
}
