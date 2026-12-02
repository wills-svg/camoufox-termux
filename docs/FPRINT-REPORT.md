# fpgen launcher — real Camoufox fingerprint generation on the Bionic build

Status: **working and verified** (3 distinct identities, 11/11 generated-vs-observed
matches each). This is the piece that makes the browser an actual *Camoufox*
rather than a plain Firefox: upstream's Python/Node launcher draws a device
identity with `fpgen` and hands it to the browser, which spoofs it in C++.

## Usage

```sh
cd ~/cmf/fpgen
node launch-fpgen.cjs                      # linux identity, example.com
node launch-fpgen.cjs --os windows         # different identity (UA, screen, tz)
node launch-fpgen.cjs --os macos
node launch-fpgen.cjs --url about:blank
node launch-fpgen.cjs --locale de-DE --timezone Europe/Berlin
node launch-fpgen.cjs --pin-cores          # let hardwareConcurrency follow the identity
node launch-fpgen.cjs --json out.json      # generated identity + prefs, no launch
node launch-fpgen.cjs --dump-config        # full CAMOU_CONFIG + firefoxUserPrefs
```

No `NODE_OPTIONS` needed (the `process.platform` shim is in-process); the
`--require ~/cmf/pw-linux.cjs` form still works. Each launch takes ~40 s.

## The protocol (reverse-engineered from the `camoufox` npm 0.5.9 tarball)

The launcher passes the identity to the browser through **environment
variables**, exactly like upstream:

