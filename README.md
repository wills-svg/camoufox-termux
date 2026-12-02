# camoufox-termux

Camoufox (the anti-detect Firefox fork) running natively on a **32-bit-only
Android device** under Termux — no root, no proot, no glibc loader. One script
installs everything and verifies it; a second pass trims the library tree to
~250 MB without losing a single capability.

```
pkg install patchelf binutils dpkg python nodejs xorg-server-xvfb curl
sh install.sh
camoufox --version                     # -> Camoufox Camoufox 158.0.1-beta.34
node $CMF/pw-camoufox.cjs https://example.com/ /sdcard/shot.png
cd $CMF/fpgen && node launch-fpgen.cjs --os windows   # a fresh spoofed identity per run
```

Tested end to end on a Redmi 9A-class device: Android 10, `ro.zygote=zygote32`,
kernel `armv8l`, Termux armv7l. `verify-all.sh` reports 14/14 (OCR step is
skipped unless `tesseract` is installed).

| Capability | Result on device |
| --- | --- |
| Launch / `--version` | `Camoufox Camoufox 158.0.1-beta.34`, exit 0 |
| Network | `https://example.com/` → title `Example Domain` |
| Headless CLI `--screenshot` | PNG written, OCR reads the page text |
| WebGL (with Xvfb) | `webgl:true, webgl2:true`, renderer `llvmpipe`, maxTex 16384 |
| Audio (PulseAudio) | `AudioContext` reaches `running`, clock advances |
| Anti-detect identity | `navigator.webdriver=false`, spoofed Linux x86_64 UA |
| Fingerprint generator (`fpgen`) | 13/13 generated-vs-observed fields match, 3 OS targets |
| WebRTC | ICE `srflx` reports the spoofed IP (host egress, or proxy exit with `--proxy`) |

---

## Why this is non-obvious — the three facts that decide everything

1. **The ROM is 32-bit-only but the kernel runs aarch64.** There is no
   `/system/bin/linker64` and `/system/lib64` is empty, so every arm64 binary
   dies at `execve` with "required file not found". The kernel *does* exec
   aarch64 ELFs; the fix is a private `linker64` (from an Android device dump)
   and pointing the browser's `PT_INTERP` at it.

2. **Bionic's linker is strict** (all verified on-device, API 26 and API 30):
   `DT_RPATH` is ignored, `LD_LIBRARY_PATH` is ignored, `$ORIGIN` is not
   expanded, and `DT_RUNPATH` is **not transitive** — every `.so` must carry
   its own. A shallow `"$T"/*.so` glob misses the ~180 libraries in sub-dirs
   (`pulseaudio/`, `dri/`, `gtk-3.0/`, …), which then bind 32-bit siblings.

3. **DNS needs an aarch64 `libnetd_client.so`.** Without it every navigation
   fails with `NS_ERROR_UNKNOWN_HOST`.

Two more were learned the hard way while trimming (see *Trimming* below):
Firefox and NSS load several libraries **by name via `dlopen`**, so a
`DT_NEEDED` closure walk alone will happily delete something that TLS needs.

---

## Install

```
sh install.sh [--dest DIR] [--skip-browser|--skip-runtime|--skip-libs|--skip-trim|--skip-boot] [--no-verify]
sh install.sh --uninstall
```

Idempotent: every step checks before doing, so re-running on a working install
just re-verifies. Default `$CMF` is `~/.cmf`; set `CMF=/some/dir` to move it
(paths are stamped into the binaries, so moving afterwards means re-running
step 4).

What it does, in order:

| Step | What | Size | Source |
| --- | --- | --- | --- |
| 1 | Browser `.deb` (aarch64 Bionic build of Camoufox 158.0.1-beta.34) | 69 MB dl → 294 MB | `bd-loser/camoufox-termux` release asset |
| 2 | Private Bionic runtime: `linker64` + 9 `.so` incl. `libnetd_client.so`, SHA-256 verified **before** patching | 3.8 MB | Android 11 device dump (`SOVIET-ANDROID/xiaomi_raphael_dump`); any arm64 dump works |
| 3 | Termux aarch64 packages: gtk3, nss/nspr, pulseaudio, mesa/llvmpipe, … 104 debs, dependency-resolved from the `Packages` indexes | 73 MB dl → 435 MB | `packages.termux.dev` (main + x11) |
| 4 | Fonts (`/system/fonts`), interpreter + per-library `RUNPATH` stamping, 6 `dlopen`'d libs preloaded as `DT_NEEDED` (idempotent) | — | — |
| 5 | Trim to the real load closure (see below) | 435 → ~250 MB | — |
| 6 | Termux aarch64 bootstrap — only to supply `bash` + `cmp` for `selftest.sh` | 55 MB | `termux/termux-packages` release |
| 7 | `$PREFIX/bin/camoufox` launcher, Playwright driver, `fpgen`, `verify-all.sh` | — | — |

