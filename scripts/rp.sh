#!/data/data/com.termux/files/usr/bin/sh
# Stamp one library's DT_RUNPATH. Usage: B=<bionic64> T=<libtree/lib> rp.sh <file>
# Bionic ignores DT_RPATH and LD_LIBRARY_PATH; DT_RUNPATH is per-library (not
# transitive), so EVERY .so needs its own. The trailing dirname lets a library
# find siblings in its own module dir (pulseaudio/, dri/, gtk-3.0/...).
exec patchelf --set-rpath "$B:$T:$(dirname "$1")" "$1"
