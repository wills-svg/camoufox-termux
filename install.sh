#!/data/data/com.termux/files/usr/bin/sh
# Camoufox on a 32-bit-only Android device (Termux, no root, no proot).
#
# One idempotent installer for the whole recipe. Every step is re-runnable:
# re-running after a success only re-verifies. Steps can be skipped with flags.
#
#   install.sh                 full install into $CMF (default ~/.cmf)
#   install.sh --dest DIR      install into DIR instead
#   install.sh --skip-browser --skip-runtime --skip-libs --skip-trim --skip-boot
#   install.sh --no-verify     do not run verify-all.sh at the end
#   install.sh --uninstall     remove $CMF (after confirmation) and the launcher
#
# Requires: curl, patchelf, readelf (binutils), dpkg-deb, python3, node, and
# `pkg install xorg-server-xvfb` for WebGL. ~700 MB of disk for the result,
# ~150 MB of downloads.
set -u
DEST=${CMF:-$HOME/.cmf}
SKIP_BROWSER=0; SKIP_RUNTIME=0; SKIP_LIBS=0; SKIP_TRIM=0; SKIP_BOOT=0; VERIFY=1; UNINSTALL=0
while [ $# -gt 0 ]; do
  case "$1" in
    --dest) DEST=$2; shift;;
    --skip-browser) SKIP_BROWSER=1;; --skip-runtime) SKIP_RUNTIME=1;;
    --skip-libs) SKIP_LIBS=1;; --skip-trim) SKIP_TRIM=1;; --skip-boot) SKIP_BOOT=1;;
    --no-verify) VERIFY=0;; --uninstall) UNINSTALL=1;;
    -h|--help) sed -n '2,16p' "$0"; exit 0;;
    *) echo "unknown option: $1"; exit 2;;
  esac; shift
done
HERE=$(cd "$(dirname "$0")" && pwd)
export CMF=$DEST
B=$CMF/bionic64; U=$CMF/libtree/data/data/com.termux/files/usr
T=$U/lib; BR=$CMF/tree/data/data/com.termux/files/usr/opt/camoufox; L=$B/linker64
BROWSER_DEB=camoufox-158.0.1b34-aarch64.deb
BROWSER_URL=https://github.com/bd-loser/camoufox-termux/releases/download/bionic-v158.0.1b34/$BROWSER_DEB
export B T CMF
step() { printf '\n=== %s ===\n' "$*"; }
die() { echo "FAIL: $*" >&2; exit 1; }
need() { command -v "$1" >/dev/null 2>&1 || die "missing tool: $1 (try: pkg install $2)"; }

if [ $UNINSTALL = 1 ]; then
  echo "This removes $CMF entirely and the launcher at \$PREFIX/bin/camoufox. Continue? [y/N]"
  read -r a; [ "$a" = y ] || exit 0
  pkill -x camoufox-bin 2>/dev/null
  rm -rf "$CMF"; rm -f "$PREFIX/bin/camoufox"; echo "removed."; exit 0
fi

for t in curl:curl patchelf:patchelf readelf:binutils dpkg-deb:dpkg python3:python node:nodejs; do need "${t%%:*}" "${t##*:}"; done
mkdir -p "$CMF/tmp"

# ---------------------------------------------------------------- 1. browser
if [ $SKIP_BROWSER = 0 ]; then step "1/7 browser (bd-loser/camoufox-termux, aarch64 bionic)"
  if [ -x "$BR/camoufox-bin" ] && [ ! -f "$CMF/$BROWSER_DEB" ]; then echo "already extracted"; else
    cd "$CMF"; [ -s "$BROWSER_DEB" ] || curl -sSL --retry 5 -o "$BROWSER_DEB" "$BROWSER_URL" || die "browser download failed"
    rm -rf tree; mkdir tree; dpkg-deb -x "$BROWSER_DEB" tree || die "dpkg-deb -x failed"
  fi
fi

# ---------------------------------------------------------- 2. bionic runtime
if [ $SKIP_RUNTIME = 0 ]; then step "2/7 private aarch64 bionic runtime (libnetd_client.so = DNS)"
  sh "$HERE/runtime/get-runtime.sh" || die "runtime fetch/verify failed"
fi
[ -x "$L" ] || die "no linker64 at $L"

