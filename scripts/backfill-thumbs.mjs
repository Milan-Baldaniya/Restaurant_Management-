// Speed program, G3: gives every picture that is already in the `media` bucket the smaller file of the same picture that new uploads get at upload time
// (rule and names: src/lib/media/thumb.ts; `<restaurantId>/dishes/<name>.webp` -> `<name>.w480.webp`, `<restaurantId>/logo/<name>.webp` -> `<name>.w640.webp`).
//
//   node --experimental-strip-types --no-warnings scripts/backfill-thumbs.mjs --dry-run        list what would be made, write nothing to storage
//   node --experimental-strip-types --no-warnings scripts/backfill-thumbs.mjs                  make them
//   options: --concurrency 4   --report docs/perf/plans/thumb-coverage.json   --prefix <restaurantId>   only that restaurant's folder
//
// Safe by construction: it only ever ADDS objects. A derivative is uploaded with `upsert: false` (a second run, or a derivative that appeared meanwhile, is "already there"
// and counts as skipped), nothing is overwritten, nothing is deleted, no database row is touched (the guest menu finds the derivative by its name, `thumbOf`). Idempotent.
// The resize is proportional (width fixed, height follows, never a crop, never enlarged), EXIF orientation is applied, WebP quality 80, the alpha of a library picture is kept.
// The service role key is read from .env / .env.local and is never printed. Needs `sharp` (a dev dependency).
//
// Report (docs/perf/plans/thumb-coverage.json; a dry run writes thumb-coverage-dry-run.json): originals seen, derivatives created, skipped (with the reason), failed, bytes
// before and after, one line per derivative with both sizes, and how many of the database's picture addresses (menu_items.image_url, restaurants.logo_url) end up with one.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createClient } from '@supabase/supabase-js';
import { isThumbPath, thumbOf, thumbPathOf } from '../src/lib/media/thumb.ts';

const sharp = createRequire(import.meta.url)('sharp');
const ROOT = new URL('../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const BUCKET = 'media';
const QUALITY = 80;
const ALPHA_QUALITY = 90;

// ── Options ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const value = (name, fallback) => {
  const at = args.indexOf(name);
  return at >= 0 && args[at + 1] && !args[at + 1].startsWith('--') ? args[at + 1] : fallback;
};
const DRY = flag('--dry-run');
const CONCURRENCY = Math.max(1, Math.min(8, Number(value('--concurrency', '4')) || 4));
const PREFIX = value('--prefix', '');
const REPORT = path.resolve(ROOT, value('--report', DRY ? 'docs/perf/plans/thumb-coverage-dry-run.json' : 'docs/perf/plans/thumb-coverage.json'));
const unknown = args.filter((a, i) => a.startsWith('--') && !['--dry-run', '--concurrency', '--report', '--prefix'].includes(a) && !(i > 0 && ['--concurrency', '--report', '--prefix'].includes(args[i - 1])));
if (unknown.length) {
  console.error(`unknown option ${unknown[0]} (usage: backfill-thumbs.mjs [--dry-run] [--concurrency 4] [--report file] [--prefix restaurantId])`);
  process.exit(2);
}

const env = { ...process.env };
for (const file of ['.env', '.env.local']) {
  const full = path.join(ROOT, file);
  if (!fs.existsSync(full)) continue;
  for (const line of fs.readFileSync(full, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z_]\w*)=(.*)$/);
    if (match && env[match[1]] === undefined) env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
  }
}
if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY (see .env and .env.local).');
  process.exit(2);
}
const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const media = () => db.storage.from(BUCKET);

// ── Listing: the Storage API lists one folder at a time, so walk the tree ─────────────────────────────────────────────────────
async function walk(prefix, out) {
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await media().list(prefix, { limit: 1000, offset, sortBy: { column: 'name', order: 'asc' } });
    if (error) throw new Error(`list ${prefix || '/'}: ${error.message}`);
    for (const entry of data) {
      const full = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.id === null || entry.metadata == null) await walk(full, out); // a folder
      else out.push({ path: full, size: Number(entry.metadata.size ?? 0), mime: entry.metadata.mimetype ?? null });
    }
    if (data.length < 1000) break;
  }
  return out;
}

