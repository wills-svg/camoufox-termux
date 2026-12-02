/** Whether this host can constrain a process to a subset of its cores. */
export declare function supported(): boolean;
/** Parse a Linux cpu list ("0-3,8,10-11") into sorted core numbers. */
export declare function parseCpuList(list: string): number[];
/** The cores this process may run on, in order. */
export declare function hostCores(): number[] | null;
/**
 * How many cores the host lets this process use, as read before this process
 * first pinned itself. playwright-core spawns the browser from this process,
 * so pin() narrows this process's own mask during a launch; a live reading
 * taken then by a concurrent launch (hostCores(), or Node's
 * availableParallelism()) would see the pinned count and pass it off as the
 * host's. Python pins a separate driver process and never has this problem.
 */
export declare function hostCoreCount(): number;
/**
 * `count` adjacent cores from a random starting point (wrapping). Always
 * taking the first `count` stacked every browser on one host onto cores
 * 0..count-1, so concurrent browsers measured far less parallelism than they
 * report; adjacent cores keep the SMT topology a real machine of that size
 * would have.
 */
export declare function pick(cores: readonly number[], count: number): number[];
/**
 * Restrict `pid` to `count` of its cores. Returns the previous set so it can
 * be handed back to `restore()`, or null if nothing was changed.
 *
 * The caller must not pin the same process for two launches at once: the
 * browser inherits whatever mask the driver has when it is spawned.
 */
export declare function pin(pid: number, count: number): number[] | null;
/** Give `pid` back the cores it had before `pin()`. */
export declare function restore(pid: number, previous: readonly number[] | null): void;
export declare function maskToCores(mask: bigint): number[];
export declare function coresToMask(cores: Iterable<number>): bigint;
/**
 * Run `fn` while holding the process-wide pin lock. The browser inherits the
 * driver's mask at spawn, so two concurrent launches must not interleave
 * pin/restore: the second pin would land on the first browser, and the first
 * restore would leave the driver pinned. (Python: async_api._pin_lock.)
 */
export declare function withPinLock<T>(fn: () => Promise<T>): Promise<T>;
/**
 * Run an UNPINNED launch. It spawns a browser too, which inherits whatever
 * mask this process has at that moment, so once any launch in this process
 * has pinned, it waits for the lock rather than spawning into another
 * launch's pin. Until then (pin_cpu_cores is opt-in) it runs straight away.
 */
export declare function withUnpinnedLaunch<T>(fn: () => Promise<T>): Promise<T>;
