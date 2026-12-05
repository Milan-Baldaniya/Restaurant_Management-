#!/usr/bin/env node
// Art ingest for STILLS: turns the owner's generated pictures into what the website serves (docs/website/assets/art-pipeline.md has the full guide).
//
//   node scripts/art/process-stills.mjs                  reads  C:\Users\<you>\Downloads\flow test\n0\   (override with --src or ART_SRC)
//   node scripts/art/process-stills.mjs --grade warm     writes public/site/art/                          (override with --out or ART_OUT)
// (`npm run art:stills` is the same; in PowerShell flags after it need the `--` quoted, so call node directly there.)
//
// Which files: every file in the source folder named like the production set (docs/website/assets/prompt-pack-n0.md, docs/website/design/film-script.md):
// A, two digits, an optional letter, an underscore and a name, as .png .jpg .jpeg or .webp (A01_owner_front.png, A20b_table7_forearm_down.png). There is no
// fixed list: the slot id the site uses is the file stem in lower case (a01_owner_front). Other files are only reported.
//
// For every file it writes, at widths 480, 768 and 1080 (never larger than the source; the aspect ratio is kept, nothing is trimmed or cropped):
// <slot>-<width>.webp (quality 82, effort 5) and <slot>-<width>.avif (quality 55), a 24 px blurred LQIP, and one entry in public/site/art/manifest.json
// (sizes, mean colour, check C7 "bottom-right corner empty", check C5 "detail touches the outer 6%", the source file name and its sha1, the date). It also
// appends a row to docs/website/assets/licence-register.md. Unchanged sources are skipped unless --force.
//
// The source folder is OUTSIDE git and is only ever read. Previews of what the two checks saw go to scratch-art/checks/ (git-ignored).
import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { CORNER_SIZE, EDGE_MARGIN, addGrain, applyWarmGrade, cornerCheck, edgeCheck, lumaOf, meanColor } from './analyse.mjs';
import {
  DEFAULT_OUT,
  DEFAULT_SRC,
  PIPELINE_VERSION,
  REPO_ROOT,
  SLOT_ID,
  STILL_FILE,
  appendRegister,
  assertFolder,
  assetIdOf,
  formatBytes,
  listFolder,
  loadSharp,
  numberFlag,
  parseCli,
  readManifest,
  registerPathFor,
  removeStale,
  round,
  sha1Of,
  slotIdOf,
  splitList,
  todayLocal,
  toolName,
  tokenMatches,
  updateManifest,
  writeFileAtomic,
} from './lib.mjs';

const IMAGE_FILE = /\.(png|jpe?g|webp|avif|gif|tiff?)$/i;
const FORMAT_RANK = { png: 0, webp: 1, jpg: 2, jpeg: 2 };
const DEFAULT_WIDTHS = [480, 768, 1080];
const TARGET_ASPECT = 9 / 16;
const PAPER = '#fffdf9';

const USAGE = `Usage: node scripts/art/process-stills.mjs [options]

Processes every file named A##_name.png (also .jpg .jpeg .webp; an optional letter after the number, like A20b_name.png) in the source folder.
The slot id is the file name in lower case without the extension: A11_plate_empty.png -> a11_plate_empty.

  --src <folder>       where the files are (default: ART_SRC or ~/Downloads/flow test/n0)
  --out <folder>       where the processed art goes (default: public/site/art)
  --only a11,a13_tent_glow   only these (a whole slot id, or just the asset number like A11 or a20b)
  --expect A01,A11,A13       warn about any of these that is missing (default: expect nothing, so a partial batch is never an error)
  --grade warm|none    a mild global grade baked in: slight S-curve on luma and +2% saturation in the shadows, nothing else (default none)
  --grain <0..0.2>     ONE fine monochrome grain layer baked in at this strength (default 0: the page draws its own CSS grain, so baking another doubles it)
  --widths 480,768,1080  output widths (never larger than the source)
  --webp-quality 82    WebP quality, effort 5 (a macro card whose paper fibre matters may want 90; --only re-does just those)
  --avif-quality 55    AVIF quality, effort 4 (AVIF at this quality smooths fine texture; 70 keeps much more)
  --corner 0.12x0.12   size of the bottom-right corner that check C7 looks at, as fractions of width x height (the pack says about 0.15x0.10)
  --margin 0.06        width of the outer band that check C5 looks at, as a fraction of each side (the pack's face margin is 0.10)
  --tool chatgpt|veo|omni|"text"   what made the files, for the licence register (default chatgpt)
  --force              process again even if the source and the options are unchanged
  --report             print what is in the manifest now (sizes, warnings) and stop
  --no-preview         do not write the check previews
  --checks <folder>    where the previews go (default: scratch-art/checks, git-ignored)
  --register <file>    licence register to append to (default: docs/website/assets/licence-register.md; a file inside --out when --out is not the default)
  --no-register        do not touch the licence register
`;