# ------------------------------------------------------- 3. termux aarch64 libs
if [ $SKIP_LIBS = 0 ]; then step "3/7 Termux aarch64 packages (gtk3 nss pulseaudio mesa ...)"
  mkdir -p "$CMF/idx"
  # the .xz index variants 404; the plain Packages files are what we parse
  for r in main x11; do
    f=$CMF/idx/$r-aarch64.Packages
    [ -s "$f" ] && [ $SKIP_LIBS = 0 ] && [ "$(find "$f" -mtime -7 | wc -l)" = 1 ] || \
      curl -sSL --retry 5 -o "$f" "https://packages.termux.dev/apt/termux-$r/dists/$([ "$r" = x11 ] && echo x11 || echo stable)/main/binary-aarch64/Packages" || die "index download failed ($r)"
  done
  python3 "$HERE/scripts/resolve-termux-aarch64.py" --root "$CMF/libtree" --cache "$CMF/debs-aarch64" \
    --roots gtk3 libandroid-shmem libandroid-spawn libc++ libnspr libnss libvpx libwebp libjpeg-turbo \
            libevent libffi libpixman zlib libandroid-support readline libiconv pulseaudio \
    || die "package resolve/extract failed"
  rm -rf "$CMF/debs-aarch64"
fi

# ------------------------------------------------- 4. fonts + RUNPATH stamping
step "4/7 fonts + interpreter/RUNPATH stamping"
mkdir -p "$U/etc/fonts"
cat > "$U/etc/fonts/local.conf" <<'EOF'
<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd">
<fontconfig><dir>/system/fonts</dir></fontconfig>
EOF
pkill -x camoufox-bin 2>/dev/null; sleep 1

# (a) every real .so in the tree, recursively, in parallel. The stock armhf
#     RUNPATH on even one sub-dir library makes it bind a 32-bit sibling.
find "$T" -name '*.so*' ! -type l > "$CMF/tmp/allso.txt"
: > "$CMF/tmp/unpatched.txt"
while read -r f; do
  rp=$(readelf -d "$f" 2>/dev/null | sed -n 's/.*(RUNPATH).*\[\(.*\)\]/\1/p' | head -1)
  case "$rp" in *"$T"*) ;; *) echo "$f" >> "$CMF/tmp/unpatched.txt";; esac
done < "$CMF/tmp/allso.txt"
echo "stamping $(wc -l < "$CMF/tmp/unpatched.txt") libraries"
xargs -a "$CMF/tmp/unpatched.txt" -P 4 -n 1 sh "$HERE/scripts/rp.sh"

# (b) bionic matches NEEDED / dlopen names by FILE NAME; termux ships these unversioned
[ -e "$T/libgbm.so.1" ] || ln -sf libgbm.so "$T/libgbm.so.1"
[ -e "$T/libdrm.so.2" ] || ln -sf libdrm.so "$T/libdrm.so.2"