// ── One derivative ──────────────────────────────────────────────────────────────────────────────────────────────────────────
async function makeDerivative(original, rule) {
  const { data, error } = await media().download(original.path);
  if (error || !data) throw new Error(`download: ${error?.message ?? 'no data'}`);
  const input = Buffer.from(await data.arrayBuffer());
  const before = await sharp(input, { failOn: 'none' }).metadata();
  if (!before.width || !before.height) throw new Error('not a readable picture');
  const output = await sharp(input, { failOn: 'none' })
    .rotate() // EXIF orientation applied (and the tag dropped), so the small file is upright whatever the original's metadata says
    .resize({ width: rule.width, withoutEnlargement: true })
    .webp({ quality: QUALITY, alphaQuality: ALPHA_QUALITY, effort: 5, smartSubsample: true })
    .toBuffer({ resolveWithObject: true });
  return { buffer: output.data, before, after: output.info };
}

const isDuplicate = (error) => Boolean(error) && (String(error.statusCode ?? '') === '409' || /already exists|duplicate/i.test(`${error.message ?? ''} ${error.error ?? ''}`));

// ── The run ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const started = Date.now();
console.log(`${DRY ? 'DRY RUN: nothing is written to storage. ' : ''}Listing the ${BUCKET} bucket${PREFIX ? ` under ${PREFIX}` : ''} ...`);
const objects = await walk(PREFIX, []);
const existing = new Set(objects.map((o) => o.path));

