/** Size of a monitor in CSS pixels. */
export interface DisplaySize {
    width: number;
    height: number;
}
/**
 * Whether the host has a desktop session for Camoufox's window to open on.
 *
 * DISPLAY / WAYLAND_DISPLAY only ever exist on Linux, so they cannot be the
 * sole probe: keying off DISPLAY alone skips the screen constraints entirely on
 * Windows and macOS, where a session is always present.
 */
export declare function hasDisplay(env: Record<string, string | number | boolean | undefined>): boolean;
/**
 * Size of the roomiest attached monitor in CSS pixels, or null when the display
 * cannot be probed (no monitors, or enumeration failed).
 */
export declare function largestDisplay(): DisplaySize | null;
