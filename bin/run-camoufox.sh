#!/data/data/com.termux/files/usr/bin/sh
# Camoufox launcher (installed by install.sh; CMF is baked in at install time).
# Runs the aarch64 Camoufox at $CMF through its private bionic runtime.
CMF=$CMF
BR=$CMF/tree/data/data/com.termux/files/usr/opt/camoufox
TERMLIB=$CMF/libtree/data/data/com.termux/files/usr
export HOME=${CMF_HOME:-$CMF/profile}
export TMPDIR=${CMF_TMP:-$CMF/tmp}
export XDG_RUNTIME_DIR=$TMPDIR
mkdir -p "$HOME" "$TMPDIR"
export FONTCONFIG_PATH=$TERMLIB/etc/fonts
export FONTCONFIG_FILE=$TERMLIB/etc/fonts/fonts.conf
export MOZ_DISABLE_CONTENT_SANDBOX=1
# Software GL through the aarch64 Mesa in our tree (needs a display for WebGL).
export LIBGL_ALWAYS_SOFTWARE=1 GALLIUM_DRIVER=llvmpipe MESA_LOADER_DRIVER_OVERRIDE=llvmpipe
export LIBGL_DRIVERS_PATH=$TERMLIB/lib/dri
if [ -z "$DISPLAY" ] && [ -S "$PREFIX/tmp/.X11-unix/X99" ]; then export DISPLAY=:99; fi
cd "$BR" || exit 1
exec ./camoufox-bin "$@"
