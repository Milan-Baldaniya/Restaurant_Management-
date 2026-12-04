// Generates every brand image the app uses from the three originals in brand/source/ (4000x4000 PNGs from the logo designer):
//   restonu-logo.png       full logo, transparent (black wordmark)   -> public/brand/restonu-logo.png       for light surfaces
//                                                                     -> public/brand/restonu-logo-dark.png  the black turned cream, for dark surfaces
//   restonu-icon.png       icon only, transparent                     -> public/brand/restonu-icon.png       loader, collapsed navigation
//                                                                     -> src/app/icon.png (512, tab and Android), src/app/apple-icon.png (180, on cream), src/app/favicon.ico (16/32/48)
// Run: node scripts/gen-brand-assets.mjs   (re-run whenever an original in brand/source/ changes). Nothing is redrawn: the images are
// only cropped, resized and, for the dark variant, the wordmark's black is replaced by the logo's own cream.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const SRC = path.join(ROOT, 'brand/source');
const PUBLIC_BRAND = path.join(ROOT, 'public/brand');
const APP = path.join(ROOT, 'src/app');
// The logo's own colours (sampled from the originals): the cream of the cloche and of the on-cream version.
const CREAM = { r: 0xfd, g: 0xf7, b: 0xec };

const png = (image) => image.png({ compressionLevel: 9, palette: true, quality: 95, effort: 10 });

/** Crops the transparent margin away, then adds a small even margin back so anti-aliased edges are never clipped. */
async function trimmed(file, margin) {
  const { data, info } = await sharp(path.join(SRC, file)).ensureAlpha().trim({ threshold: 1 }).toBuffer({ resolveWithObject: true });
  const out = await sharp(data).extend({ top: margin, bottom: margin, left: margin, right: margin, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  return { buffer: out, width: info.width + 2 * margin, height: info.height + 2 * margin, inner: { width: info.width, height: info.height } };
}

/** Every dark pixel (the black wordmark and tagline) becomes cream; alpha is kept, so the edges stay smooth. */
async function onDark(buffer) {
  const { data, info } = await sharp(buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] > 0 && Math.max(data[i], data[i + 1], data[i + 2]) < 96) {
      data[i] = CREAM.r; data[i + 1] = CREAM.g; data[i + 2] = CREAM.b;
    }
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}

/** An .ico holding PNG images (every current browser reads that form). */
function ico(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(images.length, 4);
  let offset = 6 + 16 * images.length;
  const entries = images.map(({ size, buffer }) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0); entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt8(0, 2); entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4); entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(buffer.length, 8); entry.writeUInt32LE(offset, 12);
    offset += buffer.length;
    return entry;
  });
  return Buffer.concat([header, ...entries, ...images.map((i) => i.buffer)]);
}

const write = (file, buffer) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, buffer);
  console.log(`${path.relative(ROOT, file).padEnd(34)} ${(buffer.length / 1024).toFixed(1)} KB`);
};

// 1. The full logo.
const logo = await trimmed('restonu-logo.png', 24);
const logoLight = await png(sharp(logo.buffer).resize({ width: 1200 })).toBuffer();
const logoMeta = await sharp(logoLight).metadata();
write(path.join(PUBLIC_BRAND, 'restonu-logo.png'), logoLight);
write(path.join(PUBLIC_BRAND, 'restonu-logo-dark.png'), await png(sharp(await onDark(await sharp(logo.buffer).resize({ width: 1200 }).png().toBuffer()))).toBuffer());

// 2. The icon (steam above, circle with the cloche below; the circle is the widest part, so its diameter is the icon's width).
const icon = await trimmed('restonu-icon.png', 16);
const iconFile = await png(sharp(icon.buffer).resize({ height: 640 })).toBuffer();
const iconMeta = await sharp(iconFile).metadata();
write(path.join(PUBLIC_BRAND, 'restonu-icon.png'), iconFile);

// 3. Favicons. A square canvas for the full icon (tab, Android), the same on cream for iOS (which fills transparency with black), and the
// circle alone for the tiny sizes where the steam would only be noise.
const square = async (size, fraction, background) => {
  const inner = Math.round(size * fraction);
  const fitted = await sharp(icon.buffer).resize({ height: inner, width: inner, fit: 'inside' }).png().toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background } }).composite([{ input: fitted, gravity: 'centre' }]).png().toBuffer();
};
write(path.join(APP, 'icon.png'), await png(sharp(await square(512, 0.92, { r: 0, g: 0, b: 0, alpha: 0 }))).toBuffer());
write(path.join(APP, 'apple-icon.png'), await png(sharp(await square(180, 0.74, { ...CREAM, alpha: 1 }))).toBuffer());

const circleSide = icon.inner.width;
const circle = await sharp(icon.buffer)
  .extract({ left: 16, top: 16 + icon.inner.height - circleSide, width: circleSide, height: circleSide })
  .extend({ top: 2, bottom: 2, left: 2, right: 2, background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png().toBuffer();
const sizes = [16, 32, 48];
write(path.join(APP, 'favicon.ico'), ico(await Promise.all(sizes.map(async (size) => ({ size, buffer: await sharp(circle).resize({ width: size, height: size }).png().toBuffer() })))));

console.log(`\nlogo ${logoMeta.width}x${logoMeta.height} (aspect ${(logoMeta.width / logoMeta.height).toFixed(4)}), icon ${iconMeta.width}x${iconMeta.height} (aspect ${(iconMeta.width / iconMeta.height).toFixed(4)})`);