# (c) the browser, its helper, and every shipped .so. Keep a pristine copy once.
if [ ! -f "$CMF/camoufox-bin.orig" ]; then cp "$BR/camoufox-bin" "$CMF/camoufox-bin.orig"; fi
for x in "$BR/camoufox-bin" "$BR"/*.so "$BR/gfxtest"; do patchelf --set-rpath "$B:$T:$BR" "$x"; done
patchelf --set-interpreter "$L" "$BR/camoufox-bin"
patchelf --set-interpreter "$L" "$BR/gfxtest"

# (d) preload the six libs Firefox dlopen()s BY NAME. Idempotent: strip any
#     existing copies first, then add exactly once. (Re-adding blindly grows the
#     NEEDED list by 6 per run; a tree here had 42 entries for 6 libraries.)
for lib in libEGL.so.1 libGLESv2.so.2 libGL.so.1 libgbm.so.1 libdrm.so.2 libpulse.so.0; do
  while readelf -d "$BR/camoufox-bin" | grep -q "\[$lib\]"; do patchelf --remove-needed "$lib" "$BR/camoufox-bin"; done
done
for lib in libEGL.so.1 libGLESv2.so.2 libGL.so.1 libgbm.so.1 libdrm.so.2 libpulse.so.0; do
  patchelf --add-needed "$lib" "$BR/camoufox-bin"
done
readelf -l "$BR/camoufox-bin" | grep -q "$L" || die "interpreter not stamped"
echo "NEEDED: $(readelf -d "$BR/camoufox-bin" | grep -c NEEDED) entries (expect 12)"

# ------------------------------------------------------------- 5. trim libtree
if [ $SKIP_TRIM = 1 ]; then echo "skip trim"; else step "5/7 trim libtree to the real closure"
  python3 "$HERE/scripts/trim-libs.py" --libtree "$T" --browser "$BR" || die "trim failed"
fi

# ---------------------------------------------------- 6. bootstrap (selftest)
if [ $SKIP_BOOT = 0 ] && [ ! -x "$CMF/boot/bin/bash" ]; then step "6/7 Termux aarch64 bootstrap (only for selftest.sh: bash + cmp)"
  cd "$CMF"; curl -sSL --retry 5 -o bootstrap.zip https://github.com/termux/termux-packages/releases/download/bootstrap-2026.11.29-r1%2Bapt.android-7/bootstrap-aarch64.zip \
    || die "bootstrap download failed"
  rm -rf boot; mkdir boot; unzip -q bootstrap.zip -d boot 2>/dev/null || python3 -c "import zipfile;zipfile.ZipFile('bootstrap.zip').extractall('boot')"
  rm -f bootstrap.zip
fi

# ---------------------------------------------------------------- 7. launcher
step "7/7 launcher"
# launcher lives at $CMF/run-camoufox.sh (verify-all.sh and the docs call it by that name),
# with $PREFIX/bin/camoufox as a thin wrapper; CMF is baked in as an ABSOLUTE path.
sed "s#^CMF=.*#CMF=$CMF#" "$HERE/bin/run-camoufox.sh" > "$CMF/run-camoufox.sh"; chmod +x "$CMF/run-camoufox.sh"
grep -q "^CMF=/" "$CMF/run-camoufox.sh" || die "launcher CMF is not absolute"
mkdir -p "$PREFIX/bin"; printf '#!/data/data/com.termux/files/usr/bin/sh\nexec %s/run-camoufox.sh "$@"\n' "$CMF" > "$PREFIX/bin/camoufox"; chmod +x "$PREFIX/bin/camoufox"
cp "$HERE/bin/pw-linux.cjs" "$CMF/pw-linux.cjs"
cp "$HERE/bin/pw-camoufox.cjs" "$CMF/pw-camoufox.cjs"
cp "$HERE/bin/fp-audit.cjs" "$CMF/fp-audit.cjs"
cp "$HERE/bin/"pw-*.cjs "$HERE/bin/webrtc-probe.cjs" "$CMF/"
cp "$HERE/scripts/"*.sh "$HERE/scripts/"*.py "$CMF/"
cp "$HERE/README.md" "$HERE/LICENSE" "$CMF/"
# playwright-core: reuse a copy already on the device if present (cheap), else npm fetches it.
# NOTE: it is ALSO a dependency in fpgen/package.json, so the `npm i` below never prunes it.
if [ ! -d "$CMF/fpgen/node_modules/playwright-core" ]; then
  mkdir -p "$CMF/fpgen/node_modules"
  for cand in "$HOME/.pi/agent/extensions/book-scraper/node_modules/playwright-core" "$HOME/node_modules/playwright-core"; do
    [ -d "$cand" ] && { cp -r "$cand" "$CMF/fpgen/node_modules/playwright-core"; break; }
  done
fi
# fpgen's own runtime deps (fpgen-js, ua-parser-js, ...) -- the vendored upstream
# utils.js imports them by bare package name.
# (guard on every import the vendored upstream code makes: a bare `fpgen-js` check let npm be
# skipped once and impit went missing; a guard on each name is cheap and exact)
for dep in fpgen-js impit playwright-core ua-parser-js; do
  [ -d "$CMF/fpgen/node_modules/$dep" ] || (cd "$CMF/fpgen" && npm i --no-audit --no-fund >/dev/null 2>&1) || die "fpgen deps (npm i in $CMF/fpgen) failed"
done
[ -d "$CMF/fpgen/node_modules/playwright-core" ] || die "playwright-core vanished during npm i"
cp -r "$HERE/fpgen"/* "$CMF/fpgen/"
echo "installed at $CMF ($(du -sh "$CMF" | cut -f1))"

if [ $VERIFY = 1 ]; then step "verify"; sh "$CMF/xvfb-start.sh" >/dev/null 2>&1 || echo "(no Xvfb: WebGL checks will fail; pkg install xorg-server-xvfb)"
  sh "$CMF/verify-all.sh"; fi
