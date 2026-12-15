#!/usr/bin/env node
// Cut the cream studio background from Patel Dosa's existing generated dishes.
// Every distinct storage asset is processed once, then normalized to the same
// transparent 1:1 canvas so the guest cards have a consistent visual scale.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const INPUT_DIR = path.join(ROOT, 'tmp', 'patel-dosa-audit');
const OUTPUT_DIR = path.join(ROOT, 'tmp', 'patel-dosa-transparent');
const FILES = [
  'college-bhel.webp',
  'kachori-bhel.webp',
  'cheese-alupuri.webp',
  'sev-alupuri.webp',
  'schezwan-alupuri.webp',
  'green-chili-pav.webp',
  'masala-dosa.webp',
  'garlic-paper-dosa.webp',
  'cheese-paper-dosa.webp',
  'chocolate-paper-dosa.webp',
  'mysore-dosa.webp',
  'paneer-mysore-dosa.webp',
  'cheese-mysore-dosa.webp',
  'gotalo-dosa.webp',
  'paneer-dosa.webp',
  'palak-paneer-masala-dosa.webp',
];

function luminance(r, g, b) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// The source images use a warm cream background. Keep the black vessel and
// food intact, but let the background flood out from the canvas edges.
function isBackgroundPixel(r, g, b) {
  const light = luminance(r, g, b);
  const redGreen = r - g;
  const greenBlue = g - b;

  // The old threshold treated the golden dosa itself as background. The
  // generated backdrop is a pale, low-chroma cream; the food is much more
  // saturated/orange even when it is light. Keep that food as foreground.
  return (
    // Include the darker warm cast shadow which sits just outside the plate.
    // A neutral dark plate has almost no red/blue separation and therefore
    // still forms a hard flood-fill boundary here.
    light > 70 &&
    r > 70 &&
    g > 60 &&
    b > 50 &&
    redGreen >= 0 &&
    redGreen < 60 &&
    greenBlue >= 0 &&
    greenBlue < 60 &&
    r - b >= 15 &&
    r - b < 100
  );
}

function cutBackground(data, width, height, channels) {
  const visited = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  let head = 0;
  let tail = 0;

  const enqueue = (x, y) => {
    const index = y * width + x;
    if (visited[index]) return;
    const pixel = index * channels;
    if (!isBackgroundPixel(data[pixel], data[pixel + 1], data[pixel + 2])) return;
    visited[index] = 1;
    queue[tail++] = index;
  };

  for (let x = 0; x < width; x += 1) {
    enqueue(x, 0);
    enqueue(x, height - 1);
  }
  for (let y = 1; y < height - 1; y += 1) {
    enqueue(0, y);
    enqueue(width - 1, y);
  }

  while (head < tail) {
    const index = queue[head++];
    const x = index % width;
    const y = Math.floor(index / width);
    if (x > 0) enqueue(x - 1, y);
    if (x + 1 < width) enqueue(x + 1, y);
    if (y > 0) enqueue(x, y - 1);
    if (y + 1 < height) enqueue(x, y + 1);
  }

  const rgba = Buffer.alloc(width * height * 4);
  for (let index = 0; index < width * height; index += 1) {
    const source = index * channels;
    const target = index * 4;
    rgba[target] = data[source];
    rgba[target + 1] = data[source + 1];
    rgba[target + 2] = data[source + 2];
    // Preserve every foreground component. Dosa toppings can be visually
    // separated from the black plate, so a largest-component pass destroys
    // valid food (the bug seen on Garlic/Cheese Paper Dosa).
    rgba[target + 3] = visited[index] ? 0 : 255;
  }
  return rgba;
}

function alphaBounds(rgba, width, height) {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (rgba[(y * width + x) * 4 + 3] <= 8) continue;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }
  if (maxX < 0) throw new Error('Cutout has no visible foreground.');
  return { left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

fs.mkdirSync(OUTPUT_DIR, { recursive: true });
for (const file of FILES) {
  const input = path.join(INPUT_DIR, file);
  if (!fs.existsSync(input)) throw new Error(`Missing source asset: ${input}`);

  const { data, info } = await sharp(input).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const rgba = cutBackground(data, info.width, info.height, info.channels);
  const bounds = alphaBounds(rgba, info.width, info.height);

  const normalized = await sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } })
    .extract(bounds)
    .resize(860, 860, { fit: 'fill' })
    .png({ compressionLevel: 9 })
    .toBuffer();

  // Composite onto an explicitly transparent canvas. Sharp's extend helper
  // can turn an alpha-zero background opaque when the input has RGB pixels
  // under its transparent area, which would create the exact black side
  // borders this pipeline is meant to remove.
  await sharp({
    create: { width: 960, height: 960, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([{ input: normalized, left: 50, top: 50 }])
    .png({ compressionLevel: 9 })
    .toFile(path.join(OUTPUT_DIR, file.replace(/\.webp$/i, '.png')));
}

console.log(JSON.stringify({ outputDir: OUTPUT_DIR, assets: FILES.length }, null, 2));
