// Shared helpers for the art ingest scripts (process-stills.mjs, process-clips.mjs): paths, the command line, the manifest the site reads, the
// licence register, and small formatting helpers. Nothing here touches the product; it only reads the owner's source folder (which stays OUTSIDE
// git) and writes our own processed art into public/site/art/. How to run it: docs/website/assets/art-pipeline.md.
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

export const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
/** The folder the owner drops his files into. It is outside the repo; ART_SRC or --src overrides it. */
export const DEFAULT_SRC = process.env.ART_SRC || join(homedir(), 'Downloads', 'flow test', 'n0');
/** Our own processed art. Committed to git (it is small); ART_OUT or --out overrides it (the tests use a temp folder). */
export const DEFAULT_OUT = process.env.ART_OUT || join(REPO_ROOT, 'public', 'site', 'art');
export const DEFAULT_REGISTER = join(REPO_ROOT, 'docs', 'website', 'assets', 'licence-register.md');
/** The public URL prefix of the output folder. The manifest stores bare file names plus this; the site joins them. */
export const ART_BASE = '/site/art';
/** Bump when a change to the scripts changes what they write, so unchanged sources are processed again instead of skipped. */
export const PIPELINE_VERSION = 1;

export const RIGHTS_NOTE = 'owner-generated, Google/OpenAI terms, AI-labelled on site';
const TOOLS = { chatgpt: 'ChatGPT image', veo: 'Flow Veo 3.1 Lite', omni: 'Flow Omni 1.2' };

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Command line

/**
 * Parses argv with Node's own parser (unknown flags are an error, so a typo never silently does nothing) and exits with the usage text if asked or wrong.
 * `lists` names the options that take a comma list (`--expect A01,A02`). PowerShell turns an unquoted `A01,A02` into two separate words, so a bare word right
 * after a list option is read as the next item of that list; anywhere else a bare word is an error.
 */
export function parseCli(options, usage, { lists = [] } = {}) {
  let parsed;
  try {
    parsed = parseArgs({ options: { help: { type: 'boolean', short: 'h' }, ...options }, strict: true, allowPositionals: true, tokens: true });
  } catch (error) {
    console.error(`${error.message}\n\n${usage}`);
    process.exit(2);
  }
  const { values, tokens } = parsed;
  let continuing = null;
  for (const token of tokens) {
    if (token.kind === 'option') continuing = lists.includes(token.name) && typeof values[token.name] === 'string' ? token.name : null;
    else if (token.kind === 'positional') {
      if (!continuing) {
        console.error(`Unexpected argument "${token.value}"\n\n${usage}`);
        process.exit(2);
      }
      values[continuing] = `${values[continuing]},${token.value}`;
    }
  }
  if (values.help) {
    console.log(usage);
    process.exit(0);
  }
  return values;
}

/** A number flag with a range; exits with a clear message when it is not a number or out of range. */
export function numberFlag(values, name, fallback, { min = -Infinity, max = Infinity } = {}) {
  const raw = values[name];
  if (raw === undefined) return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < min || value > max) {
    console.error(`--${name} must be a number between ${min} and ${max} (got "${raw}")`);
    process.exit(2);
  }
  return value;
}

/** The licence-register tool column: a shortcut (chatgpt, veo, omni) or any text. */
export function toolName(values, fallbackShortcut) {
  const raw = (values.tool ?? fallbackShortcut).trim();
  return TOOLS[raw.toLowerCase()] ?? raw;
}

