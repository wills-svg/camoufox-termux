const CMF = process.env.CMF || require('path').resolve(__dirname, '.');
const G = process.env.PW_MODULES || CMF + '/fpgen/node_modules';
const { firefox } = require(G + '/playwright-core');
const EXE = CMF + '/tree/data/data/com.termux/files/usr/opt/camoufox/camoufox-bin';
(async () => {
  const browser = await firefox.launch({ executablePath: EXE, headless: true, timeout: 120000 });
  console.log('launched, version =', browser.version());
  const page = await browser.newPage();
  await page.setContent('<html><body style="font:16px sans-serif"><h1 id="t">HELLO CAMOUFOX</h1><p>local render test 12345</p></body></html>');
  console.log('DOM text:', await page.evaluate(() => document.getElementById('t').textContent));
  console.log('layout box:', JSON.stringify(await page.evaluate(() => { const r = document.getElementById('t').getBoundingClientRect(); return {w: Math.round(r.width), h: Math.round(r.height)}; })));
  await page.screenshot({ path: CMF + '/tmp/shot-local.png' });
  console.log('LOCAL SCREENSHOT OK');
  console.log('UA:', await page.evaluate(() => navigator.userAgent));
  try {
    await page.goto('https://example.com/', { timeout: 60000, waitUntil: 'load' });
    console.log('NET OK, TITLE:', await page.title());
    await page.screenshot({ path: CMF + '/tmp/shot-net.png' });
    console.log('NET SCREENSHOT OK');
  } catch (e) { console.log('NET FAIL:', (e.message || '').split('\n')[0]); }
  await browser.close();
})().catch((e) => { console.error('FAIL:', (e && e.message ? e.message : String(e)).split('\n').slice(0, 10).join('\n')); process.exit(1); });
