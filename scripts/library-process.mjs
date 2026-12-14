// The food image library pipeline: checks the pictures in library-source/ and turns the good ones into the small WebP files the app serves.
//   node scripts/library-process.mjs [--source library-source] [--only key1,key2] [--out public/food-library]
// For every <key>.png (or .jpg, .webp) in the source folder whose key is in the catalogue (src/lib/food-library/catalog.ts): the QA measures it (the Python helper
// scripts/lib/plate_qa.py, opencv), and a picture that passes is written as a 512 x 512 WebP (quality 80, stepped down if it is over 36 KB) to <out>/<key>.webp, ROUND: everything outside the vessel is transparent, so the
// picture lays on any colour (the guest menu's deep tile) with no ring of the shooting background around the plate.
// Next to each one: <out>/<key>.w480.webp, the same picture 480 px wide (speed program G3: the small file the guest menu and the dish editor use).
// Also written: <out>/manifest.json (every picture in <out>, sorted by key) and <source>/contact-sheet.png (every picture of this run in one image, for the owner to
// approve). The report says how many passed, failed and are missing, and why each failure failed. Exit code 0 when nothing failed (a missing picture is reported
// but is not a failure), 1 when a picture failed, 2 when the script could not run (no Python or opencv, a bad option, no source folder).
// How it fits together, the numbers, and how to add a dish: docs/12-food-image-library.md. The picture rules: docs/menu/image-prompt-pack.md.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const sharp = createRequire(import.meta.url)('sharp');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CATALOG_FILE = path.join(ROOT, 'src/lib/food-library/catalog.ts');
const QA_HELPER = path.join(ROOT, 'scripts/lib/plate_qa.py');
const SHEET_NAME = 'contact-sheet.png';
const PICTURE = /\.(png|jpe?g|webp)$/i;
const PREFERRED = ['.png', '.jpg', '.jpeg', '.webp']; // when one key has two files

/** The pass rules. Fractions are of the picture's width. The helper only measures; every number that decides lives here. */
export const QA = {
  minSide: 1024, // pixels, width and height
  squareTolerance: 0.03, // the long side may be at most this much longer than the short side; the picture is then cropped to a centred square
  coverageMin: 0.90, // the vessel's diameter / the width (the pack asks for 94 to 96 percent)
  coverageMax: 1.005, // 100 percent, plus half a percent for the measuring (the outline is found about 0.3 percent wide)
  maxOffset: 0.02, // the vessel's centre from the picture's centre
  maxCornerSpread: 12, // brightest corner minus darkest, on a 0 to 255 scale: the background is flat
  maxBackgroundDrift: 12, // a picture's corner brightness from the median of the run
  minPicturesForMedian: 3, // below this the run has no median to compare with
  minRoundness: 0.93, // below this the shape is not a clean disc: a warning only (the coverage rule already catches what sticks out too far)
};
/**
 * What is written: 512 px, quality 80, stepped down by 5 (not below 60) while a file is over 36 KB; the alpha is kept at 90. Outside the vessel's circle the picture is
 * transparent; `edge` (a fraction of the width, 0.5 px) is how far the circle is grown past the measured rim so the plate's own outline is not bitten. The measured circle
 * is the hull of the vessel and can be a little bigger (and off to one side) of the plate itself, which would leave a thin ring of the shooting background: in the
 * outer `band` of the circle (from `band` times its radius outwards) a pixel that is the background's colour is made transparent too, softly between `from` and `to`
 * grey levels of difference from the background (the pictures have a flat dark background; the QA enforces it).
 */
export const OUTPUT = { size: 512, quality: 80, alphaQuality: 90, minQuality: 60, maxBytes: 36 * 1024, edge: 0.001, band: 0.96, from: 10, to: 34, thumbWidth: 480, thumbQuality: 80 };
// Speed program, G3: next to every <key>.webp the run also writes <key>.w480.webp, the same picture scaled to `thumbWidth` px (proportional, so 400 x 400; WebP, alpha kept).
// The guest menu draws a plate about 150 px wide, and the dish editor uploads this file beside the restaurant's copy of the picture (src/lib/food-library/host-picture.ts).
// `thumbWidth` must equal DISH_THUMB_WIDTH of src/lib/media/thumb.ts (tests/unit/thumb.test.mjs checks that). It is made from the pixels before they are encoded, not from the
// master WebP, so the small file is not a copy of a copy.
const SHEET = { tile: 200, label: 28, gap: 8, columns: 8 };
const MISSING_SHOWN = 40; // a long list of missing keys is cut in the report

