/**
 * A minimal virtual display implementation for Linux.
 *
 * TypeScript twin of python/src/camoufox/virtdisplay.py.
 */
import { type ChildProcess } from "node:child_process";
/**
 * Xvfb root geometry for headless="virtual". It is not observable (screen.* is
 * spoofed per context), so 1x1x24 stays the default; override it with
 * CAMOUFOX_VIRTUAL_DISPLAY_SIZE="<width>x<height>[x<depth>]".
 */
export declare const DEFAULT_SCREEN = "1x1x24";
export declare const SCREEN_ENV_VAR = "CAMOUFOX_VIRTUAL_DISPLAY_SIZE";
/**
 * Composite stays off: it never caused #93 (a Juggler bug), and with it on the
 * old X11 capture path crashed the browser. CAMOUFOX_VIRTUAL_DISPLAY_COMPOSITE=1
 * enables it.
 */
export declare const COMPOSITE_ENV_VAR = "CAMOUFOX_VIRTUAL_DISPLAY_COMPOSITE";
export declare class VirtualDisplay {
    debug: boolean;
    screen: string;
    composite: boolean;
    proc: ChildProcess | null;
    protected _display: number | null;
    /** What get() calls the server in its errors. */
    protected serverName: string;
    constructor(debug?: boolean, screen?: string, composite?: boolean);
    get xvfbArgs(): string[];
    get xvfbPath(): string;
    get setprivPath(): string;
    /** The error get() raises when the server fails. */
    protected error(message: string): Error;
    /**
     * What execs the server. setpriv's parent-death signal stops Xvfb when this
     * process dies without reaching kill(), even by SIGKILL; SIGTERM lets Xvfb
     * remove its own lock and socket. See xvfb-dies-with-its-launcher in
     * ci/tribal-rules.yml.
     */
    protected wrapper(): string[];
    /** The server's argv, less -displayfd, which get() adds. */
    protected command(): string[];
    protected serverEnv(): NodeJS.ProcessEnv;
    /** Called once the server has reported its display. */
    protected ready(): Promise<void>;
    /**
     * Spawn the server (if it isn't already running) and return its ":N" display.
     *
     * Uses `-displayfd` so the server itself picks a free display number
     * atomically and reports it back, avoiding userspace races. Python's
     * `pass_fds` keeps the fd at its parent number; Node's `stdio` array
     * renumbers extra pipes from 3 upward, so we hand the server fd 3 and read
     * the pipe at index 3.
     */
    get(): Promise<string>;
    private readDisplayNumber;
    /**
     * Stop Xvfb if it is running, and remove its lock and socket either way: a
     * killed Xvfb leaves its socket behind, and every stranded one pushes
     * -displayfd's next display number higher.
     */
    kill(): void;
    static assertLinux(): void;
}
