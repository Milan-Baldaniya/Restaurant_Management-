// Proves every brand colour preset makes a readable theme.
//
//   node scripts/check-presets.mjs
//
// For each preset in src/design-system/theme/seed-presets.ts it builds the scheme with the project's own HCT generator
// (src/design-system/theme/hct.ts, the one the app themes with) and measures the WCAG contrast of the colour pairs that carry text,
// in light AND dark. Anything under 4.5:1 fails the run (exit code 1), so a preset that does not make a usable theme cannot ship.
// It also checks the list itself: the default is present and marked, names, ids and colours are unique, and there are at least 14 other
// choices. Run it after adding or changing a preset.
//
// The sources are TypeScript. Node 22.6 to 23.5 needs --experimental-strip-types for that; this script starts itself again with the flag
// when it was not given one, so the plain command above works.
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const isStripping = process.execArgv.some((a) => a.includes('strip-types')) || !!process.features.typescript;
if (!isStripping) {
  const run = spawnSync(process.execPath, ['--experimental-strip-types', '--no-warnings', fileURLToPath(import.meta.url)], { stdio: 'inherit' });
  process.exit(run.status ?? 1);
}

const root = new URL('../', import.meta.url);
const load = (path) => import(pathToFileURL(fileURLToPath(new URL(path, root))).href);
const { generateTheme } = await load('src/design-system/theme/hct.ts');
const { SEED_PRESETS, BRAND_SEED, MONOCHROME_SEED, isSeedHex } = await load('src/design-system/theme/seed-presets.ts');
const { contrastRatio } = await load('src/lib/contrast.ts');
const { Hct, argbFromHex } = await import('@material/material-color-utilities');

const AA_TEXT = 4.5;
const MIN_CHOICES = 14;
// The generator keeps only a seed's hue. A seed with almost no chroma (black, white, grey) has no hue to keep, and two seeds a few degrees
// apart make the same theme twice, so a preset needs some colour in it and a hue of its own.
const MIN_CHROMA = 24;
const MIN_HUE_GAP = 12;

// [text role, background role]: every pair here carries text or the colour a button is read by.
const PAIRS = [
  ['on-primary', 'primary'],
  ['on-primary-container', 'primary-container'],
  ['on-surface', 'surface'],
  ['on-surface-variant', 'surface'],
  ['on-secondary-container', 'secondary-container'],
  ['on-error', 'error'],
  ['primary', 'surface'],
];

const failures = [];
const fail = (message) => failures.push(message);

// ── The list itself ────────────────────────────────────────────────────────────────────────────────────────────────────
const unique = (key) => new Set(SEED_PRESETS.map((p) => p[key].toLowerCase())).size === SEED_PRESETS.length;
if (!SEED_PRESETS.some((p) => p.hex.toUpperCase() === BRAND_SEED.toUpperCase())) fail(`The default ${BRAND_SEED} is not in the list`);
for (const key of ['id', 'name', 'hex']) if (!unique(key)) fail(`Two presets share a ${key}`);
for (const p of SEED_PRESETS) if (!isSeedHex(p.hex)) fail(`${p.id}: "${p.hex}" is not a #RRGGBB colour`);
const others = SEED_PRESETS.filter((p) => p.hex.toUpperCase() !== BRAND_SEED.toUpperCase());
if (others.length < MIN_CHOICES) fail(`Only ${others.length} presets besides the default; at least ${MIN_CHOICES} are wanted`);

const seeds = SEED_PRESETS.filter((p) => isSeedHex(p.hex)).map((p) => ({ id: p.id, hct: Hct.fromInt(argbFromHex(p.hex)) }));
for (const { id, hct } of seeds) if (hct.chroma < MIN_CHROMA) fail(`${id}: too little colour (chroma ${hct.chroma.toFixed(0)}, needs ${MIN_CHROMA}); a near-grey seed makes an unbranded theme`);
for (let i = 0; i < seeds.length; i++) {
  for (let j = i + 1; j < seeds.length; j++) {
    // The brand preset is built with the "content" scheme (it keeps its own vivid orange as the primary container and tints the surfaces
    // cream), where every other preset is tonal-spot (hue only, muted), so it never looks like its hue neighbours Saffron and Cocoa.
    if (seeds[i].id === 'brand' || seeds[j].id === 'brand') continue;
    const gap = Math.abs(seeds[i].hct.hue - seeds[j].hct.hue);
    if (Math.min(gap, 360 - gap) < MIN_HUE_GAP) fail(`${seeds[i].id} and ${seeds[j].id} are ${Math.min(gap, 360 - gap).toFixed(0)} degrees apart in hue and would look the same`);
  }
}

// ── Contrast, per preset, in light and dark ────────────────────────────────────────────────────────────────────────────
const pad = (text, n) => String(text).padEnd(n);
console.log(`${pad('preset', 12)} ${pad('seed', 8)} ${pad('light min', 10)} ${pad('dark min', 10)} result`);

for (const preset of SEED_PRESETS) {
  if (!isSeedHex(preset.hex)) continue;
  const theme = generateTheme({ brandPrimaryHex: preset.hex });
  const worst = { light: Infinity, dark: Infinity };
  const problems = [];

  for (const mode of ['light', 'dark']) {
    for (const [text, ground] of PAIRS) {
      const fg = theme[mode].hex[text];
      const bg = theme[mode].hex[ground];
      if (!fg || !bg) {
        problems.push(`${mode} ${text}/${ground}: role missing from the scheme`);
        continue;
      }
      const ratio = contrastRatio(fg, bg);
      worst[mode] = Math.min(worst[mode], ratio);
      if (ratio < AA_TEXT) problems.push(`${mode} ${text} on ${ground}: ${ratio.toFixed(2)}:1 (${fg} on ${bg})`);
    }
  }

  const ok = problems.length === 0;
  const floor = (n) => `${(Math.floor(n * 10) / 10).toFixed(1)}:1`;
  console.log(`${pad(preset.id, 12)} ${pad(preset.hex, 8)} ${pad(floor(worst.light), 10)} ${pad(floor(worst.dark), 10)} ${ok ? 'pass' : 'FAIL'}`);
  for (const problem of problems) fail(`${preset.id}: ${problem}`);
}

// The black-and-white theme (a black seed) is not a preset, but it must read as well as any of them, in all four modes.
{
  const mono = generateTheme({ brandPrimaryHex: MONOCHROME_SEED });
  const worst = { light: Infinity, dark: Infinity };
  for (const mode of ['light', 'dark', 'lightHighContrast', 'darkHighContrast']) {
    for (const [text, ground] of PAIRS) {
      const ratio = contrastRatio(mono[mode].hex[text], mono[mode].hex[ground]);
      const key = mode.startsWith('light') ? 'light' : 'dark';
      worst[key] = Math.min(worst[key], ratio);
      if (ratio < AA_TEXT) fail('mono: ' + mode + ' ' + text + ' on ' + ground + ': ' + ratio.toFixed(2) + ':1');
    }
  }
  const floor = (n) => (Math.floor(n * 10) / 10).toFixed(1) + ':1';
  console.log(pad('mono', 12) + ' ' + pad(MONOCHROME_SEED, 8) + ' ' + pad(floor(worst.light), 10) + ' ' + pad(floor(worst.dark), 10) + ' ' + (failures.some((f) => f.startsWith('mono')) ? 'FAIL' : 'pass'));
}

console.log('');
if (failures.length) {
  console.error(`${failures.length} problem${failures.length === 1 ? '' : 's'}:`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`All ${SEED_PRESETS.length} presets pass AA (${AA_TEXT}:1) on ${PAIRS.length} colour pairs in light and dark.`);
