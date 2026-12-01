// Card baseline + port capture. Every source "card" (79 in _ds_manifest.json) is rendered at the viewport the manifest
// declares, once from the SOURCE page and once from the PORT (/design-system/embed?item=card/<id>&bare=1), so each of the
// screenshots in the reference sidebar can be compared mechanically.
//
//   node scripts/fidelity/capture-cards.cjs --side source [--out dir] [--only substr] [--fonts]
//   node scripts/fidelity/capture-cards.cjs --side port --base http://127.0.0.1:3100 [--out dir] [--only substr] [--mode light]
//
// Output: <out>/cards/<id with / as __>.png and .json (landmarks), then compare with scripts/fidelity/compare.cjs
// (pass the two <out> roots; it walks the PNGs under cards/).
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const SIDE = opt('side', 'source');
const BASE = opt('base', 'http://127.0.0.1:3100');
const ONLY = opt('only', null);
const MODE = opt('mode', 'light');
const FONTS = args.includes('--fonts'); // source side only: also load the host app's web fonts (see below)
const HOST_FONT_LINKS = [
  'https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap',
  'https://fonts.googleapis.com/css2?family=Roboto+Flex:opsz,wght@8..144,100..1000&family=Roboto+Serif:opsz,wght@8..144,100..900&display=swap',
  'https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&family=Noto+Sans+Devanagari:wght@400;500;600;700&family=Noto+Sans+Gujarati:wght@400;500;600;700&family=Roboto+Mono:wght@400;500&display=swap',
];
const OUT = opt('out', path.join(L.SP, SIDE === 'source' ? 'baseline-cards' : 'port-cards'));
const SOURCE_ROOT = process.env.DS_SOURCE || 'D:/dev/design system/Enterprise M3 Design System';
const PORT = 5073;

const manifest = JSON.parse(fs.readFileSync(path.join(SOURCE_ROOT, '_ds_manifest.json'), 'utf8'));
const idOf = (p) => p.replace(/\.card\.html$|\.html$/, '');
const fileOf = (id) => id.split('/').join('__');
// The Enterprise Console card is the kit's "Full application" item in the port's nav.
const portItem = (c) => (c.group === 'Enterprise Console' ? 'kit/app' : 'card/' + idOf(c.path));

(async () => {
  const server = SIDE === 'source' ? await L.serve(SOURCE_ROOT, PORT) : null;
  const browser = await L.playwright().chromium.launch({ channel: 'chrome', headless: true, args: ['--force-color-profile=srgb', '--font-render-hinting=none', '--disable-lcd-text'] });
  const dir = path.join(OUT, 'cards');
  fs.mkdirSync(dir, { recursive: true });
  const report = [];
  for (const c of manifest.cards) {
    const id = idOf(c.path);
    if (ONLY && !id.includes(ONLY)) continue;
    const [w, h] = (c.viewport || '1200x800').split('x').map(Number);
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce', colorScheme: 'light', serviceWorkers: 'block' });
    await L.installNetCache(ctx);
    const page = await ctx.newPage();
    const logs = [];
    page.on('pageerror', (e) => logs.push('pageerror: ' + String(e).slice(0, 200)));
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(m.type() + ': ' + m.text().slice(0, 200)); });
    try {
      if (SIDE === 'source') {
        await page.goto(`http://127.0.0.1:${PORT}/${c.path}`, { waitUntil: 'load', timeout: 90000 });
        await page.waitForTimeout(1500);
        if (FONTS) {
          // Font-availability parity: the host app links these faces (src/app/layout.tsx); the source's library pages load none
          // and fall back to Segoe UI / Times. Give the source page the same fonts so the diff measures the card, not the typeface.
          for (const href of HOST_FONT_LINKS) await page.addStyleTag({ url: href }).catch(() => logs.push('font link failed ' + href));
          await page.evaluate(() => document.fonts && document.fonts.ready);
          await page.waitForTimeout(600);
        }
      } else {
        await page.goto(`${BASE}/design-system/embed?item=${encodeURIComponent(portItem(c))}&mode=${MODE}&bare=1`, { waitUntil: 'load', timeout: 90000 });
        await page.waitForFunction((m) => document.documentElement.getAttribute('data-ds-ready') === m + ':#6750A4', MODE, { timeout: 60000 });
        await page.waitForFunction(() => !!document.querySelector('[data-card-ready]'), null, { timeout: 60000 }).catch(() => logs.push('no data-card-ready'));
        await page.waitForTimeout(1200);
      }
      await L.settle(page, 500);
      const base = path.join(dir, fileOf(id));
      await page.screenshot({ path: base + '.png', animations: 'disabled', caret: 'hide' });
      const landmarks = await page.evaluate(L.collectLandmarks);
      fs.writeFileSync(base + '.json', JSON.stringify({ id, name: c.name, group: c.group, viewport: { width: w, height: h }, landmarks, console: logs.slice(0, 20) }, null, 1));
      report.push({ id, group: c.group, vp: `${w}x${h}`, landmarks: landmarks.length, console: logs.length });
      console.log('card', SIDE, id, `${w}x${h}`, 'landmarks=' + landmarks.length, 'console=' + logs.length);
    } catch (e) {
      report.push({ id, group: c.group, error: String(e).slice(0, 160) });
      console.log('FAIL', id, String(e).slice(0, 120));
    }
    await ctx.close();
  }
  await browser.close();
  if (server) server.close();
  fs.writeFileSync(path.join(OUT, `cards-${SIDE}-report.json`), JSON.stringify(report, null, 1));
  console.log('wrote', path.join(OUT, `cards-${SIDE}-report.json`), '| captured', report.filter((r) => !r.error).length, '| failed', report.filter((r) => r.error).length);
})().catch((e) => { console.error(e); process.exit(1); });
