#!/data/data/com.termux/files/usr/bin/sh
# Fetch the private aarch64 Bionic runtime (10 files, ~3.8 MB) from an Android
# device dump, verify SHA-256 of the PRISTINE downloads, then stamp RUNPATH.
# Source: API 30 (Android 11) dump of a Mi 9 Pro. Any arm64 firmware dump works:
#   system/system/apex/com.android.runtime/{bin/linker64,lib64/bionic/*}
#   system/system/lib64/{liblog,libc++,libandroid,libstdc++,libnetd_client}.so
# Fallback dump: growtopiajaw/android_dump_xiaomi_tissot (API 26/27, repo root
# is the system partition, so drop the doubled "system/system/" prefix).
set -e
CMF=${CMF:-$HOME/.cmf}; B=$CMF/bionic64; mkdir -p "$B"; cd "$B"
U=${BIONIC_DUMP:-https://raw.githubusercontent.com/SOVIET-ANDROID/xiaomi_raphael_dump/raphael-user-11-RKQ1.200826.002-V12.5.2.0.RFKMIXM-release-keys}
P=system/system/apex/com.android.runtime
curl -sSL --retry 5 -o linker64          "$U/$P/bin/linker64"
for f in libc.so libm.so libdl.so libdl_android.so; do curl -sSL --retry 5 -o "$f" "$U/$P/lib64/bionic/$f"; done
for f in liblog.so libc++.so libandroid.so libstdc++.so libnetd_client.so; do curl -sSL --retry 5 -o "$f" "$U/system/system/lib64/$f"; done
echo "=== sha256 (pristine downloads) ==="
sha256sum -c "$(dirname "$0")/SHA256SUMS" || { echo "hash mismatch"; exit 1; }
cp linker64 ld-android.so; chmod +x linker64 ld-android.so
# bionic ignores DT_RPATH and LD_LIBRARY_PATH; DT_RUNPATH is per-library -> each needs one
for f in "$B"/*.so; do patchelf --set-rpath "$B" "$f"; done
readelf -l linker64 | grep -q INTERP && echo "WARN: linker has PT_INTERP" || echo "OK: no PT_INTERP (kernel can exec it)"
