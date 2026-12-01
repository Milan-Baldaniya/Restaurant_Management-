// Port verifyCompliance findings vs the source baseline's, per shot, EXCLUDING motion/duration (an artefact of the
// reduced-motion emulation used for deterministic captures: durations collapse to ~0 and are all flagged).
// Usage: node compliance-compare.cjs <baselineDir> <portDir> [--only kit|templates]
const fs = require('fs');
const path = require('path');
const [BASE, PORT] = [process.argv[2], process.argv[3]];
const ONLY = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : 'all';
const walk = (d) => (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)])) : []);
const RULES = ['a11y/name', 'a11y/touch-target', 'color/contrast', 'text/truncation'];
const rows = []; const tot = { base: {}, port: {} };
for (const f of walk(BASE).filter((x) => x.endsWith('.json') && !/manifest|summary|validation|report/.test(path.basename(x)))) {
  const rel = path.relative(BASE, f);
  if (ONLY !== 'all' && !rel.startsWith(ONLY === 'kit' ? 'kit' : 'templates')) continue;
  const pf = path.join(PORT, rel);
  if (!fs.existsSync(pf)) continue;
  const b = JSON.parse(fs.readFileSync(f, 'utf8')).compliance?.counts || {};
  const p = JSON.parse(fs.readFileSync(pf, 'utf8')).compliance?.counts || {};
  const row = { shot: rel.split(path.sep).join('/').replace(/\.json$/, '') };
  let worse = false;
  for (const r of RULES) { const bv = b[r] || 0, pv = p[r] || 0; row[r] = `${bv}→${pv}`; tot.base[r] = (tot.base[r] || 0) + bv; tot.port[r] = (tot.port[r] || 0) + pv; if (pv > bv) worse = true; }
  row.verdict = worse ? 'WORSE' : 'ok'; rows.push(row);
}
console.table(rows.filter((r) => /-light$/.test(r.shot) || r.verdict === 'WORSE'));
console.log('shots compared:', rows.length, '| worse than source:', rows.filter((r) => r.verdict === 'WORSE').length);
console.table(RULES.map((r) => ({ rule: r, 'source total': tot.base[r] || 0, 'port total': tot.port[r] || 0 })));
