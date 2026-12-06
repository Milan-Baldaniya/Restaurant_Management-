// Shared drawing code for OUR OWN prints on AI pictures and AI clips (docs/website/assets/art-pipeline.md, rule C4: the AI art holds no AI-made text, QR or logo; they are
// drawn here with code). Used by scripts/art/bake-prints.mjs (the stills A12, A13, A18) and scripts/art/bake-video-prints.mjs (the clips A44, A46).
//
// What is in here: the colours, the QR pattern (same construction as src/site/sections/QrPattern.tsx; it does NOT scan), the logo coverage from
// public/brand/restonu-logo.png, "SCAN KARO", the card and phone "planes" (the flat artwork), the homography (inverse mapping, bilinear, supersampled),
// and the composite (multiply into the card's own lighting, or a normal light blend on a phone screen). The numbers below are the ones the stills were baked with:
// do NOT change them without re-running bake-prints.mjs --force and looking at the result (it must stay byte-identical, see its header).
//
// THE COLOURS (the scripts that may hold colour literals): INK = #1c2326 (the site's ink), PAPER = #fffdf9 (the site's paper).
import { join } from 'node:path';
import { REPO_ROOT } from './lib.mjs';

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Settings

export const INK = '#1c2326';
export const PAPER = '#fffdf9';

export const LOGO_FILE = join(REPO_ROOT, 'public', 'brand', 'restonu-logo.png');

export const BLUR_SIGMA = 0.4; // px, on the finished coverage
export const INK_DENSITY = 0.97; // 1 = the formula as written; a hair lower lets a little of the paper show through the ink
// Paper tooth (multiply only): ink takes a little less on the raised fibres of the card than in its dips, so the card's own grain stays visible inside the print
// instead of a flat digital black. a is scaled by 1 - PAPER_TOOTH * (luma - local mean luma) / local mean luma, kept between TOOTH_MIN and 1. 0 turns it off.
export const PAPER_TOOTH = 2.2;
export const TOOTH_MIN = 0.72;
export const TOOTH_BLUR = 2.5; // px, the "local mean" of the card's luma
export const QR_SEED = 7;
export const QR_SIZE = 21;

// The logo file: the wordmark and the cloche sit in rows 0..345, the small tagline "SCAN. EXPLORE. ENJOY" below it is left out (it would be a smudge at this size).
const LOGO_CROP = { left: 8, top: 0, width: 1184, height: 346 };
// "ink coverage" of a logo pixel: black and orange are ink, the cream cloche is paper (knocked out). luma 170 and below is ink, 215 and above is paper.
const LOGO_INK_LUMA_LOW = 170;
const LOGO_INK_LUMA_HIGH = 215;

// Card plane: 1250 x 1000 (1.25 : 1). Sizes are fractions of the face.
export const CARD = {
  planeW: 1250,
  planeH: 1000,
  qrWidth: 0.46, // of the face width
  logoWidth: 0.52, // of the face width
  textHeight: 0.04, // of the face height (cap height of "SCAN KARO")
  gapQrLogo: 0.045, // of the face height
  gapLogoText: 0.04,
  topShare: 0.44, // how much of the free vertical space sits above the stack (a little under half: the stack rides above the middle, the steel lip is below)
  samples: 4, // 4 x 4 samples per output pixel
  text: 'SCAN KARO',
  letterSpacing: 0.18, // em
};

// Phone plane: 240 x 520 (0.4615 : 1, a 9 : 19.5 screen). The logo is 90% of the short side.
export const PHONE = {
  planeW: 240,
  planeH: 520,
  logoWidth: 0.9, // D-37: was 0.55; the owner found the logo on the phone too small
  logoOpacity: 0.92,
  logoCentreY: 0.4, // of the screen height
  barOpacity: 0.4,
  barWidths: [0.62, 0.5, 0.56], // of the short side
  barHeight: 0.02, // of the screen height
  barGap: 0.036, // of the screen height, between the bars
  barStartGap: 0.075, // from the logo's bottom to the first bar
  samples: 8,
};

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Small helpers

