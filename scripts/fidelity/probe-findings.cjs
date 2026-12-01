// Live verifyCompliance findings for one rule on one embed item. Usage: node probe-findings.cjs <item> <mode> <rule> [PORT]
// Add --source to audit the SOURCE kit page instead (same rule), for a like-for-like comparison.
const L = require('./lib.cjs');
const [item, mode, rule] = process.argv.slice(2, 5);
const SOURCE = process.argv.includes('--source');
(async () => {
  let server = null; let url;
  if (SOURCE) {
    server = await L.serve((process.env.DS_SOURCE || 'D:/dev/design system/Enterprise M3 Design System'), 5072);
    url = 'http://127.0.0.1:5072/ui_kits/enterprise-console/index.html?mode=' + L.MODES[mode].entMode;
  } else url = 'http://127.0.0.1:' + (process.env.PORT || 3100) + '/design-system/embed?item=' + item + '&mode=' + mode;
  const b = await L.playwright().chromium.launch({ channel: 'chrome' });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  if (SOURCE) await L.installNetCache(ctx);
  const p = await ctx.newPage();
  await p.goto(url, { waitUntil: 'load' });
  if (SOURCE) { await p.waitForFunction(() => document.querySelector('#root') && document.querySelector('#root').children.length > 0); await p.waitForTimeout(800); }
  else { await p.waitForFunction((m) => document.documentElement.getAttribute('data-ds-ready') === m + ':#6750A4', mode); await p.waitForTimeout(600); }
  const ci = process.argv.indexOf('--click'); if (ci > 0) { await p.getByText(process.argv[ci + 1], { exact: true }).first().click(); await p.waitForTimeout(500); }
  await p.addScriptTag({ path: path.join((process.env.DS_SOURCE || 'D:/dev/design system/Enterprise M3 Design System'), 'audit/verifyCompliance.js') });
  const r = await p.evaluate((rl) => window.verifyCompliance(document.body).findings.filter((f) => f.rule === rl).map((f) => ({ m: f.message, e: f.element })), rule);
  const groups = {};
  for (const x of r) { const k = x.m.replace(/[0-9.]+/g, '#') + '  |  ' + x.e.replace(/ ".*/, ''); groups[k] = (groups[k] || 0) + 1; }
  console.log((SOURCE ? 'SOURCE' : 'PORT') + ' ' + rule + ': ' + r.length + ' findings');
  Object.entries(groups).sort((a, c) => c[1] - a[1]).slice(0, 14).forEach(([k, v]) => console.log(String(v).padStart(4), k));
  console.log('samples:'); r.slice(0, 5).forEach((x) => console.log('   ' + x.m + ' | ' + x.e));
  await b.close(); if (server) server.close();
})();
