// Builds the app's icon font: a small subset of Material Symbols Rounded, served from our own origin.
//
// Why: the full Google-hosted variable font is about 5.4 MB. Until it arrived every icon rendered as its raw name
// ("mail", "lock") and the page felt broken on any connection that was not fast. A subset with only the glyphs the code
// uses is a few dozen KB, loads from the same origin, and is preloaded in the document head.
//
// Usage:
//   node scripts/gen-icon-font.mjs           scan src/, download the subset, write public/fonts/
//   node scripts/gen-icon-font.mjs --check   scan src/ only; exit 1 if the committed subset misses an icon in use
//
// Run it (npm run icons) after adding any icon. `npm run icons:check` is the no-network guard.
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'public/fonts');
const fontFile = join(outDir, 'material-symbols-rounded.woff2');
const namesFile = join(outDir, 'material-symbols-rounded.names.json');
// Every glyph name the family has, saved at generation time so --check can tell icons from ordinary strings offline.
const validFile = join(root, 'scripts/lib/material-symbols-rounded-names.json');
const check = process.argv.includes('--check');

// Axes kept in the subset. FILL is the selected/unselected cue and opsz tunes stroke weight at 20-48px; weight and
// grade are fixed because the app never varies them.
const AXES = 'opsz,wght,FILL,GRAD@20..48,400,0..1,0';

// The two SVG path maps are data tables of kit glyph names, not font usage.
const SKIP_FILES = /m3-icon-paths(\.full)?\.js$/;
const EXTENSIONS = /\.(tsx?|jsx?|html)$/;

function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      if (entry === 'node_modules' || entry === '.next' || entry === '.next-dev') continue;
      yield* walk(path);
    } else if (EXTENSIONS.test(entry) && !SKIP_FILES.test(entry)) {
      yield path;
    }
  }
}

/** Every identifier-like string in the source, plus glyph names written as the text of a .material-symbols-* element. */
function candidates() {
  const found = new Set();
  const literal = /['"`]([a-z][a-z0-9_]{1,48})['"`]/g;
  const elementText = /material-symbols-(?:rounded|outlined)[^>]*>\s*([a-z][a-z0-9_]{1,48})\s*</g;
  for (const file of walk(join(root, 'src'))) {
    const text = readFileSync(file, 'utf8');
    for (const m of text.matchAll(literal)) found.add(m[1]);
    for (const m of text.matchAll(elementText)) found.add(m[1]);
  }
  return found;
}

async function validIconNames() {
  const res = await fetch('https://fonts.google.com/metadata/icons?key=material_symbols&incomplete=true');
  if (!res.ok) throw new Error(`icon metadata: HTTP ${res.status}`);
  const meta = JSON.parse((await res.text()).replace(/^\)\]\}'\s*/, ''));
  return new Set(
    meta.icons
      .filter((i) => !(i.unsupported_families ?? []).includes('Material Symbols Rounded'))
      .map((i) => i.name),
  );
}

const used = candidates();

if (check) {
  if (!existsSync(namesFile) || !existsSync(validFile)) {
    console.error('No icon subset yet. Run: npm run icons');
    process.exit(1);
  }
  const have = new Set(JSON.parse(readFileSync(namesFile, 'utf8')));
  const known = new Set(JSON.parse(readFileSync(validFile, 'utf8')));
  // A string only counts when it is a real glyph name; ordinary words ("preload", "primary") are ignored.
  const missing = [...used].filter((n) => known.has(n) && !have.has(n)).sort();
  if (missing.length) {
    console.error(`Icons in use but missing from the font subset: ${missing.join(', ')}
Run: npm run icons`);
    process.exit(1);
  }
  console.log(`icon subset up to date (${have.size} glyphs)`);
  process.exit(0);
}

const valid = await validIconNames();
const names = [...used].filter((n) => valid.has(n)).sort();
if (!names.length) throw new Error('no icon names found');

// The CSS API wants the list sorted alphabetically.
const cssUrl =
  `https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:${AXES}` + `&icon_names=${names.join(',')}&display=block`;
// A browser-like user agent makes Google answer with woff2.
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
const css = await (await fetch(cssUrl, { headers: { 'User-Agent': UA } })).text();
const fontUrl = css.match(/url\((https:\/\/fonts\.gstatic\.com[^)]+)\)/)?.[1];
if (!fontUrl) throw new Error(`Google Fonts did not return a font URL:\n${css.slice(0, 400)}`);

const font = Buffer.from(await (await fetch(fontUrl)).arrayBuffer());
mkdirSync(outDir, { recursive: true });
writeFileSync(fontFile, font);
writeFileSync(namesFile, JSON.stringify(names, null, 1) + '\n');
writeFileSync(validFile, JSON.stringify([...valid].sort()) + '\n');

console.log(`${names.length} glyphs -> ${relative(root, fontFile)} (${(font.length / 1024).toFixed(1)} KB, was 5,312 KB)`);