const percent = (fraction) => `${(fraction * 100).toFixed(1)} percent`;
const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;
const shown = (file) => path.relative(process.cwd(), file) || '.';

// ── The catalogue ───────────────────────────────────────────────────────────────────────────────────────────────────────────
/** The keys of src/lib/food-library/catalog.ts, read as text: this script runs with plain node, which cannot import a .ts file without a flag. */
export function readCatalogKeys(file = CATALOG_FILE) {
  const keys = [...fs.readFileSync(file, 'utf8').matchAll(/^\s*\{ key: '([a-z0-9_]+)'/gm)].map((m) => m[1]);
  if (keys.length === 0) throw new Error(`no dishes found in ${file}`);
  return keys;
}

/** The pictures in a folder: { pictures: Map key -> file, unknown: [file names], duplicates: [key] }. Only keys of the catalogue count. */
export function listPictures(source, catalogKeys) {
  const known = new Set(catalogKeys);
  const found = new Map();
  const unknown = [];
  const duplicates = [];
  for (const name of fs.readdirSync(source).sort()) {
    if (!PICTURE.test(name) || name === SHEET_NAME) continue;
    const key = name.slice(0, name.lastIndexOf('.'));
    if (!known.has(key)) { unknown.push(name); continue; }
    const previous = found.get(key);
    if (!previous) { found.set(key, name); continue; }
    duplicates.push(key);
    if (PREFERRED.indexOf(path.extname(name).toLowerCase()) < PREFERRED.indexOf(path.extname(previous).toLowerCase())) found.set(key, name);
  }
  return { pictures: new Map([...found].map(([key, name]) => [key, path.join(source, name)])), unknown, duplicates };
}

// ── The QA ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
function findPython() {
  for (const candidate of [process.env.PYTHON, 'python', 'python3'].filter(Boolean)) {
    const probe = spawnSync(candidate, ['-c', 'import cv2, numpy'], { encoding: 'utf8' });
    if (!probe.error && probe.status === 0) return candidate;
  }
  throw new Error('Python with opencv-python and numpy is needed for the picture QA: pip install opencv-python numpy (set PYTHON to use another interpreter).');
}

/** Measures every picture with the helper, in one Python process. Returns Map file -> measurements. */
export function measurePictures(files) {
  if (files.length === 0) return new Map();
  const run = spawnSync(findPython(), [QA_HELPER, '--stdin'], {
    input: files.join('\n'), encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
  });
  if (run.error || run.status !== 0) throw new Error(`the QA helper failed: ${run.error?.message ?? run.stderr.trim()}`);
  const measured = new Map();
  for (const line of run.stdout.split(/\r?\n/).filter(Boolean)) {
    const m = JSON.parse(line);
    measured.set(m.path, m);
  }
  return measured;
}

const median = (numbers) => {
  const sorted = [...numbers].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

/** The pass rules applied to one picture's measurements: { failures: [{code, message}], warnings: [string] }. `typical` is the run's median corner brightness or null. */
export function judge(m, typical = null) {
  if (m.error) return { failures: [{ code: 'unreadable', message: `the picture could not be read (${m.error})` }], warnings: [] };
  const failures = [];
  const warnings = [];
  const fail = (code, message) => failures.push({ code, message });
  const { width, height } = m;
  if (Math.min(width, height) < QA.minSide) fail('too-small', `${width} x ${height} px; it must be at least ${QA.minSide} x ${QA.minSide}`);
  const gap = (Math.max(width, height) - Math.min(width, height)) / Math.max(width, height);
  if (gap > QA.squareTolerance) fail('not-square', `${width} x ${height} px, ${percent(gap)} off square (at most ${percent(QA.squareTolerance)})`);
  if (!m.circle) fail('no-vessel', 'no round vessel was found against the flat background');
  else {
    if (m.coverage < QA.coverageMin) fail('coverage-low', `the vessel is ${percent(m.coverage)} of the width; it must be ${percent(QA.coverageMin)} to 100 percent`);
    if (m.coverage > QA.coverageMax) fail('coverage-high', `the vessel is ${percent(m.coverage)} of the width, so its rim is cut off; it must be ${percent(QA.coverageMin)} to 100 percent`);
    if (m.centerOffset > QA.maxOffset) fail('off-centre', `the vessel's centre is ${percent(m.centerOffset)} of the width from the picture's centre (at most ${percent(QA.maxOffset)})`);
    if (m.roundness < QA.minRoundness) warnings.push(`not a clean disc (roundness ${m.roundness}): something may stick out of the rim, or the vessel is oval; look at it on the contact sheet`);
  }
  if (m.cornerSpread > QA.maxCornerSpread) fail('corners-not-flat', `the four corners differ by ${m.cornerSpread} grey levels (at most ${QA.maxCornerSpread}); the background must be flat`);
  if (typical !== null && Math.abs(m.cornerMean - typical) > QA.maxBackgroundDrift) {
    fail('outlier-background', `the background is ${m.cornerMean} grey levels where the median of this run is ${typical} (at most ${QA.maxBackgroundDrift} apart)`);
  }
  return { failures, warnings };
}

// ── The picture ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
/**
 * RGB pixels (n x n, 3 channels) in, RGBA out: opaque inside the vessel's circle (centre `c`, radius `r`, in pixels), transparent outside it, and in the outer band
 * of the circle transparent where the pixel is the background `bg` (see OUTPUT). Pure, so the unit tests run it on small synthetic pictures.
 */
export function roundAlpha(rgb, n, c, r, bg, { edge = OUTPUT.edge, band = OUTPUT.band, from = OUTPUT.from, to = OUTPUT.to } = {}) {
  const out = Buffer.alloc(n * n * 4);
  const outer = r + edge * n;
  const inner = band * r;
  for (let y = 0; y < n; y += 1) {
    for (let x = 0; x < n; x += 1) {
      const i = (y * n + x) * 4;
      const j = (y * n + x) * 3;
      const rho = Math.hypot(x + 0.5 - c.x, y + 0.5 - c.y);
      let alpha = Math.min(1, Math.max(0, outer - rho + 0.5)); // a one pixel soft edge on the circle
      if (alpha > 0 && rho >= inner) {
        const d = Math.max(Math.abs(rgb[j] - bg[0]), Math.abs(rgb[j + 1] - bg[1]), Math.abs(rgb[j + 2] - bg[2]));
        alpha *= Math.min(1, Math.max(0, (d - from) / (to - from)));
      }
      out[i] = rgb[j];
      out[i + 1] = rgb[j + 1];
      out[i + 2] = rgb[j + 2];
      out[i + 3] = Math.round(alpha * 255);
    }
  }
  return out;
}

/** The WebP for a picture that passed: crop to a centred square, 512 x 512, transparent outside the vessel (anti-aliased edge), smallest quality that fits. */
export async function encode(file, m) {
  const meta = await sharp(file, { failOn: 'none' }).metadata();
  let base = sharp(file, { failOn: 'none' });
  if ((meta.orientation ?? 1) > 1) base = sharp(await base.rotate().png({ compressionLevel: 1 }).toBuffer()); // bake an EXIF turn in so the crop below is on what was measured
  const side = Math.min(m.width, m.height);
  const left = Math.floor((m.width - side) / 2);
  const top = Math.floor((m.height - side) / 2);
  const n = OUTPUT.size;
  // Everything outside the vessel is made transparent (the shooting background, a corner watermark such as the sparkle some tools stamp there, the shadow of the
  // vessel): see `roundAlpha`. The circle is the measured one (QA: centre and radius of the vessel's hull).
  const centre = { x: ((m.circle.cx * m.width - left) / side) * n, y: ((m.circle.cy * m.height - top) / side) * n };
  const rgb = await base.extract({ left, top, width: side, height: side }).resize(n, n, { fit: 'cover' }).toColourspace('srgb').removeAlpha().raw().toBuffer();
  const square = sharp(roundAlpha(rgb, n, centre, m.circle.r * n, m.background), { raw: { width: n, height: n, channels: 4 } });
  let quality = OUTPUT.quality;
  for (;;) {
    const buffer = await square.clone().webp({ quality, alphaQuality: OUTPUT.alphaQuality, effort: 5, smartSubsample: true }).toBuffer();
    if (buffer.length <= OUTPUT.maxBytes || quality <= OUTPUT.minQuality) {
      const thumb = await encodeThumb(square);
      return { buffer, quality, thumb };
    }
    quality -= 5;
  }
}

/** The small file of a picture: `source` is a sharp pipeline (or a WebP buffer); scaled to OUTPUT.thumbWidth px wide, never enlarged, proportional (no crop), WebP with its alpha. */
export async function encodeThumb(source) {
  const input = Buffer.isBuffer(source) ? sharp(source) : source.clone();
  return input.resize({ width: OUTPUT.thumbWidth, withoutEnlargement: true }).webp({ quality: OUTPUT.thumbQuality, alphaQuality: OUTPUT.alphaQuality, effort: 5, smartSubsample: true }).toBuffer();
}

/** The file name of a picture's small file: <key>.w480.webp. */
export const thumbFileName = (key) => `${key}.w${OUTPUT.thumbWidth}.webp`;

/** Every picture of the run in one grid, the key under each; a failed one has a red frame and its label says so. Items are in catalogue order. */
export async function writeContactSheet(items, file) {
  const { tile, label, gap, columns } = SHEET;
  const cols = Math.min(columns, Math.max(1, items.length));
  const rows = Math.ceil(items.length / cols);
  const cell = { w: tile + gap, h: tile + label + gap };
  const width = cols * cell.w + gap;
  const height = Math.max(1, rows) * cell.h + gap;
  const thumbs = await Promise.all(
    items.map(async (item, i) => ({
      input: await sharp(item.thumbnail, { failOn: 'none' }).rotate().resize(tile, tile, { fit: 'cover' }).png().toBuffer(),
      left: gap + (i % cols) * cell.w,
      top: gap + Math.floor(i / cols) * cell.h,
    })),
  );
  const text = items
    .map((item, i) => {
      const x = gap + (i % cols) * cell.w;
      const y = gap + Math.floor(i / cols) * cell.h;
      const failed = item.status === 'failed';
      return `${failed ? `<rect x="${x + 1.5}" y="${y + 1.5}" width="${tile - 3}" height="${tile - 3}" fill="none" stroke="#ff5449" stroke-width="3"/>` : ''}` +
        `<text x="${x + 2}" y="${y + tile + 19}" font-family="Arial, Helvetica, sans-serif" font-size="14" fill="${failed ? '#ff8a80' : '#e6e1de'}">${item.key}${failed ? ' (failed)' : ''}</text>`;
    })
    .join('');
  const labels = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${text}</svg>`);
  await sharp({ create: { width, height, channels: 3, background: '#141110' } })
    .composite([...thumbs, { input: labels, left: 0, top: 0 }])
    .png({ compressionLevel: 6 })
    .toFile(file);
}

// ── The run ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
/**
 * Runs the whole pipeline. Returns { passed: [{key, bytes, quality}], failed: [{key, failures}], missing: [key], unknown: [file], duplicates: [key], warnings: [{key, text}],
 * manifest, sheet }. Throws when it cannot run (no source folder, no Python); never calls process.exit.
 */
export async function runPipeline({ source, out, only = null, log = () => {} }) {
  if (!fs.existsSync(source) || !fs.statSync(source).isDirectory()) throw new Error(`source folder not found: ${source} (the pictures go there as <key>.png, see docs/menu/image-prompt-pack.md)`);
  const catalogKeys = readCatalogKeys();
  if (only) {
    const bad = only.filter((key) => !catalogKeys.includes(key));
    if (bad.length) throw new Error(`not in the catalogue: ${bad.join(', ')}`);
  }
  const wanted = only ?? catalogKeys;
  const { pictures, unknown, duplicates } = listPictures(source, catalogKeys);
  const chosen = wanted.filter((key) => pictures.has(key));
  const missing = wanted.filter((key) => !pictures.has(key));

  log(`Measuring ${chosen.length} pictures ...`);
  const measured = measurePictures(chosen.map((key) => pictures.get(key)));
  const readable = chosen.map((key) => measured.get(pictures.get(key))).filter((m) => m && !m.error);
  const typical = readable.length >= QA.minPicturesForMedian ? median(readable.map((m) => m.cornerMean)) : null;

  fs.mkdirSync(out, { recursive: true });
  const passed = [];
  const failed = [];
  const warnings = [];
  const sheetItems = [];
  for (const key of chosen) {
    const file = pictures.get(key);
    const m = measured.get(file) ?? { error: 'the helper gave no answer for this picture' };
    const verdict = judge(m, typical);
    for (const text of verdict.warnings) warnings.push({ key, text });
    if (verdict.failures.length) {
      failed.push({ key, failures: verdict.failures });
      sheetItems.push({ key, status: 'failed', thumbnail: file });
      continue;
    }
    const { buffer, quality, thumb } = await encode(file, m);
    fs.writeFileSync(path.join(out, `${key}.webp`), buffer);
    fs.writeFileSync(path.join(out, thumbFileName(key)), thumb);
    passed.push({ key, bytes: buffer.length, quality, thumbBytes: thumb.length });
    sheetItems.push({ key, status: 'passed', thumbnail: buffer });
  }

  // The manifest lists every picture in the out folder, so a run with --only does not forget the pictures of earlier runs.
  const entries = catalogKeys
    .filter((key) => fs.existsSync(path.join(out, `${key}.webp`)))
    .sort()
    .map((key) => ({ key, bytes: fs.statSync(path.join(out, `${key}.webp`)).size }));
  const manifest = path.join(out, 'manifest.json');
  fs.writeFileSync(manifest, `${JSON.stringify({ version: 1, generatedAt: new Date().toISOString(), entries }, null, 2)}\n`);

  const order = new Map(catalogKeys.map((key, i) => [key, i]));
  const sheet = path.join(source, SHEET_NAME);
  if (sheetItems.length) await writeContactSheet(sheetItems.sort((a, b) => order.get(a.key) - order.get(b.key)), sheet);
  return { passed, failed, missing, unknown, duplicates, warnings, manifest, manifestCount: entries.length, sheet: sheetItems.length ? sheet : null, typical };
}

export function formatReport(result, { out }) {
  const lines = [];
  const { passed, failed, missing, unknown, duplicates, warnings } = result;
  lines.push(`passed  ${passed.length}`, `failed  ${failed.length}`, `missing ${missing.length} (in the catalogue, no picture yet)`);
  if (unknown.length) lines.push(`unknown ${unknown.length} file(s) not in the catalogue, skipped: ${unknown.join(', ')}`);
  if (duplicates.length) lines.push(`note    two files for the same dish, the PNG was preferred: ${duplicates.join(', ')}`);
  if (failed.length) {
    lines.push('', 'Failed:');
    for (const f of failed) for (const [i, why] of f.failures.entries()) lines.push(`  ${(i === 0 ? f.key : '').padEnd(24)}${why.code}: ${why.message}`);
  }
  if (warnings.length) {
    lines.push('', 'Look at these on the contact sheet:');
    for (const w of warnings) lines.push(`  ${w.key.padEnd(24)}${w.text}`);
  }
  if (missing.length) lines.push('', `Missing: ${missing.slice(0, MISSING_SHOWN).join(', ')}${missing.length > MISSING_SHOWN ? `, and ${missing.length - MISSING_SHOWN} more` : ''}`);
  if (passed.length) {
    const total = passed.reduce((sum, p) => sum + p.bytes, 0);
    lines.push('', `Wrote ${passed.length} picture(s) to ${shown(out)}, ${kb(total / passed.length)} each on average.`);
    const thumbs = passed.filter((p) => p.thumbBytes);
    if (thumbs.length) lines.push(`Wrote ${thumbs.length} small file(s) (${OUTPUT.thumbWidth} px wide, <key>.w${OUTPUT.thumbWidth}.webp), ${kb(thumbs.reduce((sum, p) => sum + p.thumbBytes, 0) / thumbs.length)} each on average.`);
  }
  lines.push(`Manifest: ${shown(result.manifest)} (${result.manifestCount} pictures)`);
  if (result.sheet) lines.push(`Contact sheet: ${shown(result.sheet)}`);
  if (result.typical !== null) lines.push(`Background brightness (median of the run): ${result.typical}`);
  return lines.join('\n');
}

// ── Command line ────────────────────────────────────────────────────────────────────────────────────────────────────────────
export function parseArgs(argv) {
  const options = { source: path.join(ROOT, 'library-source'), out: path.join(ROOT, 'public/food-library'), only: null };
  for (let i = 0; i < argv.length; i += 1) {
    const [flag, inline] = argv[i].split(/=(.*)/s);
    const value = () => {
      const given = inline ?? argv[++i];
      if (!given) throw new Error(`${flag} needs a value`);
      return given;
    };
    if (flag === '--source') options.source = path.resolve(process.cwd(), value());
    else if (flag === '--out') options.out = path.resolve(process.cwd(), value());
    else if (flag === '--only') options.only = value().split(',').map((key) => key.trim()).filter(Boolean);
    else throw new Error(`unknown option ${argv[i]} (usage: node scripts/library-process.mjs [--source folder] [--only key1,key2] [--out folder])`);
  }
  if (options.only && options.only.length === 0) throw new Error('--only needs at least one key');
  return options;
}

async function main() {
  // process.exitCode, not process.exit(): the report must be flushed to a pipe before the process ends.
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
    return;
  }
  try {
    const result = await runPipeline({ ...options, log: (line) => console.log(line) });
    console.log(`\n${formatReport(result, options)}`);
    process.exitCode = result.failed.length ? 1 : 0;
  } catch (error) {
    console.error(`Could not run: ${error.message}`);
    process.exitCode = 2;
  }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) await main();
