#!/usr/bin/env python3
"""Trim libtree to the set of libraries Camoufox actually loads.

Safe because it walks DT_NEEDED from *every* root that can pull a library in:

  1. camoufox-bin + its sibling .so's (libxul, libmozsqlite3, libmozgtk, ...)
  2. the six libraries Firefox dlopen()s by name, preloaded as DT_NEEDED
     (libEGL.so.1 libGLESv2.so.2 libGL.so.1 libgbm.so.1 libdrm.so.2 libpulse.so.0)
  3. the NSS/NSPR family -- libnss3 loads softoken/freebl/ckbi BY NAME, so no
     DT_NEEDED edge points at them.  Each is a ROOT here, so its own deps come
     along: libsoftokn3 NEEDS libsqlite3.so (that was the regression: sqlite is
     not a Firefox dlopen, it is NSS's).
  4. Mesa's dri drivers + gallium + LLVM (dlopen'd by libGL/libEGL at init).
  5. libpulse's modules (dlopen'd at context init).
  6. GTK3 / gdk-pixbuf / pango / cairo module dirs (dlopen'd lazily).

Also deletes build-only files: include/, share/{gir-1.0,icons,doc,man,locale},
lib/{pkgconfig,cmake}, *.la, *.a, *.py, and python's libpython.

Usage: trim-libs.py [--dry-run] [--libtree DIR] [--browser DIR]
Exit 0 on success, 2 if the closure is empty (refuse to trim -- that would
delete everything).
"""
import argparse, os, subprocess, sys

CMF = os.environ.get("CMF") or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_LIB = f"{CMF}/libtree/data/data/com.termux/files/usr/lib"
DEFAULT_BR = f"{CMF}/tree/data/data/com.termux/files/usr/opt/camoufox"

DLOPEN_ROOTS = ("libEGL.so.1", "libGLESv2.so.2", "libGL.so.1", "libgbm.so.1",
                "libdrm.so.2", "libpulse.so.0")
# selftest.sh's bash stage runs a bootstrap bash through this libtree
BASH_ROOTS = ("libreadline.so.8", "libncursesw.so.6", "libhistory.so.8", "libandroid-support.so")
NSS_ROOTS = ("libsoftokn3.so", "libfreebl3.so", "libfreeblpriv3.so", "libnssckbi.so",
             "libnssdbm3.so", "libnsssysinit.so", "libsmime3.so", "libnssutil3.so",
             "libssl3.so", "libnss3.so", "libnspr4.so", "libplc4.so", "libplds4.so")
MESA_ROOTS_GLOB = ("libgallium-*.so", "libLLVM*.so*", "libEGL_mesa.so*", "libGLX_mesa.so*",
                   "libGLX.so.0", "libGLdispatch.so*", "libOpenGL.so*", "libGLESv1_CM.so*")
MODULE_DIRS = ("dri", "pulseaudio", "gdk-pixbuf-2.0", "gtk-3.0", "gtk-2.0", "pango", "cairo",
               "engines-3", "gbm", "egl", "libpng", "weston", "vdpau", "d3d")
BUILD_JUNK_DIRS = ("include", "share/gir-1.0", "share/icons", "share/doc", "share/man",
                  "share/locale", "lib/pkgconfig", "lib/cmake", "lib/python3*",
                  "lib/tk", "lib/tcl8", "lib/itcl4*", "lib/sqlite3", "lib/terminfo")


def readelf_needed(p):
    try:
        out = subprocess.run(["readelf", "-d", p], capture_output=True, text=True).stdout
    except Exception:
        return []
    return [l.split("[")[1].rstrip("]") for l in out.splitlines() if "NEEDED" in l and "[" in l]


def find(name, extra, T):
    # bionic matches by file name; look in the caller's dir first, then the lib root
    for d in (extra, T):
        p = os.path.join(d, name)
        if os.path.lexists(p):
            return os.path.realpath(p)
    return None


def closure(roots, T):
    keep = set()
    queue = [r for r in roots if os.path.exists(r)]
    while queue:
        p = queue.pop()
        rp = os.path.realpath(p)
        if rp in keep:
            continue
        keep.add(rp)
        for n in readelf_needed(rp):
            tgt = find(n, os.path.dirname(rp), T)
            if tgt:
                queue.append(tgt)
    return keep


def collect_roots(T, BR):
    import glob
    roots = [os.path.join(BR, f) for f in os.listdir(BR)
             if f.endswith(".so") or f in ("camoufox-bin", "gfxtest")]
    for n in DLOPEN_ROOTS + NSS_ROOTS + BASH_ROOTS:
        p = os.path.join(T, n)
        if os.path.lexists(p):
            roots.append(p)
    for g in MESA_ROOTS_GLOB:
        roots += glob.glob(os.path.join(T, g))
    for d in MODULE_DIRS:
        dp = os.path.join(T, d)
        if os.path.isdir(dp):
            for root, _, files in os.walk(dp):
                roots += [os.path.join(root, f) for f in files if ".so" in f]
    return roots


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--libtree", default=DEFAULT_LIB)
    ap.add_argument("--browser", default=DEFAULT_BR)
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    T, BR = a.libtree, a.browser
    if not os.path.isdir(T) or not os.path.isdir(BR):
        sys.exit(f"trim-libs: missing {T} or {BR}")

    keep = closure(collect_roots(T, BR), T)
    if len(keep) < 20:
        sys.exit(f"trim-libs: closure has only {len(keep)} libs -- refusing to trim "
                 "(is libtree stamped? is the browser dir right?)")

    removed = freed = 0
    victims = []
    for root, dirs, files in os.walk(T):
        for f in files:
            p = os.path.join(root, f)
            if os.path.islink(p):
                continue  # symlinks cost nothing and keep soname lookups intact
            if ".so" not in f:
                continue
            if os.path.realpath(p) in keep:
                continue
            victims.append(p)
    # build junk
    U = os.path.dirname(os.path.dirname(T))
    for d in BUILD_JUNK_DIRS:
        for p in glob.glob(os.path.join(U, d)):
            victims.append(p)
    for p in victims:
        if os.path.isdir(p):
            freed += sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(p) for f in fs)
        else:
            freed += os.path.getsize(p)
        removed += 1
        if not a.dry_run:
            import shutil
            shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
    print(f"trim-libs: {'would remove' if a.dry_run else 'removed'} {removed} entries, "
          f"{freed/1e6:.1f} MB; closure kept {len(keep)} libs")
    return 0


if __name__ == "__main__":
    import glob  # noqa: needed inside main when dry-run lists junk
    sys.exit(main())
