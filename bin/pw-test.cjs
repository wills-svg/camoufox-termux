// Drive the patched bionic Camoufox with Playwright's Juggler protocol.
const CMF = process.env.CMF || require('path').resolve(__dirname, '.');
const G = process.env.PW_MODULES || CMF + '/fpgen/node_modules';
const { firefox } = require(G + '/playwright-core');
const EXE = CMF + '/tree/data/data/com.termux/files/usr/opt/camoufox/camoufox-bin';

(async () => {
  console.log('launching', EXE);
  const browser = await firefox.launch({
    executablePath: EXE,
    headless: true,
    firefoxUserPrefs: { 'toolkit.telemetry.enabled': false },
    timeout: 120000,
  });
  console.log('launched, version =', browser.version());
  const page = await browser.newPage();
  await page.goto('https://example.com/', { timeout: 90000, waitUntil: 'load' });
  console.log('TITLE:', await page.title());
  console.log('H1:', await page.evaluate(() => document.querySelector('h1')?.textContent));
  const ua = await page.evaluate(() => navigator.userAgent);
  console.log('UA:', ua);
  await page.screenshot({ path: CMF + '/tmp/shot-pw.png' });
  console.log('SCREENSHOT OK');
  await browser.close();
})().catch((e) => { console.error('FAIL:', e && e.message ? e.message.split('\n').slice(0, 12).join('\n') : e); process.exit(1); });