const skipped = { 'not-in-a-picture-folder': 0, 'is-a-derivative': 0, 'unsupported-name': 0, 'already-has-derivative': 0, 'appeared-meanwhile': 0 };
const queue = [];
let originals = 0;
for (const object of objects) {
  if (isThumbPath(object.path)) {
    skipped['is-a-derivative'] += 1;
    continue;
  }
  const rule = thumbPathOf(object.path);
  if (!rule) {
    skipped[/^[^/]+\/(dishes|library|logo|brand)\//i.test(object.path) ? 'unsupported-name' : 'not-in-a-picture-folder'] += 1;
    continue;
  }
  originals += 1;
  if (existing.has(rule.path)) {
    skipped['already-has-derivative'] += 1;
    continue;
  }
  queue.push({ object, rule });
}
console.log(`${objects.length} objects, ${originals} original pictures, ${queue.length} without a derivative.`);

const created = [];
const failed = [];
let next = 0;
async function worker() {
  for (;;) {
    const job = queue[next++];
    if (!job) return;
    const { object, rule } = job;
    if (DRY) {
      created.push({ original: object.path, derivative: rule.path, bytesBefore: object.size, bytesAfter: null, widthBefore: null, widthAfter: rule.width, dry: true });
      continue;
    }
    try {
      const made = await makeDerivative(object, rule);
      const { error } = await media().upload(rule.path, made.buffer, { contentType: 'image/webp', cacheControl: '31536000', upsert: false });
      if (isDuplicate(error)) {
        skipped['appeared-meanwhile'] += 1;
        continue;
      }
      if (error) throw new Error(`upload: ${error.message}`);
      created.push({
        original: object.path,
        derivative: rule.path,
        bytesBefore: object.size,
        bytesAfter: made.buffer.length,
        widthBefore: made.before.width,
        heightBefore: made.before.height,
        widthAfter: made.after.width,
        heightAfter: made.after.height,
        // Proportional: the small file's height is the original's height scaled by the same factor (within the rounding of a pixel).
        aspectDriftPx: Math.abs(made.after.height - (made.before.height * made.after.width) / made.before.width),
      });
      existing.add(rule.path);
      console.log(`  ${object.path.replace(/^[^/]+\//, '<id>/').padEnd(64)} ${(object.size / 1024).toFixed(1).padStart(7)} KB -> ${(made.buffer.length / 1024).toFixed(1).padStart(6)} KB  (${made.before.width}x${made.before.height} -> ${made.after.width}x${made.after.height})`);
    } catch (error) {
      failed.push({ original: object.path, reason: String(error.message ?? error).slice(0, 200), bytes: object.size });
      console.log(`  FAILED ${object.path.replace(/^[^/]+\//, '<id>/')}: ${String(error.message ?? error).slice(0, 120)}`);
    }
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));

// ── Coverage of what the database points at ──────────────────────────────────────────────────────────────────────────────────
const MEDIA_URL = /\/storage\/v1\/object\/public\/media\/([^?#]+)/i;
async function coverage(table, column) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from(table).select(column).not(column, 'is', null).range(from, from + 999);
    if (error) return { error: `${table}.${column}: ${error.message}` };
    rows.push(...data.map((r) => r[column]).filter((u) => typeof u === 'string' && u !== ''));
    if (data.length < 1000) break;
  }
  const wouldHave = new Set([...existing, ...created.filter((c) => c.dry).map((c) => c.derivative)]);
  const out = { addresses: rows.length, matchTheStoragePattern: 0, derivativeNow: 0, derivativeAfterThisRun: 0, missingAfterThisRun: [], otherAddresses: {} };
  for (const url of rows) {
    const found = thumbOf(url) ? MEDIA_URL.exec(url) : null;
    if (!found) {
      let host = 'unparsed';
      try {
        host = url.startsWith('/') ? 'in-app path' : new URL(url).host;
      } catch {}
      out.otherAddresses[host] = (out.otherAddresses[host] ?? 0) + 1;
      continue;
    }
    out.matchTheStoragePattern += 1;
    const rule = thumbPathOf(decodeURIComponent(found[1]));
    const wasThere = rule && objects.some((o) => o.path === rule.path);
    if (wasThere) out.derivativeNow += 1;
    if (rule && wouldHave.has(rule.path)) out.derivativeAfterThisRun += 1;
    else out.missingAfterThisRun.push(decodeURIComponent(found[1]).replace(/^[^/]+\//, '<id>/'));
  }
  return out;
}
const database = { menu_items_image_url: await coverage('menu_items', 'image_url'), restaurants_logo_url: await coverage('restaurants', 'logo_url') };

// ── Report ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const sum = (list, key) => list.reduce((total, item) => total + (item[key] ?? 0), 0);
const real = created.filter((c) => !c.dry);
const report = {
  generatedAt: new Date().toISOString(),
  mode: DRY ? 'dry-run (nothing written)' : 'applied',
  bucket: BUCKET,
  prefix: PREFIX || null,
  concurrency: CONCURRENCY,
  objectsInBucket: objects.length,
  originals,
  derivativesCreated: DRY ? 0 : real.length,
  derivativesToCreate: DRY ? created.length : 0,
  skipped: { total: Object.values(skipped).reduce((a, b) => a + b, 0), ...skipped },
  failed: failed.length,
  failures: failed,
  bytes: DRY
    ? { originalsWithoutDerivative: sum(created, 'bytesBefore') }
    : { before: sum(real, 'bytesBefore'), after: sum(real, 'bytesAfter'), saved: sum(real, 'bytesBefore') - sum(real, 'bytesAfter'), shareOfBefore: sum(real, 'bytesBefore') ? Number((sum(real, 'bytesAfter') / sum(real, 'bytesBefore')).toFixed(3)) : null },
  maxAspectDriftPx: real.length ? Number(Math.max(...real.map((c) => c.aspectDriftPx)).toFixed(3)) : null,
  database,
  items: created,
  seconds: Number(((Date.now() - started) / 1000).toFixed(1)),
};
fs.mkdirSync(path.dirname(REPORT), { recursive: true });
fs.writeFileSync(REPORT, `${JSON.stringify(report, null, 2)}\n`);
console.log(
  `\n${DRY ? 'Would create' : 'Created'} ${DRY ? created.length : real.length} derivative(s); skipped ${report.skipped.total}; failed ${failed.length}.` +
    (DRY ? '' : ` Bytes ${report.bytes.before} -> ${report.bytes.after} (${((1 - (report.bytes.after || 0) / (report.bytes.before || 1)) * 100).toFixed(0)} percent smaller).`),
);
console.log(`Report: ${path.relative(ROOT, REPORT)}`);
process.exitCode = failed.length ? 1 : 0;
