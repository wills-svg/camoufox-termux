#!/data/data/com.termux/files/usr/bin/sh
# One-shot proof that the whole Camoufox-on-32-bit-Android install works.
CMF=${CMF:-$(cd "$(dirname "$0")/.." && pwd)}
B=$CMF/bionic64; T=$CMF/libtree/data/data/com.termux/files/usr; BR=$CMF/tree/data/data/com.termux/files/usr/opt/camoufox
pass=0; fail=0
chk() { if [ "$2" = 0 ]; then echo "PASS  $1"; pass=$((pass+1)); else echo "FAIL  $1"; fail=$((fail+1)); fi; }

echo "== 1. runtime files =="
[ -x "$B/linker64" ]; chk "linker64 present+executable" $?
readelf -l "$B/linker64" | grep -q INTERP; [ $? -ne 0 ]; chk "linker64 has no PT_INTERP" $?
readelf -d "$BR/camoufox-bin" | grep -q 'libEGL.so.1'; chk "dlopen'd libs preloaded (DT_NEEDED)" $?
readelf -l "$BR/camoufox-bin" | grep -q "$B/linker64"; chk "camoufox-bin interpreter -> private linker64" $?

echo "== 2. version =="
CMF_HOME=$CMF/profile CMF_TMP=$CMF/tmp timeout 120 "$CMF/run-camoufox.sh" --version 2>/dev/null | grep -q 'Camoufox Camoufox'; chk "camoufox-bin --version" $?

echo "== 3. CLI screenshot =="
pkill -x camoufox-bin 2>/dev/null; rm -f "$CMF/tmp/v-cli.png"
CMF_HOME=$CMF/profile CMF_TMP=$CMF/tmp timeout 180 "$CMF/run-camoufox.sh" --headless --screenshot "$CMF/tmp/v-cli.png" https://example.com/ >/dev/null 2>&1
[ -s "$CMF/tmp/v-cli.png" ]; chk "CLI --screenshot wrote a PNG" $?
if command -v tesseract >/dev/null 2>&1; then
  tesseract "$CMF/tmp/v-cli.png" - 2>/dev/null | grep -qi 'documentation examples'
  chk "OCR of that PNG reads example.com text" $?
else
  echo "SKIP  OCR of that PNG (pkg install tesseract to enable; PNG is non-empty)"
fi

echo "== 4. display for WebGL =="
[ -S "$PREFIX/tmp/.X11-unix/X99" ]; chk "Xvfb :99 socket present" $?

echo "== 5. Playwright: render + WebGL + anti-detect =="
export NODE_OPTIONS="--require $CMF/pw-linux.cjs"
out=$(timeout 300 node "$CMF/pw-camoufox.cjs" https://example.com/ "$CMF/tmp/v-pw.png" 2>&1)
echo "$out" | sed 's/^/      /'
echo "$out" | grep -q 'title: Example Domain'; chk "Playwright goto + title" $?
echo "$out" | grep -q '"webgl":true'; chk "WebGL enabled (llvmpipe)" $?
echo "$out" | grep -q 'navigator.webdriver\|Linux x86_64'; chk "anti-detect identity (spoofed Linux x86_64)" $?

echo "== 6. audio (PulseAudio) =="
a=$(timeout 300 node "$CMF/pw-audio3.cjs" 2>&1 | grep -E '^AUDIO3')
echo "      $a"
echo "$a" | grep -q '"state1":"running"'; chk "AudioContext reached running" $?
echo "$a" | grep -q 'clockAdvanced'; chk "audio clock advances" $?

echo "== 7. WebRTC public IP is spoofed (no real-IP leak) =="
# This step launches a second browser right after checks 5-6; clear strays first
# so a still-shutting-down instance cannot make the launch fail.
pkill -x camoufox-bin 2>/dev/null; sleep 1
WLOG="$CMF/tmp/verify-webrtc.log"
( cd "$CMF/fpgen" && timeout 400 node launch-fpgen.cjs --webrtc-ip 203.0.113.77 ) > "$WLOG" 2>&1
rc=$?
w=$(grep -E 'observed srflx IP|^  mode ' "$WLOG")
echo "$w" | sed 's/^/      /'
[ "$rc" = 0 ]; chk "fpgen launcher exit code ($rc)" $?
echo "$w" | grep -q 'observed srflx IP : 203.0.113.77'; chk "ICE srflx reports the spoofed IP" $?
if ! echo "$w" | grep -q 'observed srflx IP : 203.0.113.77'; then
  echo "      --- launcher log tail (for diagnosis) ---"
  tail -15 "$WLOG" | sed 's/^/      /'
fi

echo
echo "==== $pass passed, $fail failed ===="
[ "$fail" = 0 ]
