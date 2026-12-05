// Pixel maths for the still-image ingest (process-stills.mjs): the two checks that warn the owner about a picture, and the two optional looks that can
// be baked in (a mild grade, one grain layer). Pure functions over raw 8-bit buffers and luma arrays; no files, no sharp, so they can be tested alone.
//
// Luma is Rec.709 weights on the gamma-encoded sRGB values, scaled 0..1 (a perceptual number, not linear light). All thresholds below are named so they
// can be tuned in one place; they were set against the owner's own Flow stills (see docs/website/assets/art-pipeline.md, "How the checks decide").

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Thresholds

/** The corner that must stay empty (check C7 of docs/website/assets/prompt-pack-n0.md): by default the bottom-right 12% x 12% of the frame. The pack's own wording is "about 15% across and 10% up" (--corner 0.15x0.10). */
export const CORNER_SIZE = { width: 0.12, height: 0.12 };
/** Detail of the corner (standard deviation of luma after a flat slope is removed) at which it is worth a look / is clearly something. */
export const CORNER_CHECK_STDEV = 0.025;
export const CORNER_WARN_STDEV = 0.05;
/** A pixel is a "crisp mark" if it differs from the corner's own flat slope by more than this (after a 3x3 smoothing that removes grain). */
export const CORNER_STRONG_DELTA = 0.1;
/** Share of the corner's pixels (percent) that are crisp marks: a thin watermark is a fraction of a percent, an object is a few percent. */
export const CORNER_CHECK_STRONG_PCT = 0.15;
export const CORNER_WARN_STRONG_PCT = 1;

/** The outer band that must stay free of the subject (check C5): 6% of the frame on every side by default. The pack's wording for the FACE is a 10% margin, which no script can see (--margin 0.10 asks for it). */
export const EDGE_MARGIN = 0.06;
/** Edge strength (luma per pixel, after a 5-tap blur and a Sobel filter, on a 540 px wide copy) above which a pixel counts as detail. Grain stays far below it. */
export const EDGE_GRADIENT = 0.03;
/** A side "touches" when at least this percent of its band is detail. */
export const EDGE_MIN_PCT = 0.15;

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Basics

const clamp = (value, low, high) => (value < low ? low : value > high ? high : value);
const round = (value, digits) => Number(value.toFixed(digits));

/** Luma 0..1 of every pixel of a raw 8-bit buffer (grey images have one channel). */
export function lumaOf(data, channels, count) {
  const out = new Float32Array(count);
  if (channels < 3) {
    for (let i = 0, p = 0; i < count; i++, p += channels) out[i] = data[p] / 255;
    return out;
  }
  for (let i = 0, p = 0; i < count; i++, p += channels) out[i] = (0.2126 * data[p] + 0.7152 * data[p + 1] + 0.0722 * data[p + 2]) / 255;
  return out;
}

