// WebGL probe: try to get software (llvmpipe) WebGL in headless Camoufox.
const CMF = process.env.CMF || require('path').resolve(__dirname, '.');
const G = process.env.PW_MODULES || CMF + '/fpgen/node_modules';
const { firefox } = require(G + '/playwright-core');
const TERMLIB = CMF + '/libtree/data/data/com.termux/files/usr';
const PREFS = {
  'webgl.force-enabled': true,
  'webgl.disabled': false,
  'webgl.out-of-process': false,
  'gfx.webrender.software': true,
  'gfx.webrender.all': true,
  'layers.acceleration.force-enabled': false,
  'security.sandbox.content.level': 0,
  'dom.webgpu.enabled': false,
};
const ENVV = {
  ...process.env,
  HOME: CMF + '/profile-browser', TMPDIR: CMF + '/tmp', XDG_RUNTIME_DIR: CMF + '/tmp',
  FONTCONFIG_PATH: TERMLIB + '/etc/fonts', FONTCONFIG_FILE: TERMLIB + '/etc/fonts/fonts.conf',
  MOZ_DISABLE_CONTENT_SANDBOX: '1',
  LIBGL_ALWAYS_SOFTWARE: '1', GALLIUM_DRIVER: 'llvmpipe', MESA_LOADER_DRIVER_OVERRIDE: 'llvmpipe',
  EGL_PLATFORM: 'surfaceless', MOZ_X11_EGL: '1',
};
(async () => {
  const browser = await firefox.launch({ executablePath: CMF + '/tree/data/data/com.termux/files/usr/opt/camoufox/camoufox-bin', headless: true, firefoxUserPrefs: PREFS, env: ENVV, timeout: 120000 });
  const page = await browser.newPage();
  await page.goto('https://example.com/', { timeout: 60000 });
  const r = await page.evaluate(() => {
    const out = { canvasWebgl: false, canvasWebgl2: false, err: null, ctxLost: null };
    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    c.addEventListener('webglcontextcreationerror', (e) => { out.err = String(e.statusMessage || e); });
    let gl = null;
    try { gl = c.getContext('webgl'); } catch (e) { out.err = String(e); }
    out.canvasWebgl = !!gl;
    if (gl) {
      const d = gl.getExtension('WEBGL_debug_renderer_info');
      out.version = gl.getParameter(gl.VERSION);
      out.vendor = gl.getParameter(gl.VENDOR);
      out.renderer = gl.getParameter(gl.RENDERER);
      if (d) { out.unmaskedVendor = gl.getParameter(d.UNMASKED_VENDOR_WEBGL); out.unmaskedRenderer = gl.getParameter(d.UNMASKED_RENDERER_WEBGL); }
      out.maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE);
      out.ctxLost = gl.isContextLost();
    }
    try { out.canvasWebgl2 = !!document.createElement('canvas').getContext('webgl2'); } catch (e) {}
    return out;
  });
  console.log('WEBGL ' + JSON.stringify(r, null, 1));
  await page.screenshot({ path: CMF + '/tmp/gl.png' });
  await browser.close();
})().catch(e => { console.error('FAIL:', (e.message || String(e)).split('\n')[0]); process.exit(1); });
