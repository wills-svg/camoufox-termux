// Audio: full proof — autoplay allowed, state should reach "running" and the clock advance.
const CMF = process.env.CMF || require('path').resolve(__dirname, '.');
const G = process.env.PW_MODULES || CMF + '/fpgen/node_modules';
const { firefox } = require(G + '/playwright-core');
const TERMLIB = CMF + '/libtree/data/data/com.termux/files/usr';
(async () => {
  const browser = await firefox.launch({
    executablePath: CMF + '/tree/data/data/com.termux/files/usr/opt/camoufox/camoufox-bin',
    headless: true, timeout: 90000,
    firefoxUserPrefs: {
      'media.cubeb.backend': 'pulse', 'media.autoplay.default': 0,
      'media.autoplay.blocking_policy': 0, 'media.autoplay.allow-muted': true,
      'dom.suspend_inactive.enabled': false, 'media.suspend-bkgnd-video.enabled': false,
    },
    env: { ...process.env, HOME: CMF + '/profile-browser', TMPDIR: CMF + '/tmp', XDG_RUNTIME_DIR: CMF + '/tmp',
      FONTCONFIG_PATH: TERMLIB + '/etc/fonts', FONTCONFIG_FILE: TERMLIB + '/etc/fonts/fonts.conf', MOZ_DISABLE_CONTENT_SANDBOX: '1' },
  });
  const page = await browser.newPage();
  await page.goto('https://example.com/', { timeout: 60000 });
  const r = await page.evaluate(() => new Promise((resolve) => {
    const info = {};
    try {
      const ac = new AudioContext();
      info.state0 = ac.state;
      const o = ac.createOscillator(), g = ac.createGain();
      g.gain.value = 0.001; o.frequency.value = 440;
      o.connect(g); g.connect(ac.destination); o.start();
      const t0 = ac.currentTime;
      ac.resume().catch(e => { info.resumeErr = String(e); });
      setTimeout(() => {
        info.state1 = ac.state;
        info.clockAdvanced = Math.round((ac.currentTime - t0) * 1000) / 1000;
        info.sampleRate = ac.sampleRate;
        resolve(info);
      }, 1500);
    } catch (e) { info.err = String(e); resolve(info); }
  }));
  console.log('AUDIO3 ' + JSON.stringify(r));
  await browser.close();
})().catch(e => { console.error('FAIL:', (e.message || String(e)).split('\n')[0]); process.exit(1); });