/** sharp is Next's optional dependency (not listed in package.json), so say so clearly if it is missing. */
export async function loadSharp() {
  try {
    const sharp = (await import('sharp')).default;
    // On Windows sharp's file cache can keep source or output files locked; this script renames and replaces files, so switch it off.
    sharp.cache(false);
    return sharp;
  } catch (error) {
    console.error(`Could not load sharp (${error.message}). Run "npm install" in ${REPO_ROOT}; Next installs sharp as an optional dependency.`);
    process.exit(1);
  }
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Files, hashes, formatting

export const sha1Of = (buffer) => createHash('sha1').update(buffer).digest('hex');

/** The local date as YYYY-MM-DD (not UTC: the owner is in India, and a run just after midnight should carry that day). */
export const todayLocal = () => new Intl.DateTimeFormat('en-CA').format(new Date());

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export const round = (value, digits) => Number(value.toFixed(digits));

// ---------------------------------------------------------------------------------------------------------------------------------------------
// The A## naming of the production set (docs/website/assets/prompt-pack-n0.md, docs/website/design/film-script.md): A01_owner_front.png, A20b_table7_forearm_down.png,
// A44_clip_t2.mp4. The slot id the site uses is the file stem in lower case: a01_owner_front, a20b_table7_forearm_down, a44_clip_t2.

/** Stills: A, two digits, an optional letter, an underscore, a name, an image extension. */
export const STILL_FILE = /^A\d{2}[a-z]?_.+\.(png|jpg|jpeg|webp)$/i;
/** Clips: A, two digits, an underscore, a name, .mp4. */
export const CLIP_FILE = /^A\d{2}_.+\.mp4$/i;
/** What a slot id may be made of (it becomes part of file names and URLs). */
export const SLOT_ID = /^[a-z0-9][a-z0-9_-]*$/;

/** `A07_owner_state_weighing.png` -> `a07_owner_state_weighing`. */
export const slotIdOf = (fileName) => fileName.replace(/\.[^.]+$/, '').toLowerCase();

/** `a20b_table7_forearm_down` -> `A20b`; null for anything that does not start with an A## id. */
export function assetIdOf(slotId) {
  const match = /^a(\d{2})([a-z]?)_/i.exec(slotId);
  return match ? `A${match[1]}${match[2].toLowerCase()}` : null;
}

export const splitList = (value) =>
  String(value)
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);

/** A token names a slot by its whole id (`a11_plate_empty`) or by its asset number alone (`A11`, `a20b`), in any case. */
export const tokenMatches = (slotId, token) => {
  const wanted = token.trim().toLowerCase();
  return wanted !== '' && (slotId === wanted || slotId.startsWith(`${wanted}_`));
};

/** Writes a file so a half-written one is never left under the real name (write beside it, then rename over it). */
export async function writeFileAtomic(path, data) {
  await mkdir(dirname(path), { recursive: true });
  const temp = `${path}.${process.pid}.tmp`;
  try {
    await writeFile(temp, data);
    await rename(temp, path);
  } catch (error) {
    await rm(temp, { force: true });
    throw error;
  }
}

export async function assertFolder(path, what) {
  if (!existsSync(path)) {
    console.error(`${what} folder not found: ${path}\nCreate it and drop the files in, or pass --src <folder> (or set ART_SRC).`);
    process.exit(2);
  }
}

