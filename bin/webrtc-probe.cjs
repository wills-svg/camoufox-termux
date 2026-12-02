// What does CAMOU_CONFIG webrtc:ipv4 do to ICE candidates?
const CMF = process.env.CMF || require('path').resolve(__dirname, '.');
const G = process.env.PW_MODULES || CMF + '/fpgen/node_modules';
const { firefox } = require(G + '/playwright-core');
const TERMLIB = CMF + '/libtree/data/data/com.termux/files/usr';
const label = process.env.LABEL || 'run';
(async () => {
  const cfg = {};
  if (process.env.CAMOU_IP !== undefined) cfg['webrtc:ipv4'] = process.env.CAMOU_IP;
  const env = { ...process.env, HOME: CMF + '/profile-browser', TMPDIR: CMF + '/tmp', XDG_RUNTIME_DIR: CMF + '/tmp',
    FONTCONFIG_PATH: TERMLIB + '/etc/fonts', FONTCONFIG_FILE: TERMLIB + '/etc/fonts/fonts.conf', MOZ_DISABLE_CONTENT_SANDBOX: '1' };
  if (Object.keys(cfg).length) env.CAMOU_CONFIG_1 = JSON.stringify(cfg);
  delete env.LABEL; delete env.CAMOU_IP;
  const prefs = { 'webgl.force-enabled': true };
  if (process.env.BLOCK === '1') prefs['media.peerconnection.enabled'] = false;
  const browser = await firefox.launch({ executablePath: CMF + '/tree/data/data/com.termux/files/usr/opt/camoufox/camoufox-bin', headless: true, timeout: 120000, env, firefoxUserPrefs: prefs });
  const page = await browser.newPage();
  await page.goto('https://example.com/', { timeout: 60000 });
  const out = await page.evaluate(() => new Promise((res) => {
    const o = { rtcPresent: typeof RTCPeerConnection !== 'undefined', cands: [], ips: [] };
    if (!o.rtcPresent) return res(o);
    try {
      const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
      pc.onicecandidate = (e) => { if (e.candidate) o.cands.push(e.candidate.candidate); };
      pc.createDataChannel('x');
      pc.createOffer().then((s) => pc.setLocalDescription(s));
      setTimeout(() => {
        o.ips = [...new Set(o.cands.map((c) => (c.split(' ')[4] || '')).filter(Boolean))];
        o.typ = [...new Set(o.cands.map((c) => (c.split(' typ ')[1] || '').split(' ')[0]).filter(Boolean))];
        try { pc.close(); } catch (e) {}
        res(o);
      }, 9000);
    } catch (e) { o.err = String(e); res(o); }
  }));
  console.log('RESULT ' + label + ' ' + JSON.stringify(out));
  await browser.close();
})().catch((e) => { console.error('FAIL ' + label + ': ' + (e.message || String(e)).split('\n')[0]); process.exit(1); });
