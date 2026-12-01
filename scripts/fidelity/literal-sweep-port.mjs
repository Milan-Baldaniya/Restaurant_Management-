// Runs the SOURCE's own literal-sweep classifier (library/tools/literal-sweep.mjs) over the ported files.
//
// One file is allowed to hold hex values, and is reported separately rather than hidden: the Ent layer's scheme table.
// The source has exactly the same arrangement ("mui/mui-m3-theme.js ... the only browser file where a hex value appears"),
// and the port keeps it to one file so the rest of the Ent layer reads tokens only.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
const SRC = (process.env.DS_SOURCE || 'D:/dev/design system/Enterprise M3 Design System') + '/library/tools/literal-sweep.mjs';
const { classify } = await import(pathToFileURL(SRC).href);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const dirs = [
  'src/design-system/ui_kits', 'src/design-system/templates', 'src/design-system/docs', 'src/design-system/ent',
  'src/design-system/cards', 'src/app/design-system',
];
const ALLOWED = new Set(['src/design-system/ent/ent-palette.ts']);
const files = [];
const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(tsx?|jsx?|css)$/.test(e.name)) files.push(p); } };
dirs.forEach((d) => { if (fs.existsSync(path.join(root, d))) walk(path.join(root, d)); });
let scanned = 0, refs = 0, allowedCount = 0; const hits = [];
for (const f of files) {
  const rel = path.relative(root, f).split(path.sep).join('/');
  scanned++;
  fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
    const { colours, references } = classify(line);
    refs += references.length;
    if (!colours.length) return;
    if (ALLOWED.has(rel)) { allowedCount += colours.length; return; }
    hits.push(rel + ':' + (i + 1) + ' — ' + colours.join(' ') + ' — ' + line.trim().slice(0, 90));
  });
}
console.log(`files scanned: ${scanned}; discrepancy-style references ignored: ${refs}; COLOUR LITERALS: ${hits.length}`);
console.log(`allowed exception (single source of the Ent scheme hex): ${[...ALLOWED].join(', ')} — ${allowedCount} value(s)`);
hits.slice(0, 40).forEach((h) => console.log('  ' + h));
