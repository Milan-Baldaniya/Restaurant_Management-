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
  return light > 90 && r >= g - 10 && g >= b - 8 && r - b > 5;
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

  // Keep only the largest foreground component. The old generated renders can
  // contain isolated dark shadow streaks in the cream background; treating all
  // non-background pixels as foreground would publish those streaks as black
  // borders beside the plate.
  const componentSeen = new Uint8Array(width * height);
  const componentQueue = new Int32Array(width * height);
  let largestComponent = new Int32Array(0);
  for (let index = 0; index < width * height; index += 1) {
    if (visited[index] || componentSeen[index]) continue;
    let head = 0;
    let tail = 0;
    componentSeen[index] = 1;
    componentQueue[tail++] = index;
    while (head < tail) {
      const current = componentQueue[head++];
      const x = current % width;
      const y = Math.floor(current / width);
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
          const neighbor = ny * width + nx;
          if (visited[neighbor] || componentSeen[neighbor]) continue;
          componentSeen[neighbor] = 1;
          componentQueue[tail++] = neighbor;
        }
      }
    }
    if (tail > largestComponent.length) largestComponent = componentQueue.slice(0, tail);
  }

  // Erode the cutout by one source pixel. This removes the warm anti-aliased
  // fringe from the old generated background instead of turning it into a
  // white outline when the transparent asset is placed on the menu card.
  const foreground = new Uint8Array(width * height);
  for (const index of largestComponent) foreground[index] = 1;
  const eroded = new Uint8Array(width * height);
  for (let index = 0; index < width * height; index += 1) {
    if (!foreground[index]) continue;
    const x = index % width;
    const y = Math.floor(index / width);
    let touchesOutside = false;
    for (let dy = -1; dy <= 1 && !touchesOutside; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || nx >= width || ny < 0 || ny >= height || !foreground[ny * width + nx]) {
          touchesOutside = true;
          break;
        }
      }
    }
    if (!touchesOutside) eroded[index] = 1;
  }

  const rgba = Buffer.alloc(width * height * 4);
  for (let index = 0; index < width * height; index += 1) {
    const source = index * channels;
    const target = index * 4;
    rgba[target] = data[source];
    rgba[target + 1] = data[source + 1];
    rgba[target + 2] = data[source + 2];
    rgba[target + 3] = eroded[index] ? 255 : 0;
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