/** Mean colour of a raw 8-bit buffer as [r, g, b] (0..255, fractional) and as a #rrggbb string. */
export function meanColor(data, channels, count) {
  let r = 0;
  let g = 0;
  let b = 0;
  for (let i = 0, p = 0; i < count; i++, p += channels) {
    r += data[p];
    g += data[p + (channels >= 3 ? 1 : 0)];
    b += data[p + (channels >= 3 ? 2 : 0)];
  }
  const rgb = [r / count, g / count, b / count];
  const hex = `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
  return { rgb, hex };
}

/** Variance of a luma array and the variance left after the best flat slope (a plane: a + bx + cy) is taken out. A smooth gradient has a high variance but almost no detail. */
export function planeResidual(values, width, height) {
  const count = width * height;
  let mean = 0;
  for (let i = 0; i < count; i++) mean += values[i];
  mean /= count;
  const xMid = (width - 1) / 2;
  const yMid = (height - 1) / 2;
  let sumX = 0;
  let sumY = 0;
  let sumSquares = 0;
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i++) {
      const d = values[i] - mean;
      sumX += (x - xMid) * d;
      sumY += (y - yMid) * d;
      sumSquares += d * d;
    }
  }
  // For a full grid the x and y offsets are uncorrelated, so each slope is its own simple regression.
  const slopeX = width > 1 ? sumX / (height * (width * (width * width - 1)) / 12) : 0;
  const slopeY = height > 1 ? sumY / (width * (height * (height * height - 1)) / 12) : 0;
  const residual = new Float32Array(count);
  let residualSquares = 0;
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i++) {
      const e = values[i] - mean - slopeX * (x - xMid) - slopeY * (y - yMid);
      residual[i] = e;
      residualSquares += e * e;
    }
  }
  return { residual, mean, variance: sumSquares / count, detailVariance: residualSquares / count };
}

/** A 3-tap mean in both directions (edges repeat): removes single-pixel grain and keeps strokes. */
export function boxBlur3(values, width, height) {
  const tmp = new Float32Array(values.length);
  const out = new Float32Array(values.length);
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      const left = values[row + (x > 0 ? x - 1 : 0)];
      const right = values[row + (x < width - 1 ? x + 1 : x)];
      tmp[row + x] = (left + values[row + x] + right) / 3;
    }
  }
  for (let y = 0; y < height; y++) {
    const up = (y > 0 ? y - 1 : 0) * width;
    const down = (y < height - 1 ? y + 1 : y) * width;
    for (let x = 0; x < width; x++) out[y * width + x] = (tmp[up + x] + tmp[y * width + x] + tmp[down + x]) / 3;
  }
  return out;
}

/** A 5-tap binomial blur (about sigma 1) in both directions, edges repeat. */
function blur5(values, width, height) {
  const k = [1, 4, 6, 4, 1];
  const tmp = new Float32Array(values.length);
  const out = new Float32Array(values.length);
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      let sum = 0;
      for (let t = -2; t <= 2; t++) sum += k[t + 2] * values[row + clamp(x + t, 0, width - 1)];
      tmp[row + x] = sum / 16;
    }
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sum = 0;
      for (let t = -2; t <= 2; t++) sum += k[t + 2] * tmp[clamp(y + t, 0, height - 1) * width + x];
      out[y * width + x] = sum / 16;
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Check 1: is the bottom-right corner empty? (a visible watermark or an object there is a problem for a frame the page will put its caption or a clip's mark on)

/** Mean, variance, detail (flat slope removed) and crisp-mark share of one rectangle of a luma picture. */
export function regionStats(luma, width, x0, y0, w, h) {
  const region = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) region[y * w + x] = luma[(y0 + y) * width + x0 + x];
  const { residual, mean, variance, detailVariance } = planeResidual(region, w, h);
  const smooth = boxBlur3(residual, w, h);
  let strong = 0;
  for (let i = 0; i < smooth.length; i++) if (Math.abs(smooth[i]) > CORNER_STRONG_DELTA) strong++;
  return { mean, variance, detailStdev: Math.sqrt(detailVariance), strongPct: (100 * strong) / smooth.length };
}

/**
 * `luma` is the whole picture's luma (width x height). Reports the corner's mean luma and variance (as plain numbers), then how much of that variance is real
 * detail rather than a gradient (`detailStdev`) and how many pixels are crisp marks (`strongPct`).
 *   status ok     = the corner is flat or softly out of focus (nothing is there);
 *   status check  = it has texture: look at it (wood grain and bokeh land here when they simply continue the surroundings);
 *   status warn   = something differs from its surroundings: a watermark, a logo, text or an object.
 * "Continues the surroundings" is decided against the two neighbouring tiles of the same size (to the left and above): similar detail, similar brightness.
 */
export function cornerCheck(luma, width, height, size = CORNER_SIZE) {
  const x0 = Math.floor(width * (1 - size.width));
  const y0 = Math.floor(height * (1 - size.height));
  const w = width - x0;
  const h = height - y0;
  const corner = regionStats(luma, width, x0, y0, w, h);
  const left = regionStats(luma, width, x0 - w, y0, w, h);
  const above = regionStats(luma, width, x0, y0 - h, w, h);
  const ring = { meanLuma: (left.mean + above.mean) / 2, detailStdev: (left.detailStdev + above.detailStdev) / 2, strongPct: (left.strongPct + above.strongPct) / 2 };
  const continues =
    corner.detailStdev <= ring.detailStdev * 1.5 + 0.01 && Math.abs(corner.mean - ring.meanLuma) <= 0.08 && corner.strongPct <= ring.strongPct * 1.5 + 0.5;

  let status = 'ok';
  if (corner.detailStdev >= CORNER_WARN_STDEV || corner.strongPct >= CORNER_WARN_STRONG_PCT) status = continues ? 'check' : 'warn';
  else if (corner.detailStdev >= CORNER_CHECK_STDEV || corner.strongPct >= CORNER_CHECK_STRONG_PCT) status = 'check';

  return {
    code: 'C7',
    region: { x: round(x0 / width, 3), y: round(y0 / height, 3), width: round(w / width, 3), height: round(h / height, 3), pixels: w * h },
    meanLuma: round(corner.mean, 3),
    variance: round(corner.variance, 5),
    detailStdev: round(corner.detailStdev, 4),
    strongPct: round(corner.strongPct, 2),
    surroundings: { meanLuma: round(ring.meanLuma, 3), detailStdev: round(ring.detailStdev, 4), strongPct: round(ring.strongPct, 2), continues },
    status,
  };
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Check 2 (C5): does detail touch the outer 6% on any side? (the subject needs a margin so a crop or a caption never cuts into it)

/**
 * Per side: how much of the band is "non-background detail" (edges, ink strokes, texture in focus, in places busier than the rest of the picture) and where
 * along the side it is, as fractions 0..1 of the side's length. It sees where something crisp crosses the band; it cannot tell a head from a chair, so a
 * counter or a table running out of frame is reported too, and the owner's eyes decide (the pack's C5 is about the face, 10% in).
 */
export function edgeCheck(luma, width, height, margin = EDGE_MARGIN) {
  const blurred = blur5(luma, width, height);
  const detail = new Uint8Array(width * height);
  const at = (x, y) => blurred[clamp(y, 0, height - 1) * width + clamp(x, 0, width - 1)];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const gx = at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1);
      const gy = at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1);
      detail[y * width + x] = Math.hypot(gx, gy) / 8 > EDGE_GRADIENT ? 1 : 0;
    }
  }

  // What counts as "non-background detail": a detail pixel in a 12 px block that is clearly busier than the picture's typical block (twice the median block's share
  // of detail pixels, and at least 5 points more). A picture that is textured everywhere (a wooden table filling the frame) therefore flags nothing, while a head, a
  // hand or an object crossing the band of a picture with a soft background does.
  const BLOCK = 12;
  const blocksX = Math.ceil(width / BLOCK);
  const blocksY = Math.ceil(height / BLOCK);
  const share = new Float32Array(blocksX * blocksY);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) if (detail[y * width + x]) share[Math.floor(y / BLOCK) * blocksX + Math.floor(x / BLOCK)]++;
  }
  for (let by = 0; by < blocksY; by++) {
    for (let bx = 0; bx < blocksX; bx++) share[by * blocksX + bx] /= Math.min(BLOCK, width - bx * BLOCK) * Math.min(BLOCK, height - by * BLOCK);
  }
  const median = Float32Array.from(share).sort()[Math.floor(share.length / 2)];
  const busyAbove = Math.max(median * 2, median + 0.05);
  const isBusy = (x, y) => share[Math.floor(y / BLOCK) * blocksX + Math.floor(x / BLOCK)] > busyAbove;

  const band = (side) => {
    const horizontal = side === 'top' || side === 'bottom';
    const length = horizontal ? width : height;
    const thickness = Math.max(1, Math.round((horizontal ? height : width) * margin));
    const counts = new Uint16Array(length);
    let flagged = 0;
    for (let along = 0; along < length; along++) {
      for (let depth = 0; depth < thickness; depth++) {
        let x;
        let y;
        if (side === 'top') [x, y] = [along, depth];
        else if (side === 'bottom') [x, y] = [along, height - 1 - depth];
        else if (side === 'left') [x, y] = [depth, along];
        else [x, y] = [width - 1 - depth, along];
        if (detail[y * width + x] && isBusy(x, y)) {
          counts[along]++;
          flagged++;
        }
      }
    }
    // A position along the side is "touched" when at least two pixels of its band are detail (one stray pixel is not); neighbours within 2% join into one span.
    const gap = Math.max(2, Math.round(length * 0.02));
    const spans = [];
    let touched = 0;
    let start = -1;
    let last = -1;
    for (let along = 0; along < length; along++) {
      if (counts[along] < 2) continue;
      touched++;
      if (start >= 0 && along - last <= gap) last = along;
      else {
        if (start >= 0) spans.push([start, last]);
        start = along;
        last = along;
      }
    }
    if (start >= 0) spans.push([start, last]);
    const detailPct = (100 * flagged) / (length * thickness);
    return {
      bandPx: thickness,
      detailPct: round(detailPct, 2),
      touchedPct: round((100 * touched) / length, 1),
      spans: spans.slice(0, 6).map(([a, b]) => [round(a / length, 3), round((b + 1) / length, 3)]),
      touches: detailPct >= EDGE_MIN_PCT,
    };
  };

  const sides = { top: band('top'), right: band('right'), bottom: band('bottom'), left: band('left') };
  const touching = Object.entries(sides).filter(([, side]) => side.touches).map(([name]) => name);
  return {
    code: 'C5',
    margin,
    gradient: EDGE_GRADIENT,
    typicalDetailPct: round(100 * median, 2),
    busyAbovePct: round(100 * busyAbove, 2),
    status: touching.length ? 'touches' : 'ok',
    touching,
    sides,
  };
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Optional looks, baked into the pixels only when asked (--grade, --grain). Both work in place on a raw 8-bit buffer with 3 or 4 channels (alpha is left alone).

/**
 * The "warm" grade, and everything it does (nothing else is touched: no white balance, no tint, no contrast outside this):
 *   1. a slight S-curve on luma: the luma is blended 20% of the way to a smoothstep, so shadows go down and highlights up by about 2 points of full scale at
 *      the quarter and three-quarter tones, mid-grey, black and white do not move; colour is kept by scaling red, green and blue together;
 *   2. +2% saturation in the shadows: saturation is raised by up to 2%, fading out to nothing by mid-grey, around the new luma.
 */
export function applyWarmGrade(data, channels, { sCurve = 0.2, shadowSaturation = 0.02 } = {}) {
  const count = data.length / channels;
  for (let i = 0, p = 0; i < count; i++, p += channels) {
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const y = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    if (y <= 0) continue;
    const smooth = y * y * (3 - 2 * y);
    const y2 = y + sCurve * (smooth - y);
    const k = y2 / y;
    // 1 in the deepest shadows, 0 from mid-grey up (smoothstep between luma 0 and 0.5).
    const t = clamp(y2 / 0.5, 0, 1);
    const gain = 1 + shadowSaturation * (1 - t * t * (3 - 2 * t));
    const target = y2 * 255;
    data[p] = clamp(Math.round(target + (r * k - target) * gain), 0, 255);
    data[p + 1] = clamp(Math.round(target + (g * k - target) * gain), 0, 255);
    data[p + 2] = clamp(Math.round(target + (b * k - target) * gain), 0, 255);
  }
}

/** A small seeded random generator (mulberry32): the same picture always gets the same grain, so a re-run does not change files for nothing. */
export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * ONE fine monochrome grain layer: the same random value is added to red, green and blue of each pixel (no colour noise), one value per pixel (so it is as
 * fine as the file's own resolution). `strength` is the standard deviation as a share of full scale, at mid-grey; it is weighted down to 35% at pure
 * black and pure white where grain would read as dirt. 0.035 is about 9 levels of 255.
 */
export function addGrain(data, channels, strength, seed) {
  if (!(strength > 0)) return;
  const random = seededRandom(seed);
  const amplitude = strength * 255;
  const count = data.length / channels;
  for (let i = 0, p = 0; i < count; i++, p += channels) {
    const y = (0.2126 * data[p] + 0.7152 * data[p + 1] + 0.0722 * data[p + 2]) / 255;
    const weight = 0.35 + 0.65 * 4 * y * (1 - y);
    // Three uniform numbers added are close to a bell curve; (sum - 1.5) / 0.5 has a standard deviation of 1.
    const noise = (random() + random() + random() - 1.5) * 2 * amplitude * weight;
    data[p] = clamp(Math.round(data[p] + noise), 0, 255);
    data[p + 1] = clamp(Math.round(data[p + 1] + noise), 0, 255);
    data[p + 2] = clamp(Math.round(data[p + 2] + noise), 0, 255);
  }
}
