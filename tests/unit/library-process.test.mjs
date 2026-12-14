// scripts/library-process.mjs and scripts/lib/plate_qa.py: the food image pipeline. The pass rules are tested on made-up measurements; the Python QA and the whole
// script on synthetic pictures made with sharp in a temp folder OUTSIDE the repo (the script's --out keeps public/food-library untouched). The tests that need Python
// with opencv-python are skipped, with a message, where it is not installed.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { FOOD_LIBRARY } from '../../src/lib/food-library/catalog.ts';
import { QA, OUTPUT, judge, listPictures, parseArgs, readCatalogKeys, formatReport, roundAlpha } from '../../scripts/library-process.mjs';

const sharp = createRequire(import.meta.url)('sharp');
sharp.cache(false); // on Windows sharp otherwise keeps a picture file locked, and the next run of the script could not overwrite it
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SCRIPT = path.join(ROOT, 'scripts/library-process.mjs');
const HELPER = path.join(ROOT, 'scripts/lib/plate_qa.py');
const PUBLIC_FOLDER = path.join(ROOT, 'public/food-library');

const python = ['python', 'python3'].find((candidate) => spawnSync(candidate, ['-c', 'import cv2, numpy'], { encoding: 'utf8' }).status === 0);
const skip = python ? false : 'Python with opencv-python and numpy is not available here: the picture QA tests are skipped';

const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'food-library-test-'));
after(() => fs.rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }));
assert.ok(!temp.startsWith(ROOT), 'the test pictures live outside the repository');
const folder = (name) => {
  const dir = path.join(temp, name);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
};

