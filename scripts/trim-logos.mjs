// Trims the empty (transparent) margins off the customers' logos, so a logo that was exported on a big canvas is drawn as large as the logo itself, not as large as its margin
// (Gita's logo is a 450 x 800 file whose badge fills 78 percent of the width and 37 percent of the height: on the menu it was a speck).
//   node scripts/trim-logos.mjs            dry run: prints each logo's size before and after, changes nothing
//   node scripts/trim-logos.mjs --apply    backs the originals up to onboarding/backups/logos/, then replaces them
// Only the empty margin goes: no visible pixel is cropped, scaled or recoloured (a small even margin of 4 percent is put back so the logo does not touch its plate). The logo file keeps
// its name (<restaurantId>/brand/logo.webp), its 640 px copy (logo.w640.webp, src/lib/media/thumb.ts) is made again from the trimmed picture, and the restaurant's logo address gets a new
// ?v= (a hash of the new picture) so every phone fetches the new file. When a backup of the original exists the trimming starts again from it (so a setting can be changed and run again). A logo that is already tight (trimming would leave more than 85 percent of the file's area, the margin put back included) is left alone. Idempotent.
// Needs `sharp` (a dev dependency) and the service role key in .env.local (never printed).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createClient } from '@supabase/supabase-js';

const sharp = createRequire(import.meta.url)('sharp');
const apply = process.argv.includes('--apply');
const KEEP_ABOVE = 0.85;
/** Pixels fainter than this (of 255) are margin: some exports leave a hairline of near-nothing above the artwork. */
const VISIBLE_ALPHA = 60;
const MARGIN = 0.04;
const THUMB_WIDTH = 640;
const PUBLIC = /^(https:\/\/[^/]+\/storage\/v1\/object\/public\/media\/)([^?#]+)(\?[^#]*)?$/;

const env = {};
for (const file of ['.env', '.env.local']) {
  if (!fs.existsSync(file)) continue;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z_]\w*)=(.*)$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const bucket = db.storage.from('media');

/** The box of the pixels that are not (nearly) transparent. */
async function visibleBox(buffer) {
  const { data, info } = await sharp(buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let left = info.width, top = info.height, right = -1, bottom = -1;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      if (data[(y * info.width + x) * 4 + 3] > VISIBLE_ALPHA) {
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }
  }
  return right < 0 ? null : { left, top, width: right - left + 1, height: bottom - top + 1, canvasWidth: info.width, canvasHeight: info.height };
}

const { data: restaurants, error } = await db.from('restaurants').select('id, slug, name, logo_url').not('logo_url', 'is', null).order('created_at');
if (error) throw error;

const backupDir = path.join('onboarding', 'backups', 'logos');
let changed = 0;
for (const r of restaurants) {
  const match = PUBLIC.exec(r.logo_url);
  if (!match || !/\/brand\/logo\.webp$/.test(match[2])) {
    console.log(`${r.slug.padEnd(30)} skipped (not a brand/logo.webp file: ${r.logo_url.slice(0, 60)})`);
    continue;
  }
  const [, base, objectPath] = match;
  const backup = path.join(backupDir, `${r.slug}.webp`);
  let original;
  if (fs.existsSync(backup)) original = fs.readFileSync(backup);
  else {
    const res = await fetch(`${base}${objectPath}`);
    if (!res.ok) {
      console.log(`${r.slug.padEnd(30)} skipped (could not download: ${res.status})`);
      continue;
    }
    original = Buffer.from(await res.arrayBuffer());
  }
  const box = await visibleBox(original);
  if (!box) {
    console.log(`${r.slug.padEnd(30)} skipped (the picture is fully transparent)`);
    continue;
  }
  const pad = Math.round(Math.max(box.width, box.height) * MARGIN);
  const outW = box.width + 2 * pad;
  const outH = box.height + 2 * pad;
  const tight = (outW * outH) / (box.canvasWidth * box.canvasHeight) > KEEP_ABOVE;
  console.log(`${r.slug.padEnd(30)} ${box.canvasWidth}x${box.canvasHeight} (visible ${Math.round((box.width / box.canvasWidth) * 100)}% x ${Math.round((box.height / box.canvasHeight) * 100)}%) -> ${tight ? 'already tight, left alone' : `${outW}x${outH}`}`);
  if (tight || !apply) continue;

  const clear = { r: 0, g: 0, b: 0, alpha: 0 };
  const trimmed = await sharp(original)
    .ensureAlpha()
    .extract({ left: box.left, top: box.top, width: box.width, height: box.height })
    .extend({ top: pad, bottom: pad, left: pad, right: pad, background: clear })
    .webp({ quality: 92, alphaQuality: 100 })
    .toBuffer();
  const small = await sharp(trimmed).resize({ width: THUMB_WIDTH, withoutEnlargement: true }).webp({ quality: 85, alphaQuality: 100 }).toBuffer();

  fs.mkdirSync(backupDir, { recursive: true });
  if (!fs.existsSync(backup)) fs.writeFileSync(backup, original);
  const thumbPath = objectPath.replace(/\.webp$/, `.w${THUMB_WIDTH}.webp`);
  for (const [file, body] of [[objectPath, trimmed], [thumbPath, small]]) {
    const up = await bucket.upload(file, body, { contentType: 'image/webp', cacheControl: '31536000', upsert: true });
    if (up.error) throw new Error(`${r.slug}: ${up.error.message}`);
  }
  const update = await db.from('restaurants').update({ logo_url: `${base}${objectPath}?v=trim-${crypto.createHash('sha1').update(trimmed).digest('hex').slice(0, 8)}` }).eq('id', r.id);
  if (update.error) throw new Error(`${r.slug}: ${update.error.message}`);
  changed++;
}
console.log(apply ? `\n${changed} logos trimmed. Originals are in ${backupDir}.` : '\nDry run: nothing was changed. Run again with --apply to do it.');
