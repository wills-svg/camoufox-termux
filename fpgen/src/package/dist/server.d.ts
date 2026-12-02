/**
 * Playwright server mode.
 *
 * TypeScript twin of python/src/camoufox/server.py. Python has to shell out to
 * the Node runtime bundled with its Playwright driver (and hand it a base64
 * config frame over stdin, via launchServer.js) because there is no Python
 * binding for BrowserServer. Here we already are that runtime, so this calls
 * playwright-core's launchServer() directly with the same options Python
 * would send: launchOptions() with every top-level key camelCased.
 */
import { type BrowserServer } from "playwright-core";
import { type GpuDisplayOptions, type Headless, type LaunchOptions } from "./utils.js";
export interface LaunchServerOptions extends Omit<LaunchOptions, "headless">, GpuDisplayOptions {
    /** Port to listen on. Defaults to a random free port. */
    port?: number;
    /** Path of the websocket endpoint. Defaults to a random path. */
    ws_path?: string;
    /** Whether to run the browser headless. `"virtual"` spawns an Xvfb display,
     * `"virtual-gpu"` a headless Xorg server bound to one GPU. */
    headless?: Headless;
}
/**
 * Convert a dictionary's keys to camelCase (server.to_camel_case_dict). Keys
 * without an underscore are already JS names and are kept as they are.
 */
export declare function toCamelCaseDict(data: Record<string, any>): Record<string, any>;
/**
 * Launch a Playwright server. Takes the same options as `Camoufox()`.
 *
 * Note: persistent contexts are not servable. Playwright's `launchServer`
 * routes through `BrowserType.launch()`, and its `PlaywrightServer` only
 * accepts a pre-launched Browser -- there is no way to expose a persistent
 * BrowserContext over a websocket endpoint. Reject those options up front
 * rather than accepting them and silently launching a throwaway profile.
 */
export declare function launchServer({ headless, ...options }?: LaunchServerOptions): Promise<BrowserServer>;