export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Solves A x = b (n x n) by Gaussian elimination with partial pivoting. */
export function solveLinear(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col += 1) {
    let pivot = col;
    for (let r = col + 1; r < n; r += 1) if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r;
    if (Math.abs(M[pivot][col]) < 1e-12) throw new Error('Singular matrix: the four corners are degenerate.');
    [M[col], M[pivot]] = [M[pivot], M[col]];
    for (let r = col + 1; r < n; r += 1) {
      const f = M[r][col] / M[col][col];
      for (let c = col; c <= n; c += 1) M[r][c] -= f * M[col][c];
    }
  }
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r -= 1) {
    let s = M[r][n];
    for (let c = r + 1; c < n; c += 1) s -= M[r][c] * x[c];
    x[r] = s / M[r][r];
  }
  return x;
}

/** The 8 parameters h0..h7 (h8 = 1) of the homography taking each src point to its dst point: u = (h0 x + h1 y + h2) / (h6 x + h7 y + 1), v = (h3 x + h4 y + h5) / (...). */
export function solveHomography(src, dst) {
  const A = [];
  const b = [];
  for (let i = 0; i < 4; i += 1) {
    const [x, y] = src[i];
    const [u, v] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -x * u, -y * u]);
    b.push(u);
    A.push([0, 0, 0, x, y, 1, -x * v, -y * v]);
    b.push(v);
  }
  return solveLinear(A, b);
}

export function applyHomography(h, x, y) {
  const w = h[6] * x + h[7] * y + 1;
  return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w];
}

/** A separable Gaussian blur of a Float32 plane (clamped at the edges). */
export function gaussianBlur(buf, width, height, sigma) {
  const radius = Math.max(1, Math.ceil(sigma * 3));
  const kernel = [];
  let sum = 0;
  for (let i = -radius; i <= radius; i += 1) {
    const v = Math.exp(-(i * i) / (2 * sigma * sigma));
    kernel.push(v);
    sum += v;
  }
  for (let i = 0; i < kernel.length; i += 1) kernel[i] /= sum;
  const tmp = new Float32Array(buf.length);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let s = 0;
      for (let k = -radius; k <= radius; k += 1) s += buf[y * width + Math.min(width - 1, Math.max(0, x + k))] * kernel[k + radius];
      tmp[y * width + x] = s;
    }
  }
  const out = new Float32Array(buf.length);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let s = 0;
      for (let k = -radius; k <= radius; k += 1) s += tmp[Math.min(height - 1, Math.max(0, y + k)) * width + x] * kernel[k + radius];
      out[y * width + x] = s;
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// The artwork, drawn flat on the plane as coverage (0..1) planes

/** A plane layer: coverage values plus the plane size. "Over" blending of two coverages. */
export function newPlane(width, height) {
  return { width, height, cov: new Float32Array(width * height) };
}

export function blit(plane, cov, sw, sh, ox, oy) {
  for (let y = 0; y < sh; y += 1) {
    const py = oy + y;
    if (py < 0 || py >= plane.height) continue;
    for (let x = 0; x < sw; x += 1) {
      const px = ox + x;
      if (px < 0 || px >= plane.width) continue;
      const c = cov[y * sw + x];
      if (c <= 0) continue;
      const i = py * plane.width + px;
      plane.cov[i] = 1 - (1 - plane.cov[i]) * (1 - c);
    }
  }
}

export function fillRoundedBar(plane, x0, y0, w, h) {
  // A rounded bar (a stadium) with an antialiased edge, 4x4 samples per pixel.
  const r = h / 2;
  const S = 4;
  for (let y = Math.floor(y0); y < Math.ceil(y0 + h); y += 1) {
    for (let x = Math.floor(x0); x < Math.ceil(x0 + w); x += 1) {
      let hit = 0;
      for (let j = 0; j < S; j += 1) {
        for (let i = 0; i < S; i += 1) {
          const sx = x + (i + 0.5) / S;
          const sy = y + (j + 0.5) / S;
          if (sx < x0 || sx > x0 + w || sy < y0 || sy > y0 + h) continue;
          const cx = Math.min(x0 + w - r, Math.max(x0 + r, sx));
          if (Math.hypot(sx - cx, sy - (y0 + r)) <= r) hit += 1;
        }
      }
      if (hit && x >= 0 && y >= 0 && x < plane.width && y < plane.height) {
        const i = y * plane.width + x;
        const c = hit / (S * S);
        plane.cov[i] = 1 - (1 - plane.cov[i]) * (1 - c);
      }
    }
  }
}

