import { VirtualDisplay } from "./virtdisplay.js";
/** Names the card when the `gpu` launch option is not given. */
export declare const GPU_ENV_VAR = "CAMOUFOX_GPU";
/**
 * How long the browser has to render on the GPU after the probe page starts
 * drawing. A card busy with other work took 5-10s in Holo's measurements.
 */
export declare const GPU_WAIT_S = 30;
export declare const GPU_WAIT_ENV_VAR = "CAMOUFOX_GPU_WAIT_S";
/**
 * The root window is not observable (screen.* is spoofed per context), but
 * the GPU compositor needs a real surface, so it is not 1x1 like Xvfb's.
 */
export declare const GPU_SCREEN = "1920x1080x24";
/** Where Xorg looks up a relative -config when the setuid wrapper elevates it. */
export declare const SYSTEM_CONFIG_DIR = "/etc/X11";
export declare const XWRAPPER_CONFIG = "/etc/X11/Xwrapper.config";
export declare const XWRAPPER_SETTINGS: Readonly<Record<string, string>>;
export declare const XORG_WRAPPERS: readonly ["/usr/lib/xorg/Xorg.wrap", "/usr/libexec/Xorg.wrap"];
/**
 * -terminate: the server exits this many seconds after its last client leaves.
 * -sharevts: never take a VT of its own, which blanks a live desktop.
 */
export declare const SERVER_FLAGS: readonly ["-terminate", "2", "-nolisten", "tcp", "-sharevts", "-novtswitch"];
/**
 * Firefox's GPU paths, on by default for this display only; the caller's prefs
 * win. webgl.force-enabled is set by every launch already. Forcing the
 * accelerated canvas made 2D canvas match Windows Firefox on the same card.
 */
export declare const GPU_PREFS: Record<string, boolean>;
/**
 * Draws one WebGL frame per animation frame: Firefox opens the GPU only when
 * something renders.
 */
export declare const PROBE_PAGE: string;
/** A GPU with a DRM render node, as sysfs describes it. */
export interface GpuDevice {
    pciAddress: string;
    renderNode: string;
    cardNode: string | null;
    vendorId: string;
    deviceId: string;
    kernelDriver: string;
    /** /dev/nvidia<minor> for the NVIDIA driver, which renders through it. */
    nvidiaNode: string | null;
}
export declare function gpuVendor(gpu: GpuDevice): string;
/** Xorg's BusID: decimal bus:device:function, without the domain. */
export declare function busId(gpu: GpuDevice): string;
/** modesetting drives any KMS device with glamor; NVIDIA needs its own. */
export declare function xorgDriver(gpu: GpuDevice): string;
/** Whether a DRM file's usage stats (its fdinfo) show time on a GPU engine. */
/**
 * Whether a DRM file's usage stats (its fdinfo) show work on a GPU engine.
 *
 * Drivers report busy time (drm-engine-<engine>: <n> ns; amdgpu, i915) or busy
 * cycles (drm-cycles-<engine>: <n>; xe reports only these). drm-total-cycles
 * counts the GPU's clock whether this client used it or not, so it is not work.
 */
export declare function drewOnGpu(fdinfo: string): boolean;
/**
 * The card's render node and its primary node. Firefox's GPU work is accounted
 * to whichever it was handed: a second launch from one process on an RX 7900
 * XTX drew through /dev/dri/card0, not renderD128.
 */
export declare function drmNodes(gpu: GpuDevice): string[];
export declare function describeGpu(gpu: GpuDevice): string;
/**
 * The GPUs with a render node and a PCI address, in PCI address order.
 *
 * Ordered by PCI address, not render node number: render nodes are numbered in
 * the order the drivers loaded, which can change from one boot to the next.
 */
export declare function enumerateGpus(root?: string): GpuDevice[];
/**
 * The one GPU `selector` (or CAMOUFOX_GPU) names.
 *
 * A selector is an index into enumerateGpus(), a render or card node (name or
 * /dev/dri path), a PCI address or part of one, vendor:device ids, or a vendor
 * name. Without one, the host must have exactly one GPU.
 */
export declare function selectGpu(selector?: string | number | null, gpus?: GpuDevice[]): GpuDevice;
/**
 * An xorg.conf that drives `gpu` with a virtual screen and no outputs.
 *
 * `UseDisplayDevice "None"` keeps the NVIDIA driver off every connector, so it
 * needs no DRM master and coexists with a desktop on the same card.
 */
export declare function xorgConfig(gpu: GpuDevice, screen?: string): string;
/** The config's file name in /etc/X11, keyed by PCI address. */
export declare function configName(gpu: GpuDevice): string;
/** The one command that sets this machine up for `gpu`. */
export declare function setupCommand(gpu: GpuDevice): string;
/**
 * A root shell script that sets this machine up for headless="virtual-gpu" on
 * `gpu`: Xorg and its setuid wrapper, the wrapper's settings, and the card's
 * config. Safe to run again.
 */
export declare function setupScript(gpu: GpuDevice): string;
/** What keeps Xorg.wrap from starting Xorg for this user, if anything. */
export declare function setupProblems(): string[];
/**
 * A headless Xorg server on one GPU, for headless="virtual-gpu".
 *
 * As root, Xorg takes a temporary config and log. Otherwise it runs through
 * the setuid Xorg.wrap, which accepts only a config name relative to /etc/X11
 * and no -logfile, so the config is installed there once.
 */
export declare class GpuDisplay extends VirtualDisplay {
    /** Where the config is installed for the setuid wrapper. */
    static configDir: string;
    /** Xorg.wrap's settings. */
    static xwrapperConfig: string;
    /** Where the setuid wrapper may be installed. */
    static xorgWrappers: readonly string[];
    gpu: GpuDevice;
    requireGpu: boolean;
    private client;
    private tempFiles;
    private vt;
    private vtTaken;
    constructor(gpu: GpuDevice, debug?: boolean, requireGpu?: boolean);
    get xorgPath(): string;
    /** A failed start, with what the machine is missing when that is why. */
    protected error(message: string): Error;
    protected wrapper(): string[];
    protected command(): string[];
    protected serverEnv(): NodeJS.ProcessEnv;
    private get log();
    get(): Promise<string>;
    protected ready(): Promise<void>;
    private failVt;
    /** Every process started with DISPLAY set to this display, except Xorg and us. */
    private displayProcesses;
    /**
     * Whether a process on this display renders on the GPU.
     *
     * Firefox opens the card's DRM nodes for DMABuf even when it renders in
     * software, so an open render node proves nothing. Rendering is the NVIDIA
     * driver's /dev/nvidia<minor> held open, or work the kernel accounted to a
     * GPU engine on one of the card's DRM nodes.
     */
    usesGpu(): boolean;
    waitForGpu(): Promise<boolean>;
    /** Throw, or warn with require_gpu: false, when the browser did not use the GPU. */
    checkGpu(active: boolean): void;
    kill(): void;
}
/** Something that opens pages: a Browser or a BrowserContext. */
interface PageOpener {
    newPage(): Promise<{
        goto(url: string): Promise<unknown>;
        close(): Promise<void>;
    }>;
}
/** Draw in a page of `target` and check the browser rendered on the GPU. */
export declare function proveGpu(target: PageOpener, display: GpuDisplay): Promise<void>;
export {};