Needs ~700 MB of disk; ~150 MB of downloads. The installer reuses any
`playwright-core` already on the device (found under `~/.pi`, `~/node_modules`),
otherwise `npm i playwright-core@1.63`.

### The runtime files

```
linker64  ld-android.so   (= ld-android.so; no PT_INTERP, so the kernel can exec it)
libc.so libm.so libdl.so libdl_android.so liblog.so libc++.so
libandroid.so libstdc++.so libnetd_client.so   <- libnetd_client = DNS
```

`runtime/SHA256SUMS` holds hashes of the **pristine** downloads; `patchelf`
then rewrites each file (grows it by a `PT_LOAD`), so the on-disk hashes differ
by design. Don't "fix" the sums to the stamped files.

---

## Using it

### Plain CLI

```sh
camoufox --version
camoufox --headless --screenshot /sdcard/shot.png https://example.com/
```

### Playwright (what you normally want)

```sh
export NODE_OPTIONS="--require $CMF/pw-linux.cjs"   # playwright-core rejects platform 'android'
node "$CMF/pw-camoufox.cjs" https://example.com/ "$CMF/tmp/out.png"
```

Output:
```
version: 158.0.1-beta.34
title: Example Domain
gl:    {"webgl":true,"webgl2":true,"renderer":"llvmpipe, or similar"}
shot:  .../out.png
```

`pw-camoufox.cjs` is self-contained: it passes the env the browser needs
(`HOME`, `TMPDIR`, `FONTCONFIG_*`, `MOZ_DISABLE_CONTENT_SANDBOX=1`,
`LIBGL_ALWAYS_SOFTWARE=1`, `GALLIUM_DRIVER=llvmpipe`, `LIBGL_DRIVERS_PATH`,
`DISPLAY=:99` when the Xvfb socket exists) plus the WebGL and PulseAudio prefs.
`pw-linux.cjs` is a 2-line preload that reports `process.platform='linux'`.

### WebGL needs a display

Firefox's native-GL path calls `XOpenDisplay`; without a `DISPLAY` its `glxtest`
child fails and WebGL dies with `FEATURE_FAILURE_WEBGL_EXHAUSTED_DRIVERS`.

```sh
sh "$CMF/xvfb-start.sh"      # :99, 1366x768x24; reused if already up
```

### A real Camoufox identity (`fpgen`)

The plain Playwright path reports Firefox's *own* default identity. For the
real thing — a freshly drawn, internally consistent device identity, spoofed in
C++ — use the launcher:

```sh
cd "$CMF/fpgen"
node launch-fpgen.cjs --os windows           # or macos / linux; fresh draw per run
node launch-fpgen.cjs --proxy http://host:port --proxy-bypass example.com
node launch-fpgen.cjs --webrtc-ip 203.0.113.77  # explicit ICE address
node launch-fpgen.cjs --block-webrtc          # no RTCPeerConnection at all
```

It generates the identity with `fpgen-js`, converts it with upstream's own
`fromFpgen()`/`launchOptions()` (vendored under `fpgen/src/package`, because the
`camoufox` npm package's `impit` dependency has no armv7 binding), and passes
it the upstream way (`CAMOU_CONFIG_1..N` + `CAMOU_PREFS_1..N` chunks, a
generated `FONTCONFIG_FILE`, `firefoxUserPrefs` over Juggler).

**WebRTC and proxies.** ICE `srflx` candidates otherwise carry the host's real
public IP. The launcher sets `webrtc:ipv4` to the address the site *already*
sees: the host's egress IP by default, or — with `--proxy http://…` — the
proxy's exit IP, which it learns through a CONNECT tunnel (Node's `fetch` ignores
proxy env vars). For a SOCKS-only proxy pass `--webrtc-ip <exit IP>` by hand,
otherwise the launcher blanks WebRTC rather than leak the real address.
Protocol details and evidence: `docs/FPRINT-REPORT.md`.

---

## Trimming — and the two `dlopen` families you must never delete

`trim-libs.py` keeps only what the browser can actually load. It walks
`DT_NEEDED` from a set of **roots**, not just from `camoufox-bin`, because two
families are loaded by name and have **no `DT_NEEDED` edge pointing at them**:

* **NSS/NSPR softoken family** — `libnss3.so` `dlopen`s `libsoftokn3`,
  `libfreebl*`, `libnssckbi`, `libnssdbm3`, `libnsssysinit`, `libsmime3`.
  Delete one and every HTTPS load dies with `NS_ERROR_UNKNOWN_SOCKET_TYPE`.
