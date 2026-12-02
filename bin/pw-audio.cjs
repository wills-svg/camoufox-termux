// Audio/cubeb probe: does the pulse backend initialise in headless Camoufox?
const CMF = process.env.CMF || require('path').resolve(__dirname, '.');
const G = process.env.PW_MODULES || CMF + '/fpgen/node_modules';
const { firefox } = require(G + '/playwright-core');
const TERMLIB = CMF + '/libtree/data/data/com.termux/files/usr';
(async () => {
  const browser = await firefox.launch({ executablePath: CMF + '/tree/data/data/com.termux/files/usr/opt/camoufox/camoufox-bin', headless: true, timeout: 120000,
    firefoxUserPrefs: { 'media.cubeb.backend': 'pulse', 'media.volume_scale': '1.0' },
    env: { ...process.env, HOME: CMF + '/profile-browser', TMPDIR: CMF + '/tmp', XDG_RUNTIME_DIR: CMF + '/tmp',
      FONTCONFIG_PATH: TERMLIB + '/etc/fonts', FONTCONFIG_FILE: TERMLIB + '/etc/fonts/fonts.conf', MOZ_DISABLE_CONTENT_SANDBOX: '1' } });
  const page = await browser.newPage();
  await page.goto('https://example.com/', { timeout: 60000 });
  const r = await page.evaluate(async () => {
    const out = {};
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      const ac = new AC();
      out.state = ac.state; out.sampleRate = ac.sampleRate; out.channels = ac.destination.channelCount;
      const o = ac.createOscillator(); const g = ac.createGain();
      g.gain.value = 0.0001; o.connect(g); g.connect(ac.destination); o.start();
      await ac.resume().catch(e => { out.resumeErr = String(e); });
      await new Promise(r => setTimeout(r, 700));
      out.stateAfter = ac.state;
      out.currentTime = Math.round(ac.currentTime * 1000) / 1000;
      out.baseLatency = ac.baseLatency;
      o.stop(); await ac.close().catch(() => {});
    } catch (e) { out.err = String(e); }
    return out;
  });
  console.log('AUDIO ' + JSON.stringify(r));
  const gl = await browser.newPage();
  await gl.goto('https://example.com/');
  await browser.close();
})().catch(e => { console.error('FAIL:', (e.message || String(e)).split('\n')[0]); process.exit(1); });
