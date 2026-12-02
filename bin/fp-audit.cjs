// Broad capability / fingerprint surface audit of the patched Camoufox.
const CMF = process.env.CMF || require('path').resolve(__dirname, '..');
const G = process.env.PW_MODULES || require('path').join(CMF, 'fpgen', 'node_modules');
const { firefox } = require(G + '/playwright-core');
const TERMLIB = CMF + '/libtree/data/data/com.termux/files/usr';
(async () => {
  const browser = await firefox.launch({
    executablePath: CMF + '/tree/data/data/com.termux/files/usr/opt/camoufox/camoufox-bin',
    headless: true, timeout: 120000,
    firefoxUserPrefs: { 'webgl.force-enabled': true, 'webgl.out-of-process': false, 'gfx.webrender.software': true, 'media.cubeb.backend': 'pulse', 'media.autoplay.default': 0 },
    env: { ...process.env, HOME: CMF + '/profile-browser', TMPDIR: CMF + '/tmp', XDG_RUNTIME_DIR: CMF + '/tmp',
      FONTCONFIG_PATH: TERMLIB + '/etc/fonts', FONTCONFIG_FILE: TERMLIB + '/etc/fonts/fonts.conf', MOZ_DISABLE_CONTENT_SANDBOX: '1',
      LIBGL_ALWAYS_SOFTWARE: '1', GALLIUM_DRIVER: 'llvmpipe', MESA_LOADER_DRIVER_OVERRIDE: 'llvmpipe', LIBGL_DRIVERS_PATH: TERMLIB + '/lib/dri',
      ...(require('fs').existsSync('/data/data/com.termux/files/usr/tmp/.X11-unix/X99') ? { DISPLAY: ':99' } : {}) },
  });
  const page = await browser.newPage();
  await page.goto('https://example.com/', { timeout: 60000 });
  const r = await page.evaluate(async () => {
    const out = {};
    const c = document.createElement('canvas'); c.width = 240; c.height = 60;
    const g = c.getContext('2d'); g.textBaseline = 'top'; g.font = '16px sans-serif';
    g.fillStyle = '#f60'; g.fillRect(0, 0, 100, 20); g.fillStyle = '#069';
    g.fillText('Camoufox audit \u2603 \u2744', 2, 22); g.strokeStyle = '#0aa'; g.arc(60, 40, 18, 0, 6.3); g.stroke();
    const durl = c.toDataURL();
    out.canvas = { len: durl.length, tail: durl.slice(-24) };
    try {
      const gl = document.createElement('canvas').getContext('webgl');
      const d = gl.getExtension('WEBGL_debug_renderer_info');
      out.webgl = { renderer: d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
        vendor: d ? gl.getParameter(d.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
        ver: gl.getParameter(gl.VERSION), maxTex: gl.getParameter(gl.MAX_TEXTURE_SIZE),
        maxRenderbuffer: gl.getParameter(gl.MAX_RENDERBUFFER_SIZE), extCount: gl.getSupportedExtensions().length,
        params: [gl.getParameter(gl.ALIASED_LINE_WIDTH_RANGE)?.toString(), gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS)] };
    } catch (e) { out.webgl = 'err ' + e; }
    try {
      const oac = new OfflineAudioContext(1, 44100, 44100);
      const o = oac.createOscillator(); o.type = 'triangle'; o.frequency.value = 10000;
      const comp = oac.createDynamicsCompressor();
      o.connect(comp); comp.connect(oac.destination); o.start(0);
      const buf = await oac.startRendering();
      const ch = buf.getChannelData(0); let sum = 0;
      for (let i = 4500; i < 5000; i++) sum += Math.abs(ch[i]);
      out.audioFingerprint = Math.round(sum * 1e6) / 1e6;
    } catch (e) { out.audioFingerprint = 'err ' + e; }
    try { out.devices = (await navigator.mediaDevices.enumerateDevices()).map((x) => x.kind + ':' + (x.label || 'unlabeled')).slice(0, 8); } catch (e) { out.devices = 'err ' + e; }
    try {
      out.speech = speechSynthesis.getVoices().length;
      out.speechNames = speechSynthesis.getVoices().slice(0, 3).map((v) => v.name);
    } catch (e) { out.speech = 'err ' + e; }
    try {
      const fam = ['Arial', 'Times New Roman', 'Courier New', 'DejaVu Sans', 'Liberation Sans', 'Noto Sans', 'Roboto', 'Segoe UI', 'Helvetica', 'Verdana', 'Georgia', 'Wingdings'];
      out.fonts = fam.filter((f) => document.fonts.check('12px "' + f + '"'));
    } catch (e) { out.fonts = 'err ' + e; }
    try {
      const v = document.createElement('video');
      out.codecs = {};
      for (const t of ['video/webm; codecs="vp8"', 'video/webm; codecs="vp9"', 'video/webm; codecs="av01.0.05M.08"', 'video/mp4; codecs="avc1.42E01E"', 'video/mp4; codecs="mp4a.40.2"', 'audio/mpeg', 'audio/ogg; codecs=opus', 'audio/mp4; codecs="mp4a.40.2"', 'audio/flac'])
        out.codecs[t] = v.canPlayType(t) || 'no';
    } catch (e) { out.codecs = 'err ' + e; }
    out.misc = { dpr: devicePixelRatio, outer: [outerWidth, outerHeight], inner: [innerWidth, innerHeight],
      mem: navigator.deviceMemory, plugins: navigator.plugins.length, mimes: navigator.mimeTypes.length,
      pdfViewer: navigator.pdfViewerEnabled, dnt: navigator.doNotTrack, cookie: navigator.cookieEnabled,
      localStorage: (() => { try { localStorage.setItem('x', '1'); localStorage.removeItem('x'); return true; } catch (e) { return false; } })(),
      indexedDB: !!window.indexedDB, serviceWorker: 'serviceWorker' in navigator, sharedArrayBuffer: typeof SharedArrayBuffer !== 'undefined' };
    return out;
  });
  console.log('AUDIT ' + JSON.stringify(r, null, 1));
  // WebRTC leak probe (bounded)
  const rtc = await page.evaluate(() => new Promise((res) => {
    const o = { cands: [], err: null };
    try {
      const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
      pc.onicecandidate = (e) => { if (e.candidate) o.cands.push(e.candidate.candidate.split(' typ ')[0]); };
      pc.createDataChannel('x'); pc.createOffer().then((s) => pc.setLocalDescription(s));
      setTimeout(() => { try { pc.close(); } catch (e) {} res(o); }, 8000);
    } catch (e) { o.err = String(e); res(o); }
  }));
  console.log('WEBRTC ' + JSON.stringify(rtc));
  await browser.close();
})().catch((e) => { console.error('FAIL:', (e.message || String(e)).split('\n')[0]); process.exit(1); });
