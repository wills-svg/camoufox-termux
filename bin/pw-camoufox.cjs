#!/usr/bin/env node
// Drive the patched bionic Camoufox. Usage:
//   NODE_OPTIONS="--require $CMF/pw-linux.cjs" node pw-camoufox.cjs [url] [out.png]
// Self-contained: it supplies the env the browser needs (bionic ignores
// LD_LIBRARY_PATH, so paths are baked into the binaries; HOME/TMPDIR matter).
const CMF = process.env.CMF || require('path').resolve(__dirname, '..');
const G = process.env.PW_MODULES || require('path').join(CMF, 'fpgen', 'node_modules');
const { firefox } = require(G + '/playwright-core');
const fs = require('fs');
const EXE = CMF + '/tree/data/data/com.termux/files/usr/opt/camoufox/camoufox-bin';
const TERMLIB = CMF + '/libtree/data/data/com.termux/files/usr';
const PROFILE = process.env.CMF_HOME || CMF + '/profile-browser';
const TMP = process.env.CMF_TMP || CMF + '/tmp';
const url = process.argv[2] || 'https://example.com/';
const out = process.argv[3] || CMF + '/tmp/shot.png';
(async () => {
  for (const d of [PROFILE, TMP]) fs.mkdirSync(d, { recursive: true });
  const browser = await firefox.launch({
    executablePath: EXE,
    headless: true,
    timeout: 120000,
    env: {
      ...process.env,
      HOME: PROFILE, TMPDIR: TMP, XDG_RUNTIME_DIR: TMP,
      FONTCONFIG_PATH: TERMLIB + '/etc/fonts',
      FONTCONFIG_FILE: TERMLIB + '/etc/fonts/fonts.conf',
      MOZ_DISABLE_CONTENT_SANDBOX: '1',
      // software GL via the aarch64 Mesa in our tree; WebGL needs a display
      LIBGL_ALWAYS_SOFTWARE: '1', GALLIUM_DRIVER: 'llvmpipe',
      MESA_LOADER_DRIVER_OVERRIDE: 'llvmpipe', LIBGL_DRIVERS_PATH: TERMLIB + '/lib/dri',
      ...(fs.existsSync('/data/data/com.termux/files/usr/tmp/.X11-unix/X99') && !process.env.DISPLAY ? { DISPLAY: ':99' } : {}),
    },
    firefoxUserPrefs: {
      'webgl.force-enabled': true, 'webgl.disabled': false, 'webgl.out-of-process': false,
      'gfx.webrender.software': true, 'media.cubeb.backend': 'pulse', 'media.autoplay.default': 0,
    },
  });
  console.log('version:', browser.version());
  const page = await browser.newPage();
  await page.goto(url, { timeout: 90000, waitUntil: 'load' });
  console.log('title:', await page.title());
  console.log('url:  ', page.url());
  console.log('ua:   ', await page.evaluate(() => navigator.userAgent));
  const gl = await page.evaluate(() => {
    const c = document.createElement('canvas');
    const g = c.getContext('webgl');
    if (!g) return { webgl: false };
    const d = g.getExtension('WEBGL_debug_renderer_info');
    return { webgl: true, webgl2: !!document.createElement('canvas').getContext('webgl2'),
             renderer: d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER) };
  });
  console.log('gl:   ', JSON.stringify(gl));
  await page.screenshot({ path: out });
  console.log('shot: ', out);
  await browser.close();
})().catch((e) => { console.error('FAIL:', (e && e.message ? e.message : String(e)).split('\n')[0]); process.exit(1); });
