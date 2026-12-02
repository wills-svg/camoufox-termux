#!/data/data/com.termux/files/usr/bin/sh
# Start a dummy X display so Firefox's native GL path (and thus WebGL) works.
# Termux/X11 only: needs `pkg install xorg-server-xvfb`. Reused if already up.
D=${XVFB_DISPLAY:-:99}
SOCK="${TMPDIR:-/tmp}/.X11-unix/X${D#:}"
[ -S "$PREFIX/tmp/.X11-unix/X${D#:}" ] && { echo "$D already running"; exit 0; }
command -v Xvfb >/dev/null 2>&1 || { echo "Xvfb not installed (pkg install xorg-server-xvfb)"; exit 1; }
Xvfb "$D" -screen 0 "${XVFB_GEOMETRY:-1366x768x24}" -nolisten tcp >/dev/null 2>&1 &
for i in 1 2 3 4 5 6 7 8 9 10; do sleep 1; [ -S "$PREFIX/tmp/.X11-unix/X${D#:}" ] && { echo "started $D"; exit 0; }; done
echo "Xvfb failed to start"; exit 1
