// Generates every brand image the app uses from the three originals in brand/source/ (4000x4000 PNGs from the logo designer):
//   restonu-logo.png       full logo, transparent (black wordmark)   -> public/brand/restonu-logo.png       for light surfaces
//                                                                     -> public/brand/restonu-logo-dark.png  the black turned cream, for dark surfaces
//   restonu-icon.png       icon only, transparent                     -> public/brand/restonu-icon.png       loader, collapsed navigation
//   restonu-logo-christmas.png  seasonal full logo, transparent       -> public/brand/restonu-logo-christmas.png / -dark.png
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

/** The supplied Christmas master uses the regular cream wordmark. Make that wordmark readable on light surfaces without recolouring the orange mark or its cream cloche. */
async function christmasOnLight(buffer) {
  const { data, info } = await sharp(buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const centerX = info.width * 0.573;
  const centerY = info.height * 0.54;
  const radiusX = info.width * 0.105;
  const radiusY = info.height * 0.28;
  for (let y = 0; y < info.height; y += 1) {
    for (let x = 0; x < info.width; x += 1) {
      const i = (y * info.width + x) * 4;
      const alpha = data[i + 3];
      const warmCream = data[i] > 220 && data[i + 1] > 210 && data[i + 2] > 195 && data[i] - data[i + 2] > 10 && data[i] - data[i + 1] < 35;
      const tagline = x >= info.width * 0.29 && x <= info.width * 0.71 && y >= info.height * 0.72 && y <= info.height * 0.82 && data[i] > 180 && data[i + 1] > 180 && data[i + 2] > 180;
      const wordmarkBand = y >= info.height * 0.32 && y <= info.height * 0.82;
      const inCloche = ((x - centerX) / radiusX) ** 2 + ((y - centerY) / radiusY) ** 2 < 1;
      if (alpha > 0 && ((warmCream && wordmarkBand && !inCloche) || tagline)) {
        data[i] = 0x0f; data[i + 1] = 0x10; data[i + 2] = 0x12;
      }
    }
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}

/** Drop only near-invisible edge noise from generated seasonal cutouts; real anti-aliased artwork remains untouched. */
async function clearLowAlpha(buffer, minimum = 8) {
  const { data, info } = await sharp(buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < minimum) data[i] = 0;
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

// The seasonal logo follows the same deterministic light/dark treatment. Its artwork is supplied as a cleaned transparent master;
// the generator only trims, resizes and recolours the dark wordmark, so the campaign automatically returns to the regular pair after
// the date window in src/components/brand/brand.ts closes.
const christmasLogo = await trimmed('restonu-logo-christmas.png', 24);
const christmasClean = await clearLowAlpha(christmasLogo.buffer);
const christmasLightResized = await sharp(await christmasOnLight(christmasClean)).resize({ width: 1200 }).png().toBuffer();
const christmasLogoLight = await png(sharp(await clearLowAlpha(christmasLightResized))).toBuffer();
const christmasLogoMeta = await sharp(christmasLogoLight).metadata();
write(path.join(PUBLIC_BRAND, 'restonu-logo-christmas.png'), christmasLogoLight);
const christmasDarkResized = await sharp(christmasClean).resize({ width: 1200 }).png().toBuffer();
write(
  path.join(PUBLIC_BRAND, 'restonu-logo-christmas-dark.png'),
  await png(sharp(await clearLowAlpha(await onDark(christmasDarkResized)))).toBuffer(),
);

// 2. The icon (steam above, circle with the cloche below; the circle is the widest part, so its diameter is the icon's width).
const icon = await trimmed('restonu-icon.png', 16);
const iconFile = await png(sharp(icon.buffer).resize({ height: 640 })).toBuffer();
const iconMeta = await sharp(iconFile).metadata();
write(path.join(PUBLIC_BRAND, 'restonu-icon.png'), iconFile);

// 2b. The loader's two layers, cut from the icon itself (nothing is redrawn): the STEAM (orange, above the circle) and the CLOCHE (the cream dome,
// dot and base inside it). Both are saved as white-on-transparent so the app can colour them with a theme token through a CSS mask. The loader
// draws its own orange disc (the Material 3 loading indicator's container), so the circle is not part of either layer.
//   steam: on a canvas whose centre is the circle's centre, so it is placed by centring it on the disc, at the disc's scale.
//   cloche: cropped tight; the app places it at the disc's centre, offset as in the artwork.
const raw = await sharp(icon.buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const cw = raw.info.width, ch = raw.info.height, MARGIN = 16;
const radius = icon.inner.width / 2;
const cx = MARGIN + radius, cy = ch - MARGIN - radius;
const steamPx = Buffer.alloc(cw * ch * 4), clochePx = Buffer.alloc(cw * ch * 4);
const ORANGE_G = 0x76, CREAM_G = 0xf7;
for (let y = 0; y < ch; y++) {
  for (let x = 0; x < cw; x++) {
    const i = (y * cw + x) * 4;
    const alpha = raw.data[i + 3];
    if (!alpha) continue;
    if (y < cy - radius + 1) {
      // above the circle: steam, kept exactly as drawn
      steamPx[i] = steamPx[i + 1] = steamPx[i + 2] = 255; steamPx[i + 3] = alpha;
    } else if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < radius - 1.5) {
      // inside the circle: how much of this pixel is cream rather than orange (the green channel tells them apart)
      const cream = Math.max(0, Math.min(1, (raw.data[i + 1] - ORANGE_G) / (CREAM_G - ORANGE_G)));
      clochePx[i] = clochePx[i + 1] = clochePx[i + 2] = 255; clochePx[i + 3] = Math.round(cream * alpha);
    }
  }
}
const steamFull = await sharp(steamPx, { raw: { width: cw, height: ch, channels: 4 } }).png().toBuffer();
// the canvas is made symmetric about the circle's centre: the part below the circle is empty
const steamCanvas = await sharp({ create: { width: cw, height: 2 * Math.round(cy), channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([{ input: steamFull, left: 0, top: 0 }]).png().toBuffer();
const steamOut = await png(sharp(steamCanvas).resize({ width: 256 })).toBuffer();
const steamMeta = await sharp(steamOut).metadata();
// (not written as a file: the loader needs these at its very first paint, so they are embedded in the page as data URIs, see below)
const clocheFull = await sharp(clochePx, { raw: { width: cw, height: ch, channels: 4 } }).png().toBuffer();
const clocheTrim = await sharp(clocheFull).trim({ threshold: 1 }).toBuffer({ resolveWithObject: true });
// where the cloche's own centre is, relative to the circle's centre, in circle diameters (trim's offsets are negative)
const clocheLeft = -(clocheTrim.info.trimOffsetLeft ?? 0), clocheTop = -(clocheTrim.info.trimOffsetTop ?? 0);
const clocheCentre = { x: (clocheLeft + clocheTrim.info.width / 2 - cx) / (2 * radius), y: (clocheTop + clocheTrim.info.height / 2 - cy) / (2 * radius) };
const clocheOut = await png(sharp(clocheTrim.data).resize({ width: 192 })).toBuffer();
const clocheMeta = await sharp(clocheOut).metadata();
const glyph = {
  steam: { src: 'data:image/png;base64,' + steamOut.toString('base64'), width: steamMeta.width, height: steamMeta.height, widthInDiscs: cw / (2 * radius) },
  cloche: { src: 'data:image/png;base64,' + clocheOut.toString('base64'), width: clocheMeta.width, height: clocheMeta.height, widthInDiscs: clocheTrim.info.width / (2 * radius), centre: clocheCentre },
};
fs.writeFileSync(
  path.join(ROOT, 'src/components/brand/glyph.generated.ts'),
  [
    '// GENERATED by scripts/gen-brand-assets.mjs from brand/source/restonu-icon.png. Do not edit by hand.',
    "// The loader's two layers and where they sit, in units of the loader disc's diameter (the disc is the icon's circle).",
    'export const GLYPH = ' + JSON.stringify(glyph, null, 2) + ' as const;',
    '',
  ].join('\n'),
);
console.log('glyph layers embedded:', steamOut.length + clocheOut.length, 'bytes of PNG');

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

console.log(
  `\nlogo ${logoMeta.width}x${logoMeta.height} (aspect ${(logoMeta.width / logoMeta.height).toFixed(4)}), ` +
    `christmas ${christmasLogoMeta.width}x${christmasLogoMeta.height} (aspect ${(christmasLogoMeta.width / christmasLogoMeta.height).toFixed(4)}), ` +
    `icon ${iconMeta.width}x${iconMeta.height} (aspect ${(iconMeta.width / iconMeta.height).toFixed(4)})`,
);