// ── Synthetic pictures ──────────────────────────────────────────────────────────────────────────────────────────────────────
const DARK = '#1C1714';
/** A dark flat square with a steel-looking disc. cover: the disc's diameter / the width; dx, dy: its shift as a fraction of the width. */
async function picture(file, { width = 1536, height = width, cover = 0.95, dx = 0, dy = 0, background = DARK, gradient = false, sparkle = false } = {}) {
  const side = Math.min(width, height);
  const cx = width / 2 + dx * side;
  const cy = height / 2 + dy * side;
  const r = (cover * side) / 2;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${DARK}"/><stop offset="1" stop-color="#6a5a50"/></linearGradient>
    <radialGradient id="steel" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#e8eaee"/><stop offset="0.6" stop-color="#c9ccd0"/><stop offset="1" stop-color="#8d9298"/></radialGradient></defs>
    <rect width="${width}" height="${height}" fill="${gradient ? 'url(#g)' : background}"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#steel)"/>
    <circle cx="${cx}" cy="${cy}" r="${r * 0.82}" fill="#d9dce0"/>
    <ellipse cx="${cx - r * 0.1}" cy="${cy + r * 0.05}" rx="${r * 0.55}" ry="${r * 0.42}" fill="#8a4a18"/>
    <circle cx="${cx + r * 0.3}" cy="${cy - r * 0.35}" r="${r * 0.14}" fill="#f4f1e8"/>
    ${sparkle ? `<path d="M${width * 0.955} ${height * 0.925} l${width * 0.006} ${height * 0.02} l${width * 0.02} ${height * 0.006} l${-width * 0.02} ${height * 0.006} l${-width * 0.006} ${height * 0.02} l${-width * 0.006} ${-height * 0.02} l${-width * 0.02} ${-height * 0.006} l${width * 0.02} ${-height * 0.006}z" fill="#fff"/>` : ''}
  </svg>`;
  const image = sharp(Buffer.from(svg)).removeAlpha();
  await (file.endsWith('.jpg') ? image.jpeg({ quality: 90 }) : image.png()).toFile(file);
  return file;
}

function measure(files) {
  const run = spawnSync(python, [HELPER, ...files], { encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
  assert.equal(run.status, 0, run.stderr);
  return run.stdout.split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line));
}

function cli(args) {
  const run = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });
  return { status: run.status, out: run.stdout, err: run.stderr };
}

// ── The catalogue as the script reads it ────────────────────────────────────────────────────────────────────────────────────
test('the script reads the same 120 keys as the catalogue', () => {
  assert.deepEqual(readCatalogKeys(), FOOD_LIBRARY.map((entry) => entry.key));
});

test('listPictures: known keys in any of the three formats, unknown names listed, the contact sheet and other files ignored', () => {
  const dir = folder('list');
  for (const name of ['masala_dosa.png', 'plain_dosa.jpg', 'rava_dosa.webp', 'rava_dosa.png', 'mystery_dish.png', 'Paneer_Tikka.PNG', 'notes.txt', 'contact-sheet.png']) fs.writeFileSync(path.join(dir, name), 'x');
  const { pictures, unknown, duplicates } = listPictures(dir, readCatalogKeys());
  assert.deepEqual([...pictures.keys()].sort(), ['masala_dosa', 'plain_dosa', 'rava_dosa']);
  assert.equal(path.basename(pictures.get('rava_dosa')), 'rava_dosa.png', 'a PNG is preferred to a WebP');
  assert.deepEqual(duplicates, ['rava_dosa']);
  assert.deepEqual(unknown.sort(), ['Paneer_Tikka.PNG', 'mystery_dish.png'], 'a key is exact: capitals are a different (unknown) name');
});

test('parseArgs: defaults, both spellings of an option, and bad input', () => {
  const defaults = parseArgs([]);
  assert.equal(defaults.source, path.join(ROOT, 'library-source'));
  assert.equal(defaults.out, PUBLIC_FOLDER);
  assert.equal(defaults.only, null);
  const given = parseArgs(['--source', 'a', '--only=masala_dosa, plain_dosa', '--out=b']);
  assert.equal(given.source, path.resolve('a'));
  assert.equal(given.out, path.resolve('b'));
  assert.deepEqual(given.only, ['masala_dosa', 'plain_dosa']);
  assert.throws(() => parseArgs(['--nope']), /unknown option/);
  assert.throws(() => parseArgs(['--source']), /needs a value/);
  assert.throws(() => parseArgs(['--only=,']), /at least one key/);
});

// ── The pass rules, on made-up measurements ─────────────────────────────────────────────────────────────────────────────────
const good = { path: 'x', width: 1536, height: 1536, coverage: 0.95, centerOffset: 0.003, roundness: 0.998, cornerMean: 24, cornerSpread: 1, circle: { cx: 0.5, cy: 0.5, r: 0.475 } };
const codes = (m, typical = null) => judge(m, typical).failures.map((f) => f.code);

test('the rules in numbers', () => {
  assert.deepEqual(QA, {
    minSide: 1024, squareTolerance: 0.03, coverageMin: 0.9, coverageMax: 1.005, maxOffset: 0.02, maxCornerSpread: 12, maxBackgroundDrift: 12, minPicturesForMedian: 3, minRoundness: 0.93,
  });
  assert.deepEqual([OUTPUT.size, OUTPUT.quality], [512, 80]);
});

test('roundAlpha: transparent outside the vessel, and the ring of background between a too-big circle and the plate is transparent too', () => {
  const n = 128;
  const bg = [24, 24, 24];
  const plate = { x: 66, y: 62, r: 54 }; // the real plate: a little off the measured circle (centre 64, 64; radius 60), which also takes in a margin of background
  const rgb = Buffer.alloc(n * n * 3);
  for (let y = 0; y < n; y += 1) {
    for (let x = 0; x < n; x += 1) {
      const inside = Math.hypot(x + 0.5 - plate.x, y + 0.5 - plate.y) <= plate.r;
      const colour = !inside ? bg : Math.hypot(x + 0.5 - plate.x, y + 0.5 - plate.y) < 10 ? [30, 28, 26] : [214, 204, 186]; // a dark spot in the middle of the plate (a dark curry)
      rgb.set(colour, (y * n + x) * 3);
    }
  }
  const out = roundAlpha(rgb, n, { x: 64, y: 64 }, 60, bg);
  const alphaAt = (x, y) => out[(y * n + x) * 4 + 3];
  assert.equal(out.length, n * n * 4);
  assert.equal(alphaAt(2, 2), 0, 'the corner');
  assert.equal(alphaAt(126, 64), 0, 'outside the circle');
  assert.equal(alphaAt(66, 62), 255, 'the dark spot in the middle of the plate stays opaque: only the outer band looks at the colour');
  assert.equal(alphaAt(66, 20), 255, 'the plate');
  assert.equal(alphaAt(66, 104), 255, 'the plate, near its lower rim');
  // Left of the plate (its rim is at x = 12, the circle reaches x = 4, its outer band starts at 96 percent of the radius, x = 6.4): the background in the band is
  // transparent, the plate is opaque.
  assert.equal(alphaAt(5, 62), 0, 'the ring of background in the circle, in the band');
  assert.equal(alphaAt(16, 62), 255, 'the plate just inside its rim');
  // The picture keeps its colours under the alpha.
  assert.deepEqual([...out.subarray((20 * n + 66) * 4, (20 * n + 66) * 4 + 3)], [214, 204, 186]);
  // The inside stays opaque with no background to compare to: a vessel that fills its circle loses nothing.
  const solid = roundAlpha(Buffer.alloc(n * n * 3, 200), n, { x: 64, y: 64 }, 60, bg);
  assert.equal(solid[(64 * n + 64) * 4 + 3], 255);
  assert.equal(solid[(64 * n + 6) * 4 + 3], 255, 'right at the rim, still opaque (the pixel is not the background)');
});

test('judge: a good picture passes', () => {
  assert.deepEqual(judge(good, 24), { failures: [], warnings: [] });
  assert.deepEqual(judge(good, null), { failures: [], warnings: [] });
});

test('judge: size and shape', () => {
  assert.deepEqual(codes({ ...good, width: 1023, height: 1536 }), ['too-small', 'not-square']);
  assert.deepEqual(codes({ ...good, width: 1024, height: 1024 }), []);
  assert.deepEqual(codes({ ...good, width: 1600, height: 1560 }), [], '2.5 percent off square is cropped, not failed');
  assert.deepEqual(codes({ ...good, width: 1600, height: 1500 }), ['not-square'], '6.3 percent off');
  assert.deepEqual(codes({ ...good, width: 1500, height: 1600 }), ['not-square']);
});

test('judge: how much of the width the vessel covers', () => {
  assert.deepEqual(codes({ ...good, coverage: 0.70 }), ['coverage-low']);
  assert.deepEqual(codes({ ...good, coverage: 0.899 }), ['coverage-low']);
  assert.deepEqual(codes({ ...good, coverage: 0.90 }), []);
  assert.deepEqual(codes({ ...good, coverage: 1.0 }), []);
  assert.deepEqual(codes({ ...good, coverage: 1.005 }), [], 'half a percent of measuring tolerance');
  assert.deepEqual(codes({ ...good, coverage: 1.03 }), ['coverage-high']);
  assert.match(judge({ ...good, coverage: 0.7 }).failures[0].message, /70\.0 percent.*90\.0 percent/);
});

test('judge: centre, flat corners, a background unlike the others', () => {
  assert.deepEqual(codes({ ...good, centerOffset: 0.05 }), ['off-centre']);
  assert.deepEqual(codes({ ...good, centerOffset: 0.02 }), []);
  assert.deepEqual(codes({ ...good, cornerSpread: 13 }), ['corners-not-flat']);
  assert.deepEqual(codes({ ...good, cornerSpread: 12 }), []);
  assert.deepEqual(codes({ ...good, cornerMean: 37 }, 24), ['outlier-background']);
  assert.deepEqual(codes({ ...good, cornerMean: 36 }, 24), []);
  assert.deepEqual(codes({ ...good, cornerMean: 10 }, 24), ['outlier-background'], 'darker counts too');
  assert.deepEqual(codes({ ...good, cornerMean: 80 }, null), [], 'no median, no outlier check');
});

test('judge: every failing rule is reported, not just the first', () => {
  assert.deepEqual(codes({ ...good, coverage: 0.7, centerOffset: 0.05, cornerSpread: 30 }), ['coverage-low', 'off-centre', 'corners-not-flat']);
});

test('judge: unreadable, no vessel found, and a warning that is not a failure', () => {
  assert.deepEqual(codes({ path: 'x', error: 'unreadable' }), ['unreadable']);
  assert.deepEqual(codes({ ...good, circle: null, coverage: 0, centerOffset: 1, roundness: 0 }), ['no-vessel']);
  const odd = judge({ ...good, roundness: 0.9 });
  assert.deepEqual(odd.failures, []);
  assert.equal(odd.warnings.length, 1);
  assert.match(odd.warnings[0], /not a clean disc/);
});

test('formatReport: counts, one line per failure reason, the missing keys cut short', () => {
  const result = {
    passed: [{ key: 'a', bytes: 20480 }], failed: [{ key: 'b', failures: [{ code: 'coverage-low', message: 'm1' }, { code: 'off-centre', message: 'm2' }] }],
    missing: Array.from({ length: 50 }, (_, i) => `k${i}`), unknown: ['zzz.png'], duplicates: [], warnings: [], manifest: path.join(temp, 'manifest.json'), manifestCount: 1, sheet: null, typical: 24,
  };
  const text = formatReport(result, { out: temp });
  assert.match(text, /passed {2}1\nfailed {2}1\nmissing 50/);
  assert.match(text, /b +coverage-low: m1\n +off-centre: m2/);
  assert.match(text, /unknown 1 file\(s\).*zzz\.png/);
  assert.match(text, /k39, and 10 more/);
});

// ── The Python QA on synthetic pictures ─────────────────────────────────────────────────────────────────────────────────────
test('the QA helper measures coverage, centre, corners and brightness', { skip }, async () => {
  const dir = folder('qa');
  const files = {
    good: await picture(path.join(dir, 'good.png')),
    big: await picture(path.join(dir, 'big.png'), { cover: 0.99 }),
    seventy: await picture(path.join(dir, 'seventy.png'), { cover: 0.7 }),
    shifted: await picture(path.join(dir, 'shifted.png'), { dx: 0.05 }),
    slight: await picture(path.join(dir, 'slight.png'), { dx: 0.01, dy: 0.008 }),
    gradient: await picture(path.join(dir, 'gradient.png'), { gradient: true }),
    brighter: await picture(path.join(dir, 'brighter.png'), { background: '#5a5048' }),
    sparkle: await picture(path.join(dir, 'sparkle.png'), { sparkle: true }),
    small: await picture(path.join(dir, 'small.png'), { width: 800 }),
    jpeg: await picture(path.join(dir, 'jpeg.jpg'), { cover: 0.94 }),
  };
  const byName = Object.fromEntries(measure(Object.values(files)).map((m) => [path.basename(m.path, path.extname(m.path)), m]));
  const near = (actual, expected, tolerance, what) => assert.ok(Math.abs(actual - expected) <= tolerance, `${what}: ${actual} is not within ${tolerance} of ${expected}`);

  near(byName.good.coverage, 0.95, 0.008, 'coverage of a 95 percent disc');
  near(byName.big.coverage, 0.99, 0.008, 'coverage of a 99 percent disc');
  near(byName.seventy.coverage, 0.70, 0.008, 'coverage of a 70 percent disc');
  near(byName.jpeg.coverage, 0.94, 0.008, 'coverage in a JPEG');
  near(byName.good.centerOffset, 0, 0.005, 'a centred disc');
  near(byName.shifted.centerOffset, 0.05, 0.008, 'a disc 5 percent off');
  near(byName.slight.centerOffset, Math.hypot(0.01, 0.008), 0.006, 'a disc a little off');
  assert.ok(byName.good.roundness > 0.97);
  assert.deepEqual([byName.good.width, byName.good.height, byName.small.width], [1536, 1536, 800]);
  assert.ok(byName.good.cornerSpread < 2 && Math.abs(byName.good.cornerMean - 24) < 3, 'the dark flat corners');
  assert.ok(byName.gradient.cornerSpread > 50, 'a gradient background has uneven corners');
  near(byName.brighter.cornerMean, 81.5, 3, 'a brighter flat background');
  assert.ok(byName.brighter.cornerSpread < 3, 'but flat');
  assert.ok(byName.sparkle.cornerSpread < 2, 'a small white corner mark does not make the corners uneven (the median of each patch is used)');
  near(byName.sparkle.coverage, 0.95, 0.008, 'a corner mark does not become the vessel');
  assert.equal(byName.good.background.length, 3, 'the background colour, red green blue');
  near(byName.good.background[0], 28, 2, 'the background red');

  // The rules on those measurements: only the good ones pass.
  const verdict = (name) => codes(byName[name], 24);
  assert.deepEqual(verdict('good'), []);
  assert.deepEqual(verdict('big'), []);
  assert.deepEqual(verdict('jpeg'), []);
  assert.deepEqual(verdict('slight'), []);
  assert.deepEqual(verdict('sparkle'), []);
  assert.ok(verdict('seventy').includes('coverage-low'));
  assert.ok(verdict('shifted').includes('off-centre'));
  assert.ok(verdict('gradient').includes('corners-not-flat'));
  assert.ok(verdict('small').includes('too-small'));
  assert.deepEqual(verdict('brighter'), ['outlier-background']);
});

test('the QA helper says so about a file that is not a picture, and goes on with the next one', { skip }, async () => {
  const dir = folder('qa-bad');
  const notPicture = path.join(dir, 'broken.png');
  fs.writeFileSync(notPicture, 'this is not a png');
  const fine = await picture(path.join(dir, 'fine.png'));
  const [broken, absent, ok] = measure([notPicture, path.join(dir, 'absent.png'), fine]);
  assert.equal(broken.error, 'unreadable');
  assert.match(absent.error, /FileNotFoundError/);
  assert.deepEqual(codes(broken), ['unreadable']);
  assert.deepEqual(codes(absent), ['unreadable']);
  assert.equal(ok.error, undefined);
  assert.ok(ok.coverage > 0.9, 'the picture after the bad ones is measured');
});

// ── The whole script ────────────────────────────────────────────────────────────────────────────────────────────────────────
test('the script: reports, writes only the pictures that passed, and exits 1 when one failed', { skip }, async () => {
  const source = folder('run-source');
  const out = path.join(temp, 'run-out');
  await picture(path.join(source, 'masala_dosa.png'));
  await picture(path.join(source, 'plain_dosa.png'), { cover: 0.96 });
  await picture(path.join(source, 'rava_dosa.jpg'), { cover: 0.94 });
  await picture(path.join(source, 'pav_bhaji.png'), { sparkle: true });
  await picture(path.join(source, 'cheese_dosa.png'), { cover: 0.7 });
  await picture(path.join(source, 'idli_sambar.png'), { dx: 0.05 });
  await picture(path.join(source, 'medu_vada.png'), { gradient: true });
  await picture(path.join(source, 'uttapam.png'), { width: 800 });
  await picture(path.join(source, 'curd_rice.png'), { background: '#5a5048' });
  await picture(path.join(source, 'mystery_dish.png'));

  const before = fs.existsSync(PUBLIC_FOLDER) ? fs.readdirSync(PUBLIC_FOLDER).sort() : null;
  const run = cli(['--source', source, '--out', out]);
  assert.equal(run.status, 1, run.out + run.err);
  assert.match(run.out, /passed {2}4\nfailed {2}5\nmissing 111 /);
  assert.match(run.out, /unknown 1 file\(s\).*mystery_dish\.png/);
  for (const [key, code] of [['cheese_dosa', 'coverage-low'], ['idli_sambar', 'off-centre'], ['medu_vada', 'corners-not-flat'], ['uttapam', 'too-small'], ['curd_rice', 'outlier-background']]) {
    assert.match(run.out, new RegExp(`^  ${key} +${code}: `, 'm'), `${key} fails with ${code}`);
  }
  assert.ok(!/\b(masala_dosa|plain_dosa|rava_dosa|pav_bhaji) +[a-z-]+: /.test(run.out), 'no good picture is listed as failed');

  // Only the passed pictures are written, 512 x 512 WebP, small.
  // (Speed program, G3: each picture also has its small file, <key>.w480.webp.)
  assert.deepEqual(fs.readdirSync(out).sort(), ['manifest.json', 'masala_dosa.w480.webp', 'masala_dosa.webp', 'pav_bhaji.w480.webp', 'pav_bhaji.webp', 'plain_dosa.w480.webp', 'plain_dosa.webp', 'rava_dosa.w480.webp', 'rava_dosa.webp']);
  for (const key of ['masala_dosa', 'plain_dosa', 'rava_dosa', 'pav_bhaji']) {
    const small = await sharp(path.join(out, `${key}.w480.webp`)).metadata();
    assert.deepEqual([small.format, small.width, small.height, small.hasAlpha], ['webp', 480, 480, true], `${key}: the small file is the same picture, proportionally smaller, with its transparency`);
    assert.ok(fs.statSync(path.join(out, `${key}.w480.webp`)).size > 0, `${key}: the small file is not empty (these flat test pictures are a few hundred bytes either way)`);
  }
  for (const key of ['masala_dosa', 'plain_dosa', 'rava_dosa', 'pav_bhaji']) {
    const meta = await sharp(path.join(out, `${key}.webp`)).metadata();
    assert.deepEqual([meta.format, meta.width, meta.height], ['webp', 512, 512], key);
    assert.ok(fs.statSync(path.join(out, `${key}.webp`)).size <= OUTPUT.maxBytes, `${key} is small`);
  }
  // The picture is round: outside the vessel it is transparent (so the corner watermark of the picture that had one is gone too), inside it is opaque.
  for (const key of ['masala_dosa', 'pav_bhaji']) {
    const { data, info } = await sharp(path.join(out, `${key}.webp`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const alphaAt = (x, y) => data[(y * info.width + x) * info.channels + 3];
    for (const [x, y] of [[2, 2], [509, 2], [2, 509], [509, 509], [470, 470]]) assert.equal(alphaAt(x, y), 0, `${key}: the corner (${x}, ${y}) is transparent`);
    assert.equal(alphaAt(256, 256), 255, `${key}: the middle is opaque`);
    assert.equal(alphaAt(256, 30), 255, `${key}: just inside the rim (the vessel covers 95 percent of the width) is opaque`);
    assert.equal(alphaAt(256, 4), 0, `${key}: the background outside the rim is transparent`);
  }
  // The manifest: version, time, only passed pictures, sorted by key, with the byte sizes.
  const manifest = JSON.parse(fs.readFileSync(path.join(out, 'manifest.json'), 'utf8'));
  assert.equal(manifest.version, 1);
  assert.ok(!Number.isNaN(Date.parse(manifest.generatedAt)));
  assert.deepEqual(manifest.entries.map((e) => e.key), ['masala_dosa', 'pav_bhaji', 'plain_dosa', 'rava_dosa']);
  for (const entry of manifest.entries) assert.equal(entry.bytes, fs.statSync(path.join(out, `${entry.key}.webp`)).size);
  // The contact sheet: a PNG with all nine pictures of the run, next to the sources.
  const sheet = await sharp(path.join(source, 'contact-sheet.png')).metadata();
  assert.equal(sheet.format, 'png');
  assert.ok(sheet.width >= 8 * 200 && sheet.height >= 2 * 228, `${sheet.width} x ${sheet.height}`);
  // The repository's own public folder was not touched.
  assert.deepEqual(fs.existsSync(PUBLIC_FOLDER) ? fs.readdirSync(PUBLIC_FOLDER).sort() : null, before);

  // --only does a run of its own, exits 0 when what it did passed, and the manifest keeps the pictures of the run before.
  const again = cli(['--source', source, '--out', out, '--only', 'masala_dosa,plain_dosa']);
  assert.equal(again.status, 0, again.out + again.err);
  assert.match(again.out, /passed {2}2\nfailed {2}0\nmissing 0 /);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(out, 'manifest.json'), 'utf8')).entries.map((e) => e.key), ['masala_dosa', 'pav_bhaji', 'plain_dosa', 'rava_dosa']);
});

test('the script: missing pictures are reported but are not a failure; a nearly square picture is cropped', { skip }, async () => {
  const source = folder('ok-source');
  const out = path.join(temp, 'ok-out');
  await picture(path.join(source, 'masala_dosa.png'));
  await picture(path.join(source, 'plain_dosa.png'), { width: 1600, height: 1560, cover: 0.95 }); // 2.5 percent off square
  await picture(path.join(source, 'rava_dosa.png'), { cover: 0.95, dy: 0.005 });
  const run = cli(['--source', source, '--out', out]);
  assert.equal(run.status, 0, run.out + run.err);
  assert.match(run.out, /passed {2}3\nfailed {2}0\nmissing 117 /);
  const meta = await sharp(path.join(out, 'plain_dosa.webp')).metadata();
  assert.deepEqual([meta.width, meta.height], [512, 512]);
  // A picture 6 percent off square is a failure, not a crop.
  await picture(path.join(source, 'cheese_dosa.png'), { width: 1600, height: 1500, cover: 0.94 });
  const second = cli(['--source', source, '--out', out, '--only', 'cheese_dosa']);
  assert.equal(second.status, 1, second.out);
  assert.match(second.out, /cheese_dosa +not-square: 1600 x 1500/);
  assert.ok(!fs.existsSync(path.join(out, 'cheese_dosa.webp')));
});

test('the script: exit code 2 when it cannot run', () => {
  const empty = folder('empty-source');
  assert.equal(cli(['--source', path.join(temp, 'no-such-folder')]).status, 2);
  assert.match(cli(['--source', path.join(temp, 'no-such-folder')]).err, /source folder not found/);
  assert.equal(cli(['--source', empty, '--only', 'not_a_dish']).status, 2);
  assert.match(cli(['--source', empty, '--only', 'not_a_dish']).err, /not in the catalogue/);
  assert.equal(cli(['--bogus']).status, 2);
  const nothing = cli(['--source', empty, '--out', path.join(temp, 'empty-out')]);
  assert.equal(nothing.status, 0, 'an empty source folder: everything is missing, nothing failed');
  assert.match(nothing.out, /passed {2}0\nfailed {2}0\nmissing 120 /);
});
