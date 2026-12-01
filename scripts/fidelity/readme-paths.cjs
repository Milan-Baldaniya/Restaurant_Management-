// Every path-like inline-code span in the readme: does it resolve under the source root? (The readme contains no
// links or images, so inline code is the only place a relative path appears.)
const fs = require('fs');
const path = require('path');
const ROOT = (process.env.DS_SOURCE || 'D:/dev/design system/Enterprise M3 Design System');
const md = fs.readFileSync(path.join(ROOT, 'readme.md'), 'utf8');
const spans = [...md.matchAll(/`([^`\n]+)`/g)].map((m) => m[1].trim());
const looksLikePath = (s) => /^[\w.@~-][\w.@~/\\* {},<>|-]*$/.test(s) && (s.includes('/') || /\.(md|jsx?|tsx?|json|css|html|png|svg|mjs)$/.test(s)) && !/^https?:/.test(s);
const cands = [...new Set(spans.filter(looksLikePath))];
const exists = (p) => {
  const clean = p.replace(/^\.\//, '').replace(/\/$/, '');
  if (fs.existsSync(path.join(ROOT, clean))) return 'resolves';
  if (clean.includes('*') || clean.includes('{') || clean.includes('<')) return 'pattern (not a literal path)';
  // bare file name mentioned in prose: look for it anywhere in the tree (bounded search)
  return 'UNRESOLVED';
};
const rows = cands.map((c) => ({ path: c, status: exists(c) }));
const tally = {}; rows.forEach((r) => { tally[r.status] = (tally[r.status] || 0) + 1; });
console.log('inline-code spans:', spans.length, '| path-like:', cands.length);
console.table(tally);
console.log('UNRESOLVED:'); rows.filter((r) => r.status === 'UNRESOLVED').forEach((r) => console.log('  ' + r.path));
fs.writeFileSync(path.join(require('./lib.cjs').SP, 'readme-paths.json'), JSON.stringify(rows, null, 1));
