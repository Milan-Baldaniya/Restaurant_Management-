// Per-card table for a card comparison.
//   node scripts/fidelity/summarize-cards.cjs <report-vs-baseline-A.json> [<report-vs-baseline-B.json>]
// A = the source as-is, B = the source with the host's web fonts added (font-availability parity). Shows diff % per card
// (pixels differing > 16/255), the share of landmark boxes within 2 px, and a PASS/DIFF verdict at the 0.5 % bar.
const fs = require('fs');
const load = (f) => Object.fromEntries(JSON.parse(fs.readFileSync(f, 'utf8')).filter((s) => !String(s.status).startsWith('MISSING')).map((s) => [s.shot.split('\\').join('/').replace(/^cards\//, '').replace(/\.png$/, ''), s]));
const A = load(process.argv[2]);
const B = process.argv[3] ? load(process.argv[3]) : null;
const ids = Object.keys(A).sort();
const rows = ids.map((id) => {
  const a = A[id], b = B && B[id];
  const geo = (x) => (x && x.geometry ? `${x.geometry.withinTol}/${x.geometry.matched}` : '-');
  return { card: id.split('__').join('/'), 'A diff%': a.badPct, ...(b ? { 'B diff%': b.badPct, 'B boxes': geo(b) } : { boxes: geo(a) }), verdict: (b || a).status };
});
console.table(rows);
const passA = ids.filter((i) => A[i].status === 'PASS').length;
console.log(`cards measured: ${ids.length} | A (source as-is) pass: ${passA}/${ids.length}` + (B ? ` | B (font-matched) pass: ${ids.filter((i) => B[i] && B[i].status === 'PASS').length}/${ids.length}` : ''));