/** mulberry32, as in src/site/sections/QrPattern.tsx. */
export function random(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The same construction as QrPattern.tsx: three finder squares with their separator, the timing lines, a seeded fill a little denser than half. Not a real code. */
export function qrModules(seed) {
  const next = random(seed);
  const on = Array.from({ length: QR_SIZE }, () => Array(QR_SIZE).fill(false));
  const fixed = Array.from({ length: QR_SIZE }, () => Array(QR_SIZE).fill(false));
  const finder = (left, top) => {
    for (let y = -1; y <= 7; y += 1) {
      for (let x = -1; x <= 7; x += 1) {
        const px = left + x;
        const py = top + y;
        if (px < 0 || py < 0 || px >= QR_SIZE || py >= QR_SIZE) continue;
        fixed[py][px] = true;
        const inside = x >= 0 && x <= 6 && y >= 0 && y <= 6;
        const ring = x === 0 || x === 6 || y === 0 || y === 6;
        const core = x >= 2 && x <= 4 && y >= 2 && y <= 4;
        on[py][px] = inside && (ring || core);
      }
    }
  };
  finder(0, 0);
  finder(QR_SIZE - 7, 0);
  finder(0, QR_SIZE - 7);
  for (let i = 8; i < QR_SIZE - 8; i += 1) {
    fixed[6][i] = true;
    on[6][i] = i % 2 === 0;
    fixed[i][6] = true;
    on[i][6] = i % 2 === 0;
  }
  for (let y = 0; y < QR_SIZE; y += 1) for (let x = 0; x < QR_SIZE; x += 1) if (!fixed[y][x]) on[y][x] = next() < 0.52;
  return on;
}

/** The logo as coverage, resized to `width` px wide (the aspect ratio of LOGO_CROP kept). */
export async function logoCoverage(sharp, width) {
  const height = Math.round((width * LOGO_CROP.height) / LOGO_CROP.width);
  const { data } = await sharp(LOGO_FILE)
    .ensureAlpha()
    .extract(LOGO_CROP)
    .resize(width, height, { kernel: 'lanczos3', fit: 'fill' })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const cov = new Float32Array(width * height);
  for (let i = 0; i < cov.length; i += 1) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    const a = data[i * 4 + 3] / 255;
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    cov[i] = a * (1 - smoothstep(LOGO_INK_LUMA_LOW, LOGO_INK_LUMA_HIGH, luma));
  }
  return { cov, width, height };
}