/** Names in a folder, lower-cased lookup -> real name (Windows is case-insensitive, so Owner_1_Calm.PNG still counts). */
export async function listFolder(path) {
  const names = await readdir(path);
  return new Map(names.map((name) => [name.toLowerCase(), name]));
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Clip geometry (pure, so it can be tested without ffmpeg)

const even = (n) => n - (n % 2);

/**
 * The crop of a 9:16 clip that takes the Veo (or any corner) mark out of the picture. It only CROPS: a zoom of `overscan` (0.08 = the kept window is 1/1.08 of the
 * frame, so 7.4% of each side's length is cut in total), then, if the window is larger than 720x1280, a plain downscale (never an upscale). The window is exactly
 * 9:16 with even sides (a multiple of 18 wide and 32 tall) so H.264 4:2:0 accepts it.
 * `anchor` decides where the cut falls: 'top' (default) keeps the top and the horizontal middle, so the whole cut lands on the bottom edge and half of it on
 * each side (the mark is bottom-right, 24 px from the edges in the calibration clip); 'tl' keeps the top-left corner, so the cut lands on the bottom and the right;
 * 'center' is a plain centred zoom (it takes only half as much off the bottom, so it clears less).
 * `markBox` is the corner box, in source pixels from the corner, that must end up outside the window (default 160x80, about three times the 56x39 that was
 * measured in a 1920x1080 clip, because the mark's size in a native 9:16 render is not measured yet). It is cleared when the cut at the bottom is at least as
 * tall as the box or the cut at the right is at least as wide.
 */
export function planCrop(srcWidth, srcHeight, { overscan = 0.08, anchor = 'top', maxWidth = 720, maxHeight = 1280, markBox = { width: 160, height: 80 } } = {}) {
  const zoom = 1 + overscan;
  const baseWidth = srcWidth / srcHeight >= 9 / 16 ? (srcHeight * 9) / 16 : srcWidth;
  const k = Math.max(1, Math.floor(baseWidth / zoom / 18));
  const cropWidth = 18 * k;
  const cropHeight = 32 * k;
  const ax = anchor === 'tl' ? 0 : anchor === 'tr' ? 1 : 0.5;
  const ay = anchor === 'center' ? 0.5 : 0;
  const x = even(Math.round((srcWidth - cropWidth) * ax));
  const y = even(Math.round((srcHeight - cropHeight) * ay));
  let outWidth = cropWidth;
  let outHeight = cropHeight;
  if (cropWidth > maxWidth || cropHeight > maxHeight) {
    const fit = Math.max(1, Math.floor(Math.min(maxWidth / 18, maxHeight / 32)));
    outWidth = 18 * fit;
    outHeight = 32 * fit;
  }
  const cut = { left: x, right: srcWidth - cropWidth - x, top: y, bottom: srcHeight - cropHeight - y };
  const cleared = cut.bottom >= markBox.height || cut.right >= markBox.width;
  const need = markBox.height * (anchor === 'center' ? 2 : 1);
  const suggestedOverscan = cleared ? null : Math.ceil((need / Math.max(1, srcHeight - need) + 0.01) * 100) / 100;
  return {
    overscan,
    anchor,
    window: { x, y, width: cropWidth, height: cropHeight },
    output: { width: outWidth, height: outHeight, scaled: outWidth !== cropWidth },
    cutPx: cut,
    cutPct: { right: round((100 * cut.right) / srcWidth, 1), bottom: round((100 * cut.bottom) / srcHeight, 1) },
    markBox,
    markCleared: cleared,
    suggestedOverscan,
  };
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// The manifest: public/site/art/manifest.json. src/site/art/manifest.ts reads it (and falls back to an empty one when it is missing).

export function emptyManifest() {
  return { version: 1, generatedAt: null, base: ART_BASE, slots: {}, clips: {} };
}

/** Reads the manifest from `outDir`. A missing file is an empty manifest; an unreadable one is kept aside (never overwritten silently) and replaced by an empty one. */
export async function readManifest(outDir) {
  const file = join(outDir, 'manifest.json');
  let text;
  try {
    text = await readFile(file, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return emptyManifest();
    throw error;
  }
  try {
    const data = JSON.parse(text.replace(/^﻿/, ''));
    if (data && typeof data === 'object' && data.version === 1) return { ...emptyManifest(), ...data, slots: data.slots ?? {}, clips: data.clips ?? {} };
  } catch {
    /* falls through to the backup below */
  }
  const backup = join(outDir, `manifest.broken-${Date.now()}.json`);
  await rename(file, backup);
  console.warn(`WARNING: ${file} could not be read; it was kept as ${backup} and a new manifest was started.`);
  return emptyManifest();
}

/** Read-modify-write of the manifest: `change(manifest)` edits it in place; keys are written sorted so a re-run does not shuffle the diff. */
export async function updateManifest(outDir, change) {
  const manifest = await readManifest(outDir);
  change(manifest);
  const sorted = (object) => Object.fromEntries(Object.entries(object).sort(([a], [b]) => a.localeCompare(b)));
  manifest.slots = sorted(manifest.slots);
  manifest.clips = sorted(manifest.clips);
  manifest.generatedAt = new Date().toISOString();
  manifest.base = ART_BASE;
  await writeFileAtomic(join(outDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  return manifest;
}

/** Deletes files in `dir` that match `pattern` and are not in `keep` (the leftovers of an earlier run with other sizes). */
export async function removeStale(dir, pattern, keep) {
  let names;
  try {
    names = await readdir(dir);
  } catch {
    return [];
  }
  const removed = names.filter((name) => pattern.test(name) && !keep.has(name));
  await Promise.all(removed.map((name) => rm(join(dir, name), { force: true })));
  return removed;
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// The licence and provenance register: docs/website/assets/licence-register.md (a ledger, append-only; one row per ingested file and version).

const REGISTER_TITLE = `# Licence and provenance register (website v2 art)

Every still or clip that enters \`public/site/art/\` is listed here, one row per file and per version (a replaced file adds a new row; nothing is edited or removed).
The source files themselves are never committed: they stay in the owner's folder outside git. The AI credit line on the site ("AI-generated / illustrative") is the
on-page side of this ledger. A hand-filled register (the table in section (e) of \`prompt-pack-n0.md\`: tool as shown, plan, prompt id, seed, visible mark) can sit
above the section below; the ingest scripts (\`scripts/art/\`, see \`art-pipeline.md\`) only ever add rows to that one section.
`;

const INGEST_HEADING = '## Ingest log (written by scripts/art)';
const INGEST_INTRO = 'One row per file the scripts processed. The sha1 is of the source file exactly as it was ingested.';
const INGEST_TABLE = ['| slot | source file | sha1 | tool | date | rights note |', '|---|---|---|---|---|---|'];
const INGEST_SECTION = [INGEST_HEADING, '', INGEST_INTRO, '', ...INGEST_TABLE, ''];

const cell = (value) => String(value).replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();

/**
 * Appends rows `{ slot, file, sha1, tool }` to the "Ingest log" section of the register, creating the file (with its header) or the section if missing, and
 * inserting after the section's last table row so anything the owner or I wrote around it stays where it is. A slot + file + sha1 already in it is not added twice.
 */
export async function appendRegister(registerPath, rows) {
  if (rows.length === 0) return { added: 0, skipped: 0 };
  await mkdir(dirname(registerPath), { recursive: true });
  let text = existsSync(registerPath) ? await readFile(registerPath, 'utf8') : `${REGISTER_TITLE}\n${INGEST_SECTION.join('\n')}`;
  const lines = text.split('\n');
  let start = lines.findIndex((line) => line.trim() === INGEST_HEADING);
  if (start < 0) {
    while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
    lines.push('', ...INGEST_SECTION);
    start = lines.findIndex((line) => line.trim() === INGEST_HEADING);
  }
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (/^#{1,6}\s/.test(lines[i])) {
      end = i;
      break;
    }
  }
  let last = -1;
  for (let i = start + 1; i < end; i++) if (lines[i].startsWith('|')) last = i;
  if (last < 0) {
    // The section lost its table: put the header back right under the heading.
    lines.splice(start + 1, 0, '', ...INGEST_TABLE);
    last = start + 1 + INGEST_TABLE.length;
  }
  text = lines.join('\n');

  const date = todayLocal();
  const fresh = [];
  let skipped = 0;
  for (const row of rows) {
    const key = `| ${cell(row.slot)} | ${cell(row.file)} | ${row.sha1} |`;
    if (text.includes(key) || fresh.some((line) => line.startsWith(key))) {
      skipped += 1;
      continue;
    }
    fresh.push(`${key} ${cell(row.tool)} | ${date} | ${RIGHTS_NOTE} |`);
  }
  lines.splice(last + 1, 0, ...fresh);
  let out = lines.join('\n');
  if (!out.endsWith('\n')) out += '\n';
  await writeFile(registerPath, out);
  return { added: fresh.length, skipped };
}

/** The register used by a run: the real one for the real output folder; a file inside `--out` when a test points the output elsewhere (so a test never edits the docs). */
export function registerPathFor(values, outDir) {
  if (values['no-register']) return null;
  if (values.register) return resolve(values.register);
  return resolve(outDir) === resolve(DEFAULT_OUT) ? DEFAULT_REGISTER : join(outDir, 'licence-register.md');
}