const values = parseCli(
  {
    src: { type: 'string' },
    out: { type: 'string' },
    only: { type: 'string' },
    expect: { type: 'string' },
    grade: { type: 'string' },
    grain: { type: 'string' },
    widths: { type: 'string' },
    'webp-quality': { type: 'string' },
    'avif-quality': { type: 'string' },
    corner: { type: 'string' },
    margin: { type: 'string' },
    tool: { type: 'string' },
    force: { type: 'boolean' },
    report: { type: 'boolean' },
    'no-preview': { type: 'boolean' },
    checks: { type: 'string' },
    register: { type: 'string' },
    'no-register': { type: 'boolean' },
  },
  USAGE,
  { lists: ['only', 'expect', 'widths'] },
);

const srcDir = resolve(values.src ?? DEFAULT_SRC);
const outDir = resolve(values.out ?? DEFAULT_OUT);
const grade = values.grade ?? 'none';
if (grade !== 'none' && grade !== 'warm') {
  console.error(`--grade must be warm or none (got "${grade}")`);
  process.exit(2);
}
const grain = numberFlag(values, 'grain', 0, { min: 0, max: 0.2 });
const WEBP = { quality: numberFlag(values, 'webp-quality', 82, { min: 1, max: 100 }), effort: 5 };
const AVIF = { quality: numberFlag(values, 'avif-quality', 55, { min: 1, max: 100 }), effort: 4 };
const widthTargets = splitList(values.widths ?? DEFAULT_WIDTHS.join(',')).map(Number);
if (widthTargets.length === 0 || widthTargets.some((w) => !Number.isInteger(w) || w < 64 || w > 4096)) {
  console.error('--widths must be whole numbers between 64 and 4096, for example 480,768,1080');
  process.exit(2);
}
widthTargets.sort((a, b) => a - b);
const cornerMatch = /^(\d*\.?\d+)x(\d*\.?\d+)$/.exec(values.corner ?? `${CORNER_SIZE.width}x${CORNER_SIZE.height}`);
const cornerSize = cornerMatch ? { width: Number(cornerMatch[1]), height: Number(cornerMatch[2]) } : null;
if (!cornerSize || [cornerSize.width, cornerSize.height].some((v) => v < 0.02 || v > 0.4)) {
  console.error('--corner must look like 0.15x0.10 (width x height as fractions between 0.02 and 0.4)');
  process.exit(2);
}
const margin = numberFlag(values, 'margin', EDGE_MARGIN, { min: 0.01, max: 0.2 });
const only = values.only ? splitList(values.only) : null;
const expected = values.expect ? splitList(values.expect) : [];
const checksDir = resolve(values.checks ?? (outDir === resolve(DEFAULT_OUT) ? join(REPO_ROOT, 'scratch-art', 'checks') : join(outDir, '_checks')));

// ---------------------------------------------------------------------------------------------------------------------------------------------

/**
 * The files of the production set in the source folder: `found` maps slot id -> { id, file, assetId }; `skipped` lists matching files that cannot be used
 * (a name with spaces or brackets, or a second file for the same slot: a PNG wins over a WebP, which wins over a JPEG).
 */
function discover(names) {
  const found = new Map();
  const skipped = [];
  for (const real of [...names.values()].filter((name) => STILL_FILE.test(name)).sort()) {
    const id = slotIdOf(real);
    if (!SLOT_ID.test(id)) {
      skipped.push({ file: real, reason: 'the name may use only letters, digits, _ and - (no spaces or brackets): rename it, for example A07_owner_state_weighing.png' });
      continue;
    }
    const rank = FORMAT_RANK[real.slice(real.lastIndexOf('.') + 1).toLowerCase()];
    const have = found.get(id);
    if (have && have.rank <= rank) {
      skipped.push({ file: real, reason: `a second file for ${id}; ${have.file} is used` });
      continue;
    }
    if (have) skipped.push({ file: have.file, reason: `a second file for ${id}; ${real} is used` });
    found.set(id, { id, file: real, rank, assetId: assetIdOf(id) });
  }
  return { found, skipped };
}

