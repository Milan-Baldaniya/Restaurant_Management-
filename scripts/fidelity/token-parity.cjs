// Token parity: every --md-sys-* / --md-ref-* custom property the SOURCE defines, resolved in all four modes, vs the PORT.
// Source page = guidelines card (loads ../styles.css, the same token stack the kit uses). Port page = /design-system/embed.
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');
const ROOT = (process.env.DS_SOURCE || 'D:/dev/design system/Enterprise M3 Design System');
const BASE = process.env.PORT_BASE || 'http://127.0.0.1:3100';
const MODES = ['light', 'dark', 'lightHc', 'darkHc'];

const collectNames = (page) => page.evaluate(() => {
  const set = new Set();
  const walk = (rules) => { for (const r of rules) { if (r.style) for (const p of r.style) if (/^--md-(sys|ref)-/.test(p)) set.add(p); if (r.styleSheet) { try { walk(r.styleSheet.cssRules); } catch (e) { /* cross-origin */ } } else if (r.cssRules) walk(r.cssRules); } };
  for (const s of document.styleSheets) { try { walk(s.cssRules); } catch (e) { /* cross-origin font sheet */ } }
  return [...set].sort();
});
const read = (page, names) => page.evaluate((ns) => {
  const cs = getComputedStyle(document.documentElement); const el = document.createElement('div'); document.body.appendChild(el);
  const norm = (v) => { for (const prop of ['color', 'boxShadow']) { el.style[prop] = ''; el.style[prop] = v; if (el.style[prop]) return getComputedStyle(el)[prop]; } return v; };
  const o = {}; for (const n of ns) { const raw = cs.getPropertyValue(n).trim(); o[n] = norm(raw).toLowerCase().replace(/[ \t\r\n]+/g, ' ').replace(/ ?, ?/g, ','); o['__raw__' + n] = raw; }
  el.remove(); return o; }, names);

(async () => {
  const server = await L.serve(ROOT, 5071);
  const browser = await L.playwright().chromium.launch({ channel: 'chrome', headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
  await L.installNetCache(ctx);
  // SOURCE
  const sp = await ctx.newPage();
  await sp.goto('http://127.0.0.1:5071/guidelines/colors-primary.card.html', { waitUntil: 'load' });
  await sp.waitForTimeout(800);
  const srcNames = await collectNames(sp);
  const src = {};
  for (const m of MODES) { await sp.evaluate((t) => document.documentElement.setAttribute('data-theme', t), L.MODES[m].theme); src[m] = await read(sp, srcNames); }
  // PORT (one load per mode; the scope owns data-theme)
  const port = {}; let portNames = [];
  for (const m of MODES) {
    const pp = await ctx.newPage();
    await pp.goto(`${BASE}/design-system/embed?item=readme&mode=${m}`, { waitUntil: 'load' });
    await pp.waitForFunction((x) => document.documentElement.getAttribute('data-ds-ready') === x + ':#6750A4', m, { timeout: 60000 });
    if (!portNames.length) portNames = await collectNames(pp);
    port[m] = await read(pp, srcNames);
    await pp.close();
  }
  const report = { source: { names: srcNames.length }, port: { names: portNames.length }, perMode: {}, missingInPort: [], mismatches: [] };
  const portSet = new Set(portNames);
  report.missingInPort = srcNames.filter((n) => !portSet.has(n));
  report.portOnly = portNames.filter((n) => !srcNames.includes(n)).length;
  let compared = 0, equal = 0;
  for (const m of MODES) {
    let c = 0, e = 0;
    for (const n of srcNames) {
      if (!portSet.has(n)) continue;
      c++; compared++;
      if (src[m][n] === port[m][n]) { e++; equal++; }
      else report.mismatches.push({ mode: m, name: n, source: src[m][n].slice(0, 80), port: port[m][n].slice(0, 80) });
    }
    report.perMode[m] = { compared: c, equal: e, mismatched: c - e };
  }
  report.totals = { compared, equal, mismatched: compared - equal };
  report.missingValues = Object.fromEntries(report.missingInPort.map((n) => [n, src.light['__raw__' + n]]));
  fs.writeFileSync(path.join(L.SP, 'token-parity.json'), JSON.stringify(report, null, 1));
  console.log('source names', srcNames.length, '| port has', srcNames.length - report.missingInPort.length, '| missing in port', report.missingInPort.length, '| port-only', report.portOnly);
  console.table(report.perMode);
  console.log('mismatch sample:'); console.table(report.mismatches.slice(0, 25));
  console.log('missing-in-port sample:', report.missingInPort.slice(0, 20).join(' '));
  await browser.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
