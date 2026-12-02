// Local stub: the real impit is a Rust/napi binding with no armv7 build.
// Camoufox only uses it in ip.js (publicIp / publicIPv6), which we never call
// on this device (no geoip, no IP lookup). Anything else throws loudly.
export class Impit {
  constructor() {
    throw new Error("impit-stub: native impit is unavailable on armv7 (this build only needs it for geoip/IP lookup)");
  }
}
export default { Impit };