/** The widths to write: the targets that fit inside the source, plus the source's own width as the top rung when it is narrower than the largest target. */
function plannedWidths(sourceWidth, targets) {
  const list = targets.filter((w) => w <= sourceWidth);
  if (sourceWidth < targets[targets.length - 1] && !list.includes(sourceWidth)) list.push(sourceWidth);
  return list;
}

const seedFor = (slotId, width) => parseInt(sha1Of(Buffer.from(`${slotId}:${width}`)).slice(0, 8), 16);
const percent = (fraction) => `${Math.round(fraction * 100)}%`;
const optionsKeyFor = (widths) => sha1Of(Buffer.from(JSON.stringify({ v: PIPELINE_VERSION, widths, grade, grain, cornerSize, margin, WEBP, AVIF }))).slice(0, 12);

/** A resized raw copy of the picture on the site's paper colour, for analysis (never written to the site). */
async function analysisRaster(sharp, bytes, width) {
  const { data, info } = await sharp(bytes)
    .rotate()
    .flatten({ background: PAPER })
    .toColourspace('srgb')
    .resize({ width, kernel: 'lanczos3' })
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height, channels: info.channels };
}

function describeSpans(spans) {
  if (spans.length === 1 && spans[0][1] - spans[0][0] >= 0.99) return 'all along it';
  const shown = spans.slice(0, 3).map(([a, b]) => `${Math.round(a * 100)}-${Math.round(b * 100)}%`);
  return `${shown.join(', ')}${spans.length > 3 ? ', ...' : ''} along it`;
}

function warningsFor({ aspect, srcWidth, widths, corner, edges, hasAlpha }) {
  const list = [];
  if (!aspect.ok) {
    list.push(`aspect ${aspect.ratio} (${aspect.label}), the slots are 9:16 (0.5625): nothing was cropped; on the page object-fit: cover will crop the sides or the top and bottom (the pack says a 2:3 picture is fine: its story sits in the middle 80%)`);
  }
  if (srcWidth < 1080) list.push(`source is ${srcWidth} px wide (narrower than 1080): the largest file is ${widths[widths.length - 1]} px, nothing was upscaled`);
  if (srcWidth < 480) list.push('source is narrower than 480 px: only one size was made, it will look soft on a phone');
  const size = `${percent(corner.region.width)} x ${percent(corner.region.height)}`;
  if (corner.status === 'warn') {
    list.push(`C7 the bottom-right ${size} is NOT empty (mean luma ${corner.meanLuma}, variance ${corner.variance}, detail ${corner.detailStdev}, crisp marks ${corner.strongPct}%): a watermark, logo, text or an object sits there`);
  } else if (corner.status === 'check') {
    list.push(`C7 the bottom-right ${size} has texture (detail ${corner.detailStdev}, mean luma ${corner.meanLuma}): plain wood or bokeh that continues its surroundings passes, an object does not; look at the preview`);
  }
  if (edges.status === 'touches') {
    const parts = edges.touching.map((side) => `${side} (${describeSpans(edges.sides[side].spans)})`);
    list.push(`C5 detail touches the outer ${percent(edges.margin)} on: ${parts.join(', ')}; heads, hands and the key object need a margin (a counter or table running out of frame at the bottom is expected)`);
  }
  if (hasAlpha) list.push('the picture has transparency: kept in the files, no LQIP');
  return list;
}

