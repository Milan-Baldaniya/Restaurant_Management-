// Summarises a compare-report.json by group (kit / each template) and by mode.
const fs = require('fs');
const rep = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const norm = (s) => s.shot.split('\\').join('/');
const group = (s) => { const p = norm(s).split('/'); return p[0] === 'kit' ? 'kit' : p[0] + '/' + p[1]; };
const modeOf = (s) => norm(s).replace(/\.png$/, '').split('-').pop();
const agg = {};
for (const s of rep) {
  const k = group(s); const a = (agg[k] = agg[k] || { shots: 0, pass: 0, missing: 0, diffSum: 0, diffN: 0, gM: 0, gOk: 0, stSum: 0, stN: 0 });
  a.shots++;
  if (s.status === 'PASS') a.pass++;
  if (s.status.startsWith('MISSING')) { a.missing++; continue; }
  a.diffSum += s.badPct; a.diffN++;
  if (s.geometry) { a.gM += s.geometry.matched; a.gOk += s.geometry.withinTol; if (s.geometry.styleEqualPct != null) { a.stSum += s.geometry.styleEqualPct; a.stN++; } }
}
console.table(Object.entries(agg).map(([k, a]) => ({ group: k, shots: a.shots, pass: a.pass, missing: a.missing, 'avg diff%': +(a.diffSum / (a.diffN || 1)).toFixed(2), 'boxes in tol': a.gM ? (100 * a.gOk / a.gM).toFixed(0) + '%' : '-', 'avg style eq%': a.stN ? +(a.stSum / a.stN).toFixed(1) : '-' })));
const byMode = {};
for (const s of rep) { if (s.status.startsWith('MISSING')) continue; const k = (norm(s).startsWith('kit') ? 'kit ' : 'tpl ') + modeOf(s); byMode[k] = byMode[k] || { n: 0, pass: 0 }; byMode[k].n++; if (s.status === 'PASS') byMode[k].pass++; }
console.table(byMode);
const only = process.argv[3];
if (only) {
  const rows = rep.filter((s) => !s.status.startsWith('MISSING') && norm(s).includes(only)).map((s) => ({ shot: norm(s), status: s.status, 'diff%': s.badPct, boxes: s.geometry ? `${s.geometry.withinTol}/${s.geometry.matched}` : '-', 'style%': s.geometry ? s.geometry.styleEqualPct : '-' }));
  console.table(rows);
}
