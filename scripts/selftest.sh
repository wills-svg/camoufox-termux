#!/data/data/com.termux/files/usr/bin/sh
# Prove the private aarch64 bionic runtime works, before touching Firefox.
# Stage 1: linker64 itself.  Stage 2: a Termux aarch64 binary needing ONLY libc.so.
# Stage 3: bash (exercises libandroid-support/readline/iconv too).
CMF=${CMF:-$(cd "$(dirname "$0")/.." && pwd)}
B=$CMF/bionic64
L=$CMF/libtree/data/data/com.termux/files/usr/lib
# NOTE: never export LD_LIBRARY_PATH here. Bionic ignores it for these binaries,
# and pointing the *armhf* Termux tools (cp, rm, patchelf...) at the aarch64
# libtree makes every one of them fail with "is 64-bit instead of 32-bit".
echo "=== bionic64 ==="; ls -la $B
echo "=== linker identity ==="; readelf -h $B/linker64 | grep -E 'Class|Machine|Type'
readelf -l $B/linker64 | grep -q INTERP && echo "WARN: linker has PT_INTERP" || echo "OK: no PT_INTERP (kernel can exec it)"
echo "=== stage 1: linker64 with no args (expect bionic usage text) ==="
$B/linker64; echo "exit=$?"
# boot/ binaries carry the stock armhf RUNPATH; bionic ignores LD_LIBRARY_PATH,
# so test patched COPIES (README step 6), never the boot originals.
mkdir -p $CMF/test
cp $CMF/boot/bin/cmp $CMF/test/cmp;  patchelf --set-rpath "$B" $CMF/test/cmp
cp $CMF/boot/bin/bash $CMF/test/bash; patchelf --set-rpath "$B:$L" $CMF/test/bash
echo "=== stage 2: cmp (needs only libc.so) ==="
printf 'same' > $CMF/tmp.a; printf 'same' > $CMF/tmp.b
$B/linker64 $CMF/test/cmp $CMF/tmp.a $CMF/tmp.b; echo "cmp exit=$? (0 = libc read/mmap OK)"
echo "=== stage 3: bash ==="
$B/linker64 $CMF/test/bash -c 'echo BIONIC-OK; echo bash=$BASH_VERSION'; echo "bash exit=$?"