/** Writes scratch-art/checks/<slot>.png: the picture at 540 px with the edge band tinted, the flagged stretches of it in red and the corner boxed. */
async function writePreview(sharp, bytes, slotId, { corner, edges }, size) {
  const width = Math.min(540, size.width);
  const height = Math.round((size.height * width) / size.width);
  const band = { x: Math.max(1, Math.round(width * edges.margin)), y: Math.max(1, Math.round(height * edges.margin)) };
  const flagged = [];
  const rect = (x, y, w, h, fill, opacity) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" fill-opacity="${opacity}"/>`;
  // A flagged stretch is drawn at least 8 px long so a hairline edge is still visible on the preview.
  const stretch = (a, b, length) => {
    const drawn = Math.max(8, (b - a) * length);
    return [Math.max(0, a * length - (drawn - (b - a) * length) / 2), drawn];
  };
  for (const [side, info] of Object.entries(edges.sides)) {
    for (const [a, b] of info.spans) {
      if (side === 'top' || side === 'bottom') {
        const [x, w] = stretch(a, b, width);
        flagged.push(rect(x, side === 'top' ? 0 : height - band.y, w, band.y, '#e5322d', 0.7));
      } else {
        const [y, h] = stretch(a, b, height);
        flagged.push(rect(side === 'left' ? 0 : width - band.x, y, band.x, h, '#e5322d', 0.7));
      }
    }
  }
  const colour = { ok: '#2f9e44', check: '#f59f00', warn: '#e5322d' }[corner.status];
  const box = corner.region;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    ${rect(0, 0, width, band.y, '#2563eb', 0.14)}${rect(0, height - band.y, width, band.y, '#2563eb', 0.14)}
    ${rect(0, band.y, band.x, height - 2 * band.y, '#2563eb', 0.14)}${rect(width - band.x, band.y, band.x, height - 2 * band.y, '#2563eb', 0.14)}
    ${flagged.join('')}
    <rect x="${box.x * width}" y="${box.y * height}" width="${box.width * width}" height="${box.height * height}" fill="none" stroke="${colour}" stroke-width="3"/>
  </svg>`;
  await mkdir(checksDir, { recursive: true });
  await sharp(bytes)
    .rotate()
    .flatten({ background: PAPER })
    .resize({ width, height, fit: 'fill' })
    .composite([{ input: Buffer.from(svg), left: 0, top: 0 }])
    .png()
    .toFile(join(checksDir, `${slotId}.png`));
}

async function processSlot(sharp, slot, file, manifest) {
  const bytes = await readFile(file);
  const sha1 = sha1Of(bytes);
  const meta = await sharp(bytes).metadata();
  const swap = (meta.orientation ?? 1) >= 5;
  const srcWidth = swap ? meta.height : meta.width;
  const srcHeight = swap ? meta.width : meta.height;
  if (!srcWidth || !srcHeight) throw new Error('could not read the picture size');
  const widths = plannedWidths(srcWidth, widthTargets);
  const optionsKey = optionsKeyFor(widths);

  const existing = manifest.slots[slot.id];
  if (
    !values.force &&
    existing?.source?.sha1 === sha1 &&
    existing.meta?.optionsKey === optionsKey &&
    Array.isArray(existing.files) &&
    existing.files.every((f) => existsSync(join(outDir, f.file)))
  ) {
    return { status: 'unchanged', entry: existing };
  }

  // Analysis: the corner at up to 1080 px (a thin mark needs the detail), everything else at up to 540 px.
  const big = await analysisRaster(sharp, bytes, Math.min(1080, srcWidth));
  const small = await analysisRaster(sharp, bytes, Math.min(540, srcWidth));
  const corner = cornerCheck(lumaOf(big.data, big.channels, big.width * big.height), big.width, big.height, cornerSize);
  const edges = edgeCheck(lumaOf(small.data, small.channels, small.width * small.height), small.width, small.height, margin);
  const color = meanColor(small.data, small.channels, small.width * small.height);
  const ratio = srcWidth / srcHeight;
  const aspect = { ratio: round(ratio, 4), target: round(TARGET_ASPECT, 4), label: `${srcWidth}x${srcHeight}`, ok: Math.abs(ratio / TARGET_ASPECT - 1) <= 0.02 };

  const stats = await sharp(bytes).stats();
  const hasAlpha = Boolean(meta.hasAlpha) && !stats.isOpaque;

  const files = [];
  let smallest = null;
  for (const width of widths) {
    const height = Math.round((srcHeight * width) / srcWidth);
    let pipeline = sharp(bytes).rotate().toColourspace('srgb').resize({ width, height, fit: 'fill', kernel: 'lanczos3' });
    pipeline = hasAlpha ? pipeline.ensureAlpha() : pipeline.removeAlpha();
    const { data, info } = await pipeline.raw().toBuffer({ resolveWithObject: true });
    if (grade === 'warm') applyWarmGrade(data, info.channels);
    if (grain > 0) addGrain(data, info.channels, grain, seedFor(slot.id, width));
    const raw = { raw: { width: info.width, height: info.height, channels: info.channels } };
    const [webp, avif] = await Promise.all([sharp(data, raw).webp(WEBP).toBuffer(), sharp(data, raw).avif(AVIF).toBuffer()]);
    for (const [format, buffer] of [['webp', webp], ['avif', avif]]) {
      const name = `${slot.id}-${width}.${format}`;
      await writeFileAtomic(join(outDir, name), buffer);
      files.push({ format, width: info.width, height: info.height, file: name, bytes: buffer.length });
    }
    smallest ??= { data, raw };
  }

  let lqip = null;
  if (!hasAlpha && smallest) {
    const tiny = await sharp(smallest.data, smallest.raw).resize({ width: 24, kernel: 'lanczos3' }).blur(0.8).webp({ quality: 40, effort: 6 }).toBuffer();
    lqip = `data:image/webp;base64,${tiny.toString('base64')}`;
  }

  const largest = widths[widths.length - 1];
  const top = files.find((f) => f.width === largest);
  const warnings = warningsFor({ aspect, srcWidth, widths, corner, edges, hasAlpha });
  const entry = {
    id: slot.id,
    assetId: slot.assetId,
    kind: 'still',
    ingestedAt: todayLocal(),
    source: { file: basename(file), sha1, bytes: bytes.length, width: srcWidth, height: srcHeight },
    width: top.width,
    height: top.height,
    files: files.sort((a, b) => a.width - b.width || a.format.localeCompare(b.format)),
    lqip,
    meta: {
      meanColor: color.hex,
      hasAlpha,
      aspect,
      safeCornerEmpty: corner,
      edgeMargin: edges,
      grade,
      grain,
      widths,
      optionsKey,
      warnings,
    },
  };
  if (!values['no-preview']) await writePreview(sharp, bytes, slot.id, { corner, edges }, { width: srcWidth, height: srcHeight });
  return { status: 'done', entry, warnings };
}

function summaryLine(entry, status) {
  const webp = entry.files.filter((f) => f.format === 'webp');
  const avif = entry.files.filter((f) => f.format === 'avif');
  return (
    `  ${entry.id.padEnd(30)} ${status} ${entry.source.width}x${entry.source.height}  sizes ${webp.map((f) => f.width).join('/')}  ` +
    `webp ${formatBytes(webp[webp.length - 1].bytes)}  avif ${formatBytes(avif[avif.length - 1]?.bytes ?? 0)}  lqip ${entry.lqip ? `${entry.lqip.length} chars` : 'none'}  ` +
    `C7 corner ${entry.meta.safeCornerEmpty.status}  C5 edges ${entry.meta.edgeMargin.status}`
  );
}

/** Which expected tokens have no slot among `ids`. */
const missingFrom = (ids) => expected.filter((token) => !ids.some((id) => tokenMatches(id, token)));

function report(manifest) {
  const entries = Object.values(manifest.slots);
  console.log(`Manifest: ${join(outDir, 'manifest.json')}  (generated ${manifest.generatedAt ?? 'never'}; ${entries.length} slot(s), ${Object.keys(manifest.clips).length} clip(s))`);
  for (const entry of entries) {
    console.log(summaryLine(entry, `(${entry.ingestedAt})`));
    const absent = entry.files.filter((f) => !existsSync(join(outDir, f.file)));
    if (absent.length) console.log(`      MISSING FILES on disk: ${absent.map((f) => f.file).join(', ')}`);
    for (const w of entry.meta.warnings ?? []) console.log(`      - ${w}`);
  }
  for (const clip of Object.values(manifest.clips)) {
    console.log(
      `  ${clip.name.padEnd(30)} (${clip.ingestedAt}) clip ${clip.source?.width}x${clip.source?.height} -> ${clip.width}x${clip.height}, ${clip.durationSec}s` +
        `${clip.frames ? `, ${clip.frames.count} frames @ ${clip.frames.fps} fps` : ', no frames'}  crop ${clip.crop?.markCleared ? 'clears the mark box' : 'MARK BOX NOT CLEARED'}`,
    );
    const names = [clip.files?.mp4?.file, clip.files?.webm?.file, clip.poster?.file].filter(Boolean);
    const gone = names.filter((name) => !existsSync(join(outDir, name)));
    if (gone.length) console.log(`      MISSING FILES on disk: ${gone.join(', ')}`);
    for (const w of clip.meta?.warnings ?? []) console.log(`      - ${w}`);
  }
  const absent = missingFrom([...Object.keys(manifest.slots), ...Object.keys(manifest.clips)]);
  if (absent.length) console.log(`\nExpected but not ingested (the site shows a stand-in): ${absent.join(', ')}`);
}

async function main() {
  if (values.report) {
    report(await readManifest(outDir));
    return 0;
  }
  await assertFolder(srcDir, 'Source');
  const sharp = await loadSharp();
  const names = await listFolder(srcDir);
  await removeStale(outDir, /\.\d+\.tmp$/, new Set()); // leftovers of a run that was stopped half-way
  const register = registerPathFor(values, outDir);
  const tool = toolName(values, 'chatgpt');
  const { found, skipped } = discover(names);
  const todo = [...found.values()].filter((slot) => !only || only.some((token) => tokenMatches(slot.id, token)));
  const noMatch = (only ?? []).filter((token) => ![...found.values()].some((slot) => tokenMatches(slot.id, token)));

  console.log(`Source  ${srcDir}`);
  console.log(`Output  ${outDir}`);
  console.log(`Looks   grade ${grade}, grain ${grain}${grain > 0 ? '  (baked grain + the page\'s CSS grain = double grain; see art-pipeline.md)' : ''}`);
  console.log(`Found   ${found.size} still(s) named A##_name${only ? `, ${todo.length} selected by --only` : ''}`);
  console.log('');

  const results = [];
  const registerRows = [];
  for (const slot of todo) {
    process.stdout.write(`${slot.id} ... `);
    const started = performance.now();
    try {
      const manifest = await readManifest(outDir);
      const result = await processSlot(sharp, slot, join(srcDir, slot.file), manifest);
      if (result.status === 'done') {
        await updateManifest(outDir, (m) => {
          m.slots[slot.id] = result.entry;
        });
        // Files left by an earlier run with other widths are removed.
        await removeStale(outDir, new RegExp(`^${slot.id}-\\d+\\.(webp|avif)$`), new Set(result.entry.files.map((f) => f.file)));
        registerRows.push({ slot: slot.id, file: result.entry.source.file, sha1: result.entry.source.sha1, tool });
      }
      console.log(`${result.status === 'done' ? 'done' : 'unchanged (use --force to redo)'} in ${((performance.now() - started) / 1000).toFixed(1)} s`);
      results.push({ slot, ...result });
    } catch (error) {
      console.log('FAILED');
      console.error(`  ${slot.id}: ${error.message}`);
      results.push({ slot, status: 'error', error });
    }
  }

  if (register && registerRows.length) {
    const { added, skipped: already } = await appendRegister(register, registerRows);
    console.log(`\nLicence register ${register}: ${added} row(s) added${already ? `, ${already} already there` : ''}`);
  }

  console.log('\n=== Summary ===');
  for (const { slot, status, entry, error } of results) {
    if (status === 'error') {
      console.log(`  ${slot.id.padEnd(30)} ERROR  ${error.message}`);
      continue;
    }
    console.log(summaryLine(entry, status === 'done' ? 'ingested ' : 'unchanged'));
    for (const w of entry.meta.warnings ?? []) console.log(`      WARNING: ${w}`);
  }
  if (results.length === 0) console.log('  (nothing processed)');

  // Expected but missing: only when --expect was given. A slot already in the manifest from an earlier run counts as present.
  if (expected.length) {
    const manifest = await readManifest(outDir);
    const absent = missingFrom([...found.keys()]);
    const lost = absent.filter((token) => ![...Object.keys(manifest.slots), ...Object.keys(manifest.clips)].some((id) => tokenMatches(id, token)));
    const earlier = absent.filter((token) => !lost.includes(token));
    if (lost.length) console.log(`\nEXPECTED BUT MISSING (${lost.length}; not in the source folder and not ingested before): ${lost.join(', ')}`);
    if (earlier.length) console.log(`Expected, not in the source folder now but ingested earlier (kept): ${earlier.join(', ')}`);
    if (!lost.length && !earlier.length) console.log(`\nAll ${expected.length} expected id(s) are present.`);
  }
  if (noMatch.length) console.log(`\n--only matched no file: ${noMatch.join(', ')}`);
  for (const { file, reason } of skipped) console.log(`Skipped ${file}: ${reason}`);
  const used = new Set([...found.values()].map((slot) => slot.file));
  const ignored = [...names.values()].filter((real) => IMAGE_FILE.test(real) && !STILL_FILE.test(real) && !used.has(real));
  if (ignored.length) console.log(`Ignored (not named A##_name; rename a file to use it): ${ignored.join(', ')}`);
  if (!values['no-preview'] && results.some((r) => r.status === 'done')) console.log(`\nCheck previews (the edge band in blue, flagged stretches in red, the C7 corner boxed): ${checksDir}`);

  if (results.length === 0) {
    console.log(`\nNothing to do: no A##_name picture${only ? ' matching --only' : ''} in ${srcDir}.`);
    return 1;
  }
  return results.some((r) => r.status === 'error') ? 1 : 0;
}

process.exitCode = await main();
