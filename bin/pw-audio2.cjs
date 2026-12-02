// Bounded audio probe: which cubeb backend hangs, and why.
const CMF = process.env.CMF || require('path').resolve(__dirname, '.');
const G = process.env.PW_MODULES || CMF + '/fpgen/node_modules';
const { firefox } = require(G + '/playwright-core');
const TERMLIB = CMF + '/libtree/data/data/com.termux/files/usr';
const backend = process.env.CUBEB_BACKEND || '';
const prefs = { 'media.volume_scale': '1.0' };
if (backend) prefs['media.cubeb.backend'] = backend;
(async () => {
  const browser = await firefox.launch({
    executablePath: CMF + '/tree/data/data/com.termux/files/usr/opt/camoufox/camoufox-bin',
    headless: true, timeout: 90000, firefoxUserPrefs: prefs,
    env: { ...process.env, HOME: CMF + '/profile-browser', TMPDIR: CMF + '/tmp', XDG_RUNTIME_DIR: CMF + '/tmp',
      FONTCONFIG_PATH: TERMLIB + '/etc/fonts', FONTCONFIG_FILE: TERMLIB + '/etc/fonts/fonts.conf', MOZ_DISABLE_CONTENT_SANDBOX: '1' },
  });
  const page = await browser.newPage();
  await page.goto('https://example.com/', { timeout: 60000 });
  const r = await page.evaluate(() => {
    const done = (o) => o;
    return new Promise((resolve) => {
      const t = setTimeout(() => resolve(done({ timeout: true })), 12000);
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        const ac = new AC();
        const info = { ctor: true, state: ac.state, sampleRate: ac.sampleRate, channels: ac.destination.channelCount };
        ac.resume().then(() => { info.resume = ac.state; }).catch((e) => { info.resumeErr = String(e); });
        setTimeout(() => { clearTimeout(t); info.currentTime = Math.round(ac.currentTime * 1000) / 1000; info.state2 = ac.state; resolve(info); }, 1500);
      } catch (e) { clearTimeout(t); resolve(done({ err: String(e) })); }
    });
  });
  console.log('AUDIO backend=' + (backend || 'default') + ' ' + JSON.stringify(r));
  await browser.close();
})().catch((e) => { console.error('FAIL backend=' + (backend || 'default') + ': ' + (e.message || String(e)).split('\n')[0]); process.exit(1); });