| Channel | Shape |
| --- | --- |
| `CAMOU_CONFIG_1..N` | the identity JSON, split into **32767-code-point chunks**, concatenated in numeric index order |
| `CAMOU_PREFS_1..N` | startup Firefox prefs JSON, same chunking (proof it was applied: a pref only the prefs blob sets shows up in the browser) |
| `FONTCONFIG_FILE` | path to a generated fontconfig conf (upstream's template with `<dir prefix="cwd">fonts</dir>` rewritten to our tree) |
| `firefoxUserPrefs` | runtime prefs, sent over Juggler via `Browser.enable` (Playwright's `firefoxUserPrefs`) |

The launcher calls the vendored upstream pipeline
(`camoufox` `dist/` + `data-files/`, unpacked in `src/package/`, **not
installed**): `fpgen-js` draws the identity, upstream's `fromFpgen()` converts it
to `CAMOU_CONFIG` and `launchOptions()` applies the full post-processing
(locale/timezone/UA/platform coherence, `properties.json` key schema).

### Why upstream could not simply be installed

`camoufox` depends on `impit`, a Rust/napi HTTP client with **no armv7 Linux
prebuilt**:

```
Error: impit couldn't load native bindings.
- The native bindings are not compiled for your platform (linux-arm64).
```

So `npm install camoufox` cannot work here. The launcher instead:
* unpacks the published tarball into `src/package/` and uses its code directly,
* installs only the pure-JS deps (`fpgen-js`, `yaml`, `ua-parser-js`,
  `language-tags`, `xml2js`, `adm-zip`, `commander`, ...),
* provides a **local `impit` stub** and symlinks the Termux `playwright-core`
  (no second copy of Playwright).

## WebRTC: where the real IP leaked, and the fix

Without `CAMOU_CONFIG`, ICE gathers `typ srflx` candidates through whatever STUN
server the page names, and they carry the host's real public IP:

```
candidate:1 1 UDP 1686052863 103.99.129.62 45643 typ srflx raddr 0.0.0.0 rport 0
```

Host candidates were never the problem — Firefox already mDNS-obfuscates them
(`...-....local`), so the *local* address never leaked. Camoufox exposes
`CAMOU_CONFIG` keys `webrtc:ipv4` / `webrtc:ipv6` for this, and **this binary
implements them** (the literals plus `setWebRTCIPv4`/`setWebRTCIPv6` are in
`libxul.so`). Measured on-device:

| configuration | observed srflx candidate |
| --- | --- |
| (unset) | `103.99.129.62` — the real public IP |
| `webrtc:ipv4: ""` | `(blank)` — no address revealed (upstream's no-geoip default) |
| `webrtc:ipv4: "203.0.113.77"` | `203.0.113.77` |
| `media.peerconnection.enabled=false` | `RTCPeerConnection` is absent |

Launcher behaviour (spoofing is **on by default**):

| flag | effect |
| --- | --- |
| *(default)* | resolve the host's egress IP, set `webrtc:ipv4` to it plus `network:ipv4Only=true`; if the lookup fails, set `webrtc:ipv4=""` instead of leaking |
| `--webrtc-ip IP` | spoof that address — **required behind a proxy**: pass the proxy's exit IP |
| `--block-webrtc` | `media.peerconnection.enabled=false` (upstream's `block_webrtc`) |
| `--no-webrtc-spoof` | leave WebRTC untouched |

Why "echo the egress IP" is the right default with no proxy: the site already
sees that address on the TCP connection, so WebRTC agreeing with it is
*consistency*; a mismatched or blank address is itself the odd signal. The
masking case is a proxy — there WebRTC must report the proxy's exit IP and never
the host's, which is what `--webrtc-ip` is for. (The default therefore makes one
small outbound request to learn the egress IP; `--no-webrtc-spoof` or
`--webrtc-ip` avoid it.)

Evidence: `run-wrtc-spoof.log`, `run-wrtc-block.log`, `run-wrtc-auto2.log`.

## Verified evidence

`--os macos` / `--os windows` / `--os linux`, observed via `page.evaluate`:

| identity | observed `navigator.userAgent` | platform / oscpu | screen | timezone |
| --- | --- | --- | --- | --- |
| macos | `Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:158.0) ...` | `MacIntel` / `Intel Mac OS X 10.15` | 1512x982 @30 | `America/Yakutat` |
| windows | `Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:158.0) ...` | `Win32` / `Windows NT 10.0; Win64; x64` | 1920x955 @24 | `America/Adak` |
| linux | `Mozilla/5.0 (X11; Linux x86_64; rv:158.0) ...` | `Linux x86_64` / `Linux x86_64` | 1920x1080 @24 | `America/Indiana/Knox` |

Each run reports `generated vs observed` per field: **13/13 `OK`** (UA, platform,
appVersion, oscpu, languages, language, hardwareConcurrency, maxTouchPoints,
webdriver, screen.width/height/colorDepth/availHeight, timezone, and the WebGL
vendor/renderer pair). Evidence logs: `run-verify-{windows,linux}.log`,
`run-final-3.log`, `run-wrtc-auto2.log`.

Note on WebGL: the launcher passes `webgl.force-enabled`/`webgl.out-of-process=false`
and the Mesa/Xvfb env (see the main README), so the drawn identity's GPU claim is
observable — `webGl:renderer` comes back as `Intel(R) HD Graphics 400, or similar`
**even through the unmasked `WEBGL_debug_renderer_info` extension**. Before those
env/prefs were added the context was `null` and two fields mismatched (11/13).

Note the contrast with the plain Playwright path (`~/cmf/pw-camoufox.cjs`), which
launches the same binary *without* fpgen and therefore reports Firefox's own
default Linux identity — that is the "no launcher" baseline, not a bug.

## Layout

| Path | What it is |
| --- | --- |
| `launch-fpgen.cjs` | the launcher (main deliverable) |
| `src/package/` | upstream `camoufox` npm 0.5.9 unpacked, unmodified |
| `node_modules/` | pure-JS deps + local `impit` stub + symlink to Termux `playwright-core` |
| `bundle/properties.json` | upstream config-key schema (the .deb ships none) |
| `bundle/fontconfig/linux/fonts.conf` | upstream fontconfig template (the .deb ships none) |
| `fpgendata/` | fpgen model — **1.6 MB download, expands to a 204 MB `values.dat`** |
| `cache/`, `profile/`, `run-*.log` | fontconfig cache, browser HOME, captured evidence |

## Caveats

* `fpgendata/` is 204 MB of the ~217 MB this directory costs. Deleting it means
  re-downloading the model (it is fetched once, pinned by sha256).
* `--pin-cores` uses `taskset` so `navigator.hardwareConcurrency` follows the
  drawn identity; without it the browser reports the host's real 8 cores.
* The launcher writes only inside `~/cmf/fpgen/`.
* For a *fingerprint-checking* page, use the `--os`/`--locale`/`--timezone` that
  you want the session to look like; each launch draws a fresh identity.