/** Text as coverage from a sharp SVG (font stack Arial, Helvetica, sans-serif), cropped to its ink box and scaled so the ink box is `targetHeight` px tall. */
export async function textCoverage(sharp, text, targetHeight, letterSpacingEm) {
  const render = async (fontSize) => {
    const w = Math.ceil(fontSize * text.length * 1.2 + 40);
    const h = Math.ceil(fontSize * 1.6);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><text x="20" y="${Math.round(fontSize * 1.15)}" fill="#000" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="${fontSize}" letter-spacing="${(fontSize * letterSpacingEm).toFixed(2)}">${text}</text></svg>`;
    const { data, info } = await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let minX = info.width;
    let maxX = -1;
    let minY = info.height;
    let maxY = -1;
    for (let y = 0; y < info.height; y += 1) {
      for (let x = 0; x < info.width; x += 1) {
        if (data[(y * info.width + x) * 4 + 3] > 8) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < 0) throw new Error('The text rendered nothing: sharp could not find a font for "Arial, Helvetica, sans-serif".');
    const bw = maxX - minX + 1;
    const bh = maxY - minY + 1;
    const cov = new Float32Array(bw * bh);
    for (let y = 0; y < bh; y += 1) for (let x = 0; x < bw; x += 1) cov[y * bw + x] = data[((minY + y) * info.width + (minX + x)) * 4 + 3] / 255;
    return { cov, width: bw, height: bh };
  };
  const probe = await render(100);
  const fontSize = Math.round((100 * targetHeight) / probe.height);
  return render(fontSize);
}

export async function buildCardPlane(sharp, CARD_CFG = CARD) {
  const { planeW: W, planeH: H } = CARD_CFG;
  const plane = newPlane(W, H);
  const module = Math.round((CARD_CFG.qrWidth * W) / QR_SIZE); // whole pixels per module, so the squares are crisp
  const qrSize = module * QR_SIZE;
  const logo = await logoCoverage(sharp, Math.round(CARD_CFG.logoWidth * W));
  const text = await textCoverage(sharp, CARD_CFG.text, Math.round(CARD_CFG.textHeight * H), CARD_CFG.letterSpacing);
  const gap1 = Math.round(CARD_CFG.gapQrLogo * H);
  const gap2 = Math.round(CARD_CFG.gapLogoText * H);
  const stack = qrSize + gap1 + logo.height + gap2 + text.height;
  const top = Math.round((H - stack) * CARD_CFG.topShare);

  const qrLeft = Math.round((W - qrSize) / 2);
  const modules = qrModules(QR_SEED);
  const qrCov = new Float32Array(qrSize * qrSize);
  for (let my = 0; my < QR_SIZE; my += 1) {
    for (let mx = 0; mx < QR_SIZE; mx += 1) {
      if (!modules[my][mx]) continue;
      for (let y = 0; y < module; y += 1) for (let x = 0; x < module; x += 1) qrCov[(my * module + y) * qrSize + mx * module + x] = 1;
    }
  }
  blit(plane, qrCov, qrSize, qrSize, qrLeft, top);
  const logoTop = top + qrSize + gap1;
  blit(plane, logo.cov, logo.width, logo.height, Math.round((W - logo.width) / 2), logoTop);
  blit(plane, text.cov, text.width, text.height, Math.round((W - text.width) / 2), logoTop + logo.height + gap2);
  return { plane, layout: { qrSize, module, qrTop: top, logoTop, stack, bottomMargin: H - (top + stack), topMargin: top } };
}

export async function buildPhonePlane(sharp) {
  const { planeW: W, planeH: H } = PHONE;
  const plane = newPlane(W, H);
  const logo = await logoCoverage(sharp, Math.round(PHONE.logoWidth * W));
  // The logo is drawn at its opacity by the caller (the whole plane has ONE colour); the bars are weaker, so their coverage is pre-scaled.
  const logoTop = Math.round(PHONE.logoCentreY * H - logo.height / 2);
  blit(plane, logo.cov, logo.width, logo.height, Math.round((W - logo.width) / 2), logoTop);
  const rel = PHONE.barOpacity / PHONE.logoOpacity;
  const bars = newPlane(W, H);
  const barH = Math.max(2, Math.round(PHONE.barHeight * H));
  let y = logoTop + logo.height + Math.round(PHONE.barStartGap * H);
  for (const w of PHONE.barWidths) {
    const bw = Math.round(w * W);
    fillRoundedBar(bars, Math.round((W - bw) / 2), y, bw, barH);
    y += barH + Math.round(PHONE.barGap * H);
  }
  for (let i = 0; i < bars.cov.length; i += 1) {
    const c = bars.cov[i] * rel;
    if (c > 0) plane.cov[i] = 1 - (1 - plane.cov[i]) * (1 - c);
  }
  return { plane, layout: { logoTop, logoWidth: logo.width, logoHeight: logo.height, barsEnd: y } };
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// The warp and the composite

/** Inverse mapping: for every output pixel in the quad's bounding box, average SxS samples of the plane (bilinear). Returns the coverage over the box. */
export function warpCoverage(plane, corners, samples, imgW, imgH, { blurSigma = BLUR_SIGMA, pad = 3, window = null } = {}) {
  // window (video only): { x, y, w, h } in plane px, the part of the plane that lands on the quad; default = the whole plane (what the stills use).
  const order = [corners.TL, corners.TR, corners.BR, corners.BL];
  const win = window ?? { x: 0, y: 0, w: plane.width, h: plane.height };
  const planeQuad = [
    [win.x, win.y],
    [win.x + win.w, win.y],
    [win.x + win.w, win.y + win.h],
    [win.x, win.y + win.h],
  ];
  const h = solveHomography(order, planeQuad); // image -> plane
  const x0 = Math.max(0, Math.floor(Math.min(...order.map((p) => p[0]))) - pad);
  const x1 = Math.min(imgW - 1, Math.ceil(Math.max(...order.map((p) => p[0]))) + pad);
  const y0 = Math.max(0, Math.floor(Math.min(...order.map((p) => p[1]))) - pad);
  const y1 = Math.min(imgH - 1, Math.ceil(Math.max(...order.map((p) => p[1]))) + pad);
  const bw = x1 - x0 + 1;
  const bh = y1 - y0 + 1;
  const out = new Float32Array(bw * bh);
  const { width: pw, height: ph, cov } = plane;
  const sample = (u, v) => {
    // texel centres are at +0.5
    const fx = u - 0.5;
    const fy = v - 0.5;
    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    const tx = fx - ix;
    const ty = fy - iy;
    const at = (x, y) => (x < 0 || y < 0 || x >= pw || y >= ph ? 0 : cov[y * pw + x]);
    return (at(ix, iy) * (1 - tx) + at(ix + 1, iy) * tx) * (1 - ty) + (at(ix, iy + 1) * (1 - tx) + at(ix + 1, iy + 1) * tx) * ty;
  };
  for (let y = 0; y < bh; y += 1) {
    for (let x = 0; x < bw; x += 1) {
      let sum = 0;
      for (let j = 0; j < samples; j += 1) {
        for (let i = 0; i < samples; i += 1) {
          const [u, v] = applyHomography(h, x0 + x + (i + 0.5) / samples, y0 + y + (j + 0.5) / samples);
          if (u < 0 || v < 0 || u > pw || v > ph) continue;
          sum += sample(u, v);
        }
      }
      out[y * bw + x] = sum / (samples * samples);
    }
  }
  return { cov: blurSigma > 0 ? gaussianBlur(out, bw, bh, blurSigma) : out, x0, y0, bw, bh };
}

/** For multiply: how much of the ink each pixel keeps, 1 in the dips of the paper and a little less on its raised fibres (from the card's own luma, before any print). */
export function toothFactor(data, channels, imgW, area) {
  const { bw, bh } = area;
  const luma = new Float32Array(bw * bh);
  for (let y = 0; y < bh; y += 1) {
    for (let x = 0; x < bw; x += 1) {
      const o = ((area.y0 + y) * imgW + (area.x0 + x)) * channels;
      luma[y * bw + x] = 0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2];
    }
  }
  const mean = gaussianBlur(luma, bw, bh, TOOTH_BLUR);
  const factor = new Float32Array(bw * bh);
  for (let i = 0; i < factor.length; i += 1) {
    const rel = (luma[i] - mean[i]) / Math.max(mean[i], 24);
    factor[i] = Math.min(1, Math.max(TOOTH_MIN, 1 - PAPER_TOOTH * rel));
  }
  return factor;
}

/** Composites into the RGB(A) buffer. mode 'multiply': base*(1-a) + base*ink*a. mode 'normal': base*(1-a) + colour*a. Pixels with a = 0 are not touched. */
export function composite(data, channels, imgW, area, mode, colour, opacity, { mask = null, tooth: toothOverride } = {}) {
  // mask (video only): a Float32Array over the area, 1 = print, 0 = something is in front (a hand, a tray); toothOverride: a ready tooth plane, or null for none.
  const rgb = colour.map((v) => v / 255);
  const tooth = toothOverride !== undefined ? toothOverride : mode === 'multiply' && PAPER_TOOTH > 0 ? toothFactor(data, channels, imgW, area) : null;
  let touched = 0;
  for (let y = 0; y < area.bh; y += 1) {
    for (let x = 0; x < area.bw; x += 1) {
      const i = y * area.bw + x;
      const a = Math.min(1, area.cov[i] * opacity * (tooth ? tooth[i] : 1) * (mask ? mask[i] : 1));
      if (a < 0.002) continue;
      touched += 1;
      const o = ((area.y0 + y) * imgW + (area.x0 + x)) * channels;
      for (let c = 0; c < 3; c += 1) {
        const base = data[o + c];
        const value = mode === 'multiply' ? base * (1 - a) + base * rgb[c] * a : base * (1 - a) + 255 * rgb[c] * a;
        data[o + c] = Math.max(0, Math.min(255, Math.round(value)));
      }
    }
  }
  return touched;
}