* **`libsqlite3.so`** — not a Firefox `dlopen` at all: **`libsoftokn3.so`
  `NEEDED`s it** (NSS's PKCS#11 token stores keys/certs in sqlite). It is in no
  closure that starts at the browser. This single file was the cause of a
  multi-hour regression here; bisecting 181 "dead" libraries found exactly one
  culprit. It is reached now because softoken is a root, so its own deps follow.

Also roots: Mesa (`libgallium-*`, `libLLVM*`, `libEGL_mesa`, dri drivers, which
`libGL`/`libEGL` `dlopen` at init), `pulseaudio/modules-*` (libpulse at context
init), the gtk-3.0 / gdk-pixbuf / pango / cairo module dirs, and
`libreadline`/`libncursesw` (for `selftest.sh`'s bash stage). Symlinks are kept
(they cost nothing and keep soname lookups intact).

Build-only files go too: `include/`, `share/{gir-1.0,icons,doc,man,locale}`,
`lib/{pkgconfig,cmake,python3*}`, `*.la`, `*.a`. Refuses to run if the closure
has fewer than 20 libraries (that would mean the tree is unstamped or the
paths are wrong — and would delete everything).

| | full | trimmed |
| --- | --- | --- |
| `libtree/` | 435 MB | ~250 MB |
| `~/cmf` total | 1.3 GB | ~670 MB |

The floor is `libxul.so` (176 MB, Firefox itself) and `libLLVM.so` (132 MB,
llvmpipe's JIT — the price of WebGL).

---

## Verify

```sh
sh "$CMF/xvfb-start.sh"; sh "$CMF/verify-all.sh"     # 14 checks + OCR (SKIP without tesseract)
sh "$CMF/selftest.sh"                               # linker64, a libc-only binary, bash
node "$CMF/fp-audit.cjs"                             # capability / fingerprint surface dump
```

`selftest.sh` patches **copies** in `$CMF/test/` of `boot/bin/{cmp,bash}`: the
originals carry the armhf `RUNPATH`, and bionic ignores `LD_LIBRARY_PATH`. It
deliberately does **not** export `LD_LIBRARY_PATH` — pointing the armhf Termux
tools at the aarch64 libtree makes every one of them fail with "is 64-bit
instead of 32-bit".

---

## Gotchas

- **Kill the browser before `patchelf`** (`pkill -x camoufox-bin`): otherwise
  `Text file busy`. Use `-x`; `pkill -f` also matches your own shell.
- **`--add-needed` is not idempotent.** The installer strips the six preload
  entries then adds them once; a tree that had been patched by hand carried 42
  `NEEDED` entries for 6 libraries.
- **Everything is absolute** (RUNPATH, interpreter, Xvfb/Mesa env). Moving
  `$CMF` means re-running step 4 (`install.sh --skip-browser --skip-runtime --skip-libs`).
- **H.264/MP4 video does not decode** — the `.deb` has no OpenH264. WebM
  VP8/VP9/AV1 do.
- **Fonts come from `/system/fonts`.** A glyph run with no matching font falls
  back oddly (one example.com paragraph OCR'd as Arabic glyphs on this device);
  tighten `libtree/.../etc/fonts/local.conf` if a page looks wrong.
- **The CLI `--screenshot` may print a `Helper.js:95` teardown error** after
  the PNG is written. Cosmetic.
- Re-extracting packages with `resolve-termux-aarch64.py` gives them the stock
  armhf `RUNPATH` again: always re-run step 4 afterwards (the installer does).

## Files

```
install.sh                    the whole recipe, idempotent
runtime/get-runtime.sh        bionic runtime fetch + SHA-256 + RUNPATH
runtime/SHA256SUMS            pristine-download hashes (10 files)
scripts/resolve-termux-aarch64.py   Termux aarch64 .deb resolver/fetcher/extractor
scripts/trim-libs.py          closure-based libtree trim (dlopen-aware)
scripts/verify-all.sh         14-check acceptance gate (+OCR)
scripts/selftest.sh           runtime-only smoke test (linker64 / cmp / bash)
scripts/rp.sh                per-library RUNPATH stamper used by install.sh
scripts/xvfb-start.sh         dummy X display for WebGL
bin/camoufox                  launcher (CMF baked in at install)
bin/pw-linux.cjs              preload: fakes process.platform='linux'
bin/pw-camoufox.cjs           self-contained Playwright driver
bin/fp-audit.cjs              fingerprint-surface audit
fpgen/launch-fpgen.cjs        identity generator + launcher (--proxy, --webrtc-ip, ...)
fpgen/fpgendata/              pinned fpgen model (values.dat is regenerated from the .zst)
fpgen/src/package/            vendored upstream camoufox JS (fromFpgen/launchOptions)
docs/FPRINT-REPORT.md         fingerprint protocol + evidence
```

## Credits / licences

- Browser: [bd-loser/camoufox-termux](https://github.com/bd-loser/camoufox-termux)
  (Bionic-native build), upstream [daijro/camoufox](https://github.com/daijro/camoufox) (MPL-2.0).
- Bionic runtime files: Android 11 dump by `SOVIET-ANDROID`; Apache-2.0 (Android).
- Termux aarch64 packages: `packages.termux.dev`, each under its upstream licence.
- Upstream Camoufox JS (`fpgen/src/package`): MPL-2.0, see its `LICENSE`.
- Everything in this repo: MIT (see `LICENSE`).

Nothing here is a redistribution of the browser or the packages; `install.sh`
fetches each from its origin at install time.
