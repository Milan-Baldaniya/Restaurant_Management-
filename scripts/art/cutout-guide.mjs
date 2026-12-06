// Cuts the cartoon guide (M01-M06, docs/website/assets/prompt-pack-mascot.md) out of its flat sand background and writes small webp files with an alpha channel
// to public/site/guide/. The background is one flat colour, so: flood-fill from the picture's border through every pixel close to that colour (anything the fill
// cannot reach, like the white tablet screen, stays), then soften the edge by how far each border pixel is from the background colour.
//
//   node scripts/art/cutout-guide.mjs [--src "C:/Users/MILAN/Downloads/flow test/n0"]
//
// Output: public/site/guide/<slug>-360.webp and -720.webp plus public/site/guide/manifest.json (slug, aspect, widths). Source files stay out of git.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const args = process.argv.slice(2);
const srcDir = args.includes('--src') ? args[args.indexOf('--src') + 1] : 'C:/Users/MILAN/Downloads/flow test/n0';
const outDir = path.resolve('public/site/guide');
fs.mkdirSync(outDir, { recursive: true });

const FILES = {
  front: 'M01_guide_front.png.png',
  wave: 'M02_guide_wave.png.png',
  point: 'M03_guide_point.png.png',
  tablet: 'M04_guide_tablet.png.png',
  thumbs: 'M05_guide_thumbs.png.png',
  phone: 'M06_guide_phone.png.png',
};
const WIDTHS = [360, 720];
const T_FLOOD = 34; // colour distance (sum of channel differences / 3) that still counts as background for the fill
const T_SOFT = 70; // beyond this a border pixel is fully opaque; between the two it is partly transparent

const manifest = {};
for (const [slug, file] of Object.entries(FILES)) {
  const input = path.join(srcDir, file);
  if (!fs.existsSync(input)) {
    console.log(`  ${slug}: missing ${input}`);
    continue;
  }
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  // Background colour: the median of the border pixels.
  const border = [];
  for (let x = 0; x < w; x += 7) border.push(0 * w + x, (h - 1) * w + x);
  for (let y = 0; y < h; y += 7) border.push(y * w, y * w + w - 1);
  const median = (c) => border.map((i) => data[i * 4 + c]).sort((a, b) => a - b)[Math.floor(border.length / 2)];
  const bg = [median(0), median(1), median(2)];
  const dist = (i) => (Math.abs(data[i * 4] - bg[0]) + Math.abs(data[i * 4 + 1] - bg[1]) + Math.abs(data[i * 4 + 2] - bg[2])) / 3;

  const isBg = new Uint8Array(w * h);
  const stack = [];
  const push = (i) => {
    if (!isBg[i] && dist(i) <= T_FLOOD) {
      isBg[i] = 1;
      stack.push(i);
    }
  };
  for (let x = 0; x < w; x++) {
    push(x);
    push((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    push(y * w);
    push(y * w + w - 1);
  }
  while (stack.length) {
    const i = stack.pop();
    const x = i % w;
    if (x > 0) push(i - 1);
    if (x < w - 1) push(i + 1);
    if (i >= w) push(i - w);
    if (i < w * (h - 1)) push(i + w);
  }
  // Alpha: 0 for the background, 255 inside; the pixels that touch the background get a soft value so the dark outline has no light halo.
  const out = Buffer.from(data);
  for (let i = 0; i < w * h; i++) {
    if (isBg[i]) {
      out[i * 4 + 3] = 0;
      continue;
    }
    const x = i % w;
    const nearBg = (x > 0 && isBg[i - 1]) || (x < w - 1 && isBg[i + 1]) || (i >= w && isBg[i - w]) || (i < w * (h - 1) && isBg[i + w]);
    if (nearBg) {
      const d = dist(i);
      out[i * 4 + 3] = Math.round(255 * Math.min(1, Math.max(0.35, (d - T_FLOOD) / (T_SOFT - T_FLOOD))));
    }
  }
  const cut = await sharp(out, { raw: { width: w, height: h, channels: 4 } }).trim({ threshold: 1 }).toBuffer({ resolveWithObject: true });
  // A sticker rim: the figure's alpha grown by RIM px and filled with the page's paper colour, so she reads on the dark Proof band as well as on a tint.
  const RIM = 24;
  const pad = RIM + 4;
  const padded = await sharp(cut.data, { raw: { width: cut.info.width, height: cut.info.height, channels: 4 } })
    .extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
  const pm = await sharp(padded).metadata();
  const alpha = await sharp(padded).extractChannel(3).blur(RIM / 2).threshold(12).blur(1.2).toBuffer();
  const rim = await sharp({ create: { width: pm.width, height: pm.height, channels: 3, background: { r: 255, g: 253, b: 249 } } })
    .joinChannel(alpha)
    .png()
    .toBuffer();
  const sticker = await sharp(rim).composite([{ input: padded }]).raw().toBuffer({ resolveWithObject: true });
  const trimmed = { data: sticker.data, info: sticker.info };
  const tw = trimmed.info.width;
  const th = trimmed.info.height;
  for (const width of WIDTHS) {
    await sharp(trimmed.data, { raw: { width: tw, height: th, channels: 4 } })
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 90, alphaQuality: 95, effort: 5 })
      .toFile(path.join(outDir, `${slug}-${width}.webp`));
  }
  manifest[slug] = { w: tw, h: th, widths: WIDTHS };
  console.log(`  ${slug}: ${w}x${h} -> ${tw}x${th}, bg rgb(${bg.join(',')})`);
}
fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log('done', Object.keys(manifest).length);
