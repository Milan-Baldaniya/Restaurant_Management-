#!/usr/bin/env node
// Bake our OWN print into two of the owner's AI CLIPS, frame by frame (docs/website/assets/art-pipeline.md "Prints in the clips", rule C4: the AI art holds no AI-made
// text, QR or logo; the QR pattern, the logo and the words are ours, drawn with code, exactly like the stills of scripts/art/bake-prints.mjs).
//
//   node scripts/art/bake-video-prints.mjs                 both clips (A44 and A46), about 1 minute
//   node scripts/art/bake-video-prints.mjs --only a46      one clip
//   node scripts/art/bake-video-prints.mjs --no-encode     only the check pictures (no new MP4)
//   then:  node scripts/art/process-clips.mjs --src scratch-art/clips-src --only a44 --anchor top --overscan 0.1268 --mark-box 220x220 --tool omni --audio --force
//          node scripts/art/process-clips.mjs --src scratch-art/clips-src --only a46 --anchor tl  --overscan 0.1268 --mark-box 220x220 --tool omni --audio --force
//
// READS   scratch-art/clips-src-original/A44_clip_t2.mp4 and A46_clip_serve.mp4 (the UNPRINTED clips: copied there once from scratch-art/clips-src/; the script
//         always starts from them, so it is idempotent) and scripts/art/video-print-quads.json (the measured corners).
// WRITES  scratch-art/clips-src/<same names> (the printed clips: same size, 24 fps, H.264 crf 10 preset slow yuv420p with the source's colour tags, and the ORIGINAL
//         audio stream copied bit for bit), and scratch-art/checks/bake-video-<clip>-f###.png (the printed area zoomed, for some frames) to look at.
//         Everything under scratch-art/ is git-ignored.
//
// WHAT IS PRINTED (the same artwork as the stills, from scripts/art/lib-print.mjs)
//  * A46 (the waiter serves the thali; the camera is locked and the card and the phone do not move): on the glowing card's front face, the QR pattern, the logo and
//    "SCAN KARO" in dark ink MULTIPLIED into the card's own light; on the phone's flat saffron screen, the logo and three menu-row bars in paper-white (normal blend
//    at 92% / 40%), as on the still A18. The phone is lying on its side, so its screen is a wide, thin quad: the screen reads as a LANDSCAPE phone (19.5 : 9).
//  * A44 (the owner at the counter carries the card to the round table): the same card print, on the tracked quad of the card's face in EVERY frame.
//
// OCCLUSION (what is in front of the print is never painted over)
//  * A46 card: the tray, the thali, the waiter's hand and the steam pass in front of the face in frames 20-53. For every frame the pixels that differ from the clean card
//    (a mix of the first and the last frame, which follows the slow drift of the glow, plus a smooth per-frame correction fitted on the pixels that look clean) by more
//    than a few grey levels, or whose local gradient is larger than the smooth card's, are the occluder; it is grown by about 3 px with round corners (small holes of the
//    metal tray are filled) and feathered, and the print weight there is 0.
//  * A46 phone: the screen carries five pale blocks that the model drew (no letters). They are painted OUT of every frame first (a smooth quadratic surface fitted to the
//    rest of the screen, plus the smooth residual, so the glow and the steam wisp that crosses the screen in frames 36-50 carry on through them) and replaced by our own
//    logo and bars. Where the steam crosses the screen the print weight goes down.
//  * A44: the owner's thumb and fingers hold the card's top edge in nearly every frame. Skin-coloured pixels (saturation >= 108, grown by 3 px, feathered) get weight 0.
//
// THE CARD'S SHAPE IN A44 (why the print is not just "the plane on the quad"): the AI card is not rigid. Its visible face is 186 x 157 px in frame 1 (landscape) and
// 180 x 193 px from frame 62 on (portrait), so a plane glued to the quad would stretch the QR. The print keeps its own proportions instead: its size follows min(width,
// height) of the quad (80% of it for the stack of QR, logo and words), and its centre rides at 55% / 52% of the face's height (the thumb sits at the top edge).
// The print's opacity also goes to 0 when the face turns edge-on (width/height under 0.30 to 0.50); this clip never does that (the smallest ratio is 0.9).
import { spawn, spawnSync } from 'node:child_process';
import { copyFile, mkdir, readFile, rename } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { REPO_ROOT, loadSharp } from './lib.mjs';
import {
  CARD,
  INK,
  INK_DENSITY,
  PAPER,
  PHONE,
  applyHomography,
  blit,
  buildCardPlane,
  composite,
  fillRoundedBar,
  gaussianBlur,
  hexToRgb,
  logoCoverage,
  newPlane,
  smoothstep,
  solveHomography,
  solveLinear,
  warpCoverage,
} from './lib-print.mjs';

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Settings

const HERE = dirname(fileURLToPath(import.meta.url));
const ORIG_DIR = join(REPO_ROOT, 'scratch-art', 'clips-src-original');
const OUT_DIR = join(REPO_ROOT, 'scratch-art', 'clips-src');
const CHECK_DIR = join(REPO_ROOT, 'scratch-art', 'checks');
const QUAD_FILE = join(HERE, 'video-print-quads.json');

const CLIPS = {
  a44: { file: 'A44_clip_t2.mp4', alpha: 0.8, fy: 0.55, checks: [1, 17, 30, 38, 44, 49, 55, 61, 66, 72, 80, 94] },
  a46: { file: 'A46_clip_serve.mp4', alpha: 0.8, fy: 0.52, checks: [1, 21, 24, 27, 30, 33, 36, 39, 44, 48, 51, 55, 94] },
};

const ENCODE = { crf: 10, preset: 'slow' };
const VIDEO_BLUR = 0.6; // px, the softness of the print (the stills use 0.4; the clips are softer than the stills)
const COLOUR_TAGS = 'setparams=colorspace=smpte170m:color_primaries=bt709:color_trc=iec61966-2-1:range=tv'; // the Flow clips' own tags, kept
const INK_RGB = hexToRgb(INK);
const PAPER_RGB = hexToRgb(PAPER);

// The card plane for video: the stills' own absolute sizes (QR 567 px, logo 650 px wide, words 40 px, gaps 45 and 40 px on a 1250 px wide face), on a TALL plane so the
// per-frame window (the part of the plane that lands on the card's face) can be taller or wider than the stills' 1.25 : 1.
const VIDEO_CARD = { ...CARD, planeW: 1250, planeH: 1800, textHeight: 40 / 1800, gapQrLogo: 45 / 1800, gapLogoText: 40 / 1800, topShare: 0.5, samples: 4 };

// Occlusion (A46 card): see the header.
const OCC = { driftMax: 24, driftSigma: 10, diffLow: 9, diffHigh: 20, edgeLow: 6, edgeHigh: 14, grow: 2.2, growLow: 0.06, growHigh: 0.5 };
// Fingers (A44): OpenCV-style HSV (H 0..179, S and V 0..255).
const SKIN = { sMin: 108, vMin: 70, hMin: 3, hMax: 22, grow: 3, feather: 1 };
// The phone (A46): a landscape plane, 19.5 : 9.
const PHONE_LAND = {
  planeW: 520,
  planeH: 240,
  radius: 27, // the screen's corner radius in plane px (fitted)
  logoWidth: 0.62, // of the plane's width
  barWidths: [0.34, 0.27, 0.3], // of the plane's width
  barHeight: 8,
  barGap: 14,
  barStartGap: 18,
  samples: 8,
  insideMargin: 7, // plane px kept clear of the screen edge when fitting the surface
  degree: 3, // the glow of the screen is a cubic surface of the plane coordinates (10 terms)
  rejectBy: 7, // grey levels (mean of green and blue over the surface) that make a pixel not part of the plain screen when fitting
  blockThreshold: 5, // grey levels (mean of green and blue over the surface) that count as one of the model's pale blocks
  blockBox: { u0: 0.12, u1: 0.92, v0: 0.12, v1: 0.88 }, // where the blocks can be (of the plane), so the screen's edge glare is never taken for one
  blockMinArea: 150, // px
  blockGrow: 3, // px
  steamLow: 8, // grey levels of smooth paleness (mean of green and blue over the screen's surface) where the steam starts to take weight off the print
  steamHigh: 30,
  steamTake: 0.55, // the most weight it takes: the wisp is a haze in front of the logo, not an eraser
};

// ---------------------------------------------------------------------------------------------------------------------------------------------
// ffmpeg

function findTool(name) {
  const candidates = [process.env[`${name.toUpperCase()}_PATH`], name];
  if (process.env.LOCALAPPDATA) candidates.push(join(process.env.LOCALAPPDATA, 'Microsoft', 'WinGet', 'Links', `${name}.exe`));
  for (const candidate of candidates.filter(Boolean)) {
    if (spawnSync(candidate, ['-version'], { windowsHide: true }).status === 0) return candidate;
  }
  return null;
}
const ffmpeg = findTool('ffmpeg');
const ffprobe = findTool('ffprobe');
const BASE = ['-hide_banner', '-loglevel', 'error', '-nostdin', '-y'];

function probe(file) {
  const r = spawnSync(
    ffprobe,
    ['-v', 'error', '-select_streams', 'v:0', '-count_frames', '-show_entries', 'stream=width,height,r_frame_rate,nb_read_frames,pix_fmt', '-of', 'json', file],
    { encoding: 'utf8', windowsHide: true, maxBuffer: 16 * 1024 * 1024 },
  );
  if (r.status !== 0) throw new Error(`ffprobe failed on ${file}: ${r.stderr}`);
  const s = JSON.parse(r.stdout).streams[0];
  const [num, den] = s.r_frame_rate.split('/').map(Number);
  return { width: s.width, height: s.height, fps: num / den, frames: Number(s.nb_read_frames) };
}

/** Decodes the video to RGB24 frames (the stream's own colour matrix and range are honoured by ffmpeg). `only` = a Set of 0-based frame numbers, or null for all. */
async function* readFrames(file, info, only = null) {
  const frameBytes = info.width * info.height * 3;
  const select = only ? ['-vf', `select='${[...only].map((n) => `eq(n\\,${n})`).join('+')}'`, '-fps_mode', 'passthrough'] : [];
  const child = spawn(ffmpeg, [...BASE, '-i', file, '-map', '0:v:0', ...select, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  let stderr = '';
  child.stderr.on('data', (d) => {
    stderr += d;
  });
  const closed = new Promise((resolve) => child.on('close', resolve));
  let cur = Buffer.allocUnsafe(frameBytes);
  let fill = 0;
  for await (const chunk of child.stdout) {
    let off = 0;
    while (off < chunk.length) {
      const n = Math.min(chunk.length - off, frameBytes - fill);
      chunk.copy(cur, fill, off, off + n);
      fill += n;
      off += n;
      if (fill === frameBytes) {
        yield cur;
        cur = Buffer.allocUnsafe(frameBytes);
        fill = 0;
      }
    }
  }
  const code = await closed;
  if (code !== 0) throw new Error(`ffmpeg (decode) failed: ${stderr.trim().split('\n').slice(-4).join('\n')}`);
}

/** An ffmpeg that takes RGB24 frames on stdin and writes the MP4, with the audio of `audioFrom` copied unchanged. */
function startEncoder(outPath, audioFrom, info) {
  const args = [
    ...BASE,
    '-f',
    'rawvideo',
    '-pix_fmt',
    'rgb24',
    '-s',
    `${info.width}x${info.height}`,
    '-r',
    String(info.fps),
    '-i',
    '-',
    '-i',
    audioFrom,
    '-map',
    '0:v:0',
    '-map',
    '1:a:0?',
    '-vf',
    `scale=out_range=tv:out_color_matrix=bt601,format=yuv420p,${COLOUR_TAGS}`,
    '-c:v',
    'libx264',
    '-preset',
    ENCODE.preset,
    '-crf',
    String(ENCODE.crf),
    '-c:a',
    'copy',
    '-map_metadata',
    '-1',
    '-fflags',
    '+bitexact',
    '-flags:v',
    '+bitexact',
    '-movflags',
    '+faststart',
    '-f',
    'mp4',
    `${outPath}.part`,
  ];
  const child = spawn(ffmpeg, args, { stdio: ['pipe', 'ignore', 'pipe'], windowsHide: true });
  let stderr = '';
  child.stderr.on('data', (d) => {
    stderr += d;
  });
  const closed = new Promise((resolve) => child.on('close', resolve));
  child.stdin.on('error', () => {});
  return {
    async write(buffer) {
      if (!child.stdin.write(buffer)) await once(child.stdin, 'drain');
    },
    async finish() {
      child.stdin.end();
      const code = await closed;
      if (code !== 0) throw new Error(`ffmpeg (encode) failed: ${stderr.trim().split('\n').slice(-4).join('\n')}`);
      await rename(`${outPath}.part`, outPath);
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Small image helpers (Float32 planes over a bounding box)

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Separable max (or min) filter, square window of radius r (clamped at the edges). */
function rankFilter(src, w, h, r, pick) {
  const tmp = new Float32Array(src.length);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      let v = src[y * w + x];
      for (let k = Math.max(0, x - r); k <= Math.min(w - 1, x + r); k += 1) v = pick(v, src[y * w + k]);
      tmp[y * w + x] = v;
    }
  }
  const out = new Float32Array(src.length);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      let v = tmp[y * w + x];
      for (let k = Math.max(0, y - r); k <= Math.min(h - 1, y + r); k += 1) v = pick(v, tmp[k * w + x]);
      out[y * w + x] = v;
    }
  }
  return out;
}
const dilate = (src, w, h, r) => (r > 0 ? rankFilter(src, w, h, r, Math.max) : src);
const erode = (src, w, h, r) => (r > 0 ? rankFilter(src, w, h, r, Math.min) : src);

/** Luma of an RGB24 frame over the area's box. */
function lumaOver(data, imgW, area) {
  const out = new Float32Array(area.bw * area.bh);
  for (let y = 0; y < area.bh; y += 1) {
    for (let x = 0; x < area.bw; x += 1) {
      const o = ((area.y0 + y) * imgW + (area.x0 + x)) * 3;
      out[y * area.bw + x] = 0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2];
    }
  }
  return out;
}

/** Sobel gradient magnitude of a plane (edges clamped). */
function sobel(src, w, h) {
  const out = new Float32Array(src.length);
  const at = (x, y) => src[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))];
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const gx = at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1);
      const gy = at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1);
      out[y * w + x] = Math.hypot(gx, gy) / 8;
    }
  }
  return out;
}

/** OpenCV-style HSV (H 0..179, S and V 0..255) of one RGB pixel. */
function hsvOf(r, g, b) {
  const v = Math.max(r, g, b);
  const m = Math.min(r, g, b);
  const d = v - m;
  const s = v === 0 ? 0 : (255 * d) / v;
  let h = 0;
  if (d > 0) {
    if (v === r) h = (30 * (g - b)) / d;
    else if (v === g) h = 60 + (30 * (b - r)) / d;
    else h = 120 + (30 * (r - g)) / d;
    if (h < 0) h += 180;
  }
  return [h, s, v];
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// The card print

/** Where the card plane lands: a window of the plane, sized so the stack (QR, logo, words) is `alpha` of min(width, height) of the face, riding at `fy` of its height. */
function cardWindow(quad, plane, layout, alpha, fy) {
  const [TL, TR, BR, BL] = quad;
  const w = (dist(TL, TR) + dist(BL, BR)) / 2;
  const h = (dist(TL, BL) + dist(TR, BR)) / 2;
  const sc = (alpha * Math.min(w, h)) / layout.stack; // image px per plane unit
  const Ww = w / sc;
  const Hw = h / sc;
  const cy = layout.qrTop + layout.stack / 2;
  return { window: { x: plane.width / 2 - Ww / 2, y: cy - fy * Hw, w: Ww, h: Hw }, w, h, sc };
}

const cornersOf = (quad) => ({ TL: quad[0], TR: quad[1], BR: quad[2], BL: quad[3] });

/** A46: the weight (0..1) of the print over the card's area: 0 where the tray, the thali, a hand or steam is in front of the clean card. */
function occluderWeight(frame, imgW, area, refA, refB, t, lumaRefGrad) {
  const { bw, bh } = area;
  const n = bw * bh;
  // 1. difference to the clean card (a mix of the first and the last frame), per channel
  const delta = [new Float32Array(n), new Float32Array(n), new Float32Array(n)];
  const known = new Float32Array(n);
  const lum = new Float32Array(n);
  for (let y = 0; y < bh; y += 1) {
    for (let x = 0; x < bw; x += 1) {
      const i = y * bw + x;
      const o = ((area.y0 + y) * imgW + (area.x0 + x)) * 3;
      let big = 0;
      for (let c = 0; c < 3; c += 1) {
        const ref = refA[i * 3 + c] * (1 - t) + refB[i * 3 + c] * t;
        delta[c][i] = frame[o + c] - ref;
        big = Math.max(big, Math.abs(delta[c][i]));
      }
      known[i] = big < OCC.driftMax ? 1 : 0;
      lum[i] = 0.299 * frame[o] + 0.587 * frame[o + 1] + 0.114 * frame[o + 2];
    }
  }
  // 2. the card's own light drifts a little (a few grey levels, more in the blue): follow it with a smooth correction from the pixels that look clean
  const drift = delta.map((d) => diffuse(d, known, bw, bh, OCC.driftSigma));
  const occl = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    let d = 0;
    for (let c = 0; c < 3; c += 1) d = Math.max(d, Math.abs(delta[c][i] - drift[c][i]));
    occl[i] = smoothstep(OCC.diffLow, OCC.diffHigh, d);
  }
  // 3. edges that the clean card does not have
  const grad = sobel(gaussianBlur(lum, bw, bh, 1), bw, bh);
  for (let i = 0; i < n; i += 1) occl[i] = Math.max(occl[i], smoothstep(OCC.edgeLow, OCC.edgeHigh, grad[i] - lumaRefGrad[i]));
  // 4. grow it a few px with round corners and fill the small holes of the metal tray, then feather
  const grown = gaussianBlur(occl, bw, bh, OCC.grow);
  const weight = new Float32Array(n);
  for (let i = 0; i < n; i += 1) weight[i] = 1 - smoothstep(OCC.growLow, OCC.growHigh, grown[i]);
  return weight;
}

/** A44: the weight of the print over the card's area: 0 on the owner's thumb and fingers (skin-coloured pixels, grown and feathered). */
function skinWeight(frame, imgW, area) {
  const { bw, bh } = area;
  const skin = new Float32Array(bw * bh);
  for (let y = 0; y < bh; y += 1) {
    for (let x = 0; x < bw; x += 1) {
      const o = ((area.y0 + y) * imgW + (area.x0 + x)) * 3;
      const [h, s, v] = hsvOf(frame[o], frame[o + 1], frame[o + 2]);
      if (s >= SKIN.sMin && v >= SKIN.vMin && h >= SKIN.hMin && h <= SKIN.hMax) skin[y * bw + x] = 1;
    }
  }
  const soft = gaussianBlur(dilate(skin, bw, bh, SKIN.grow), bw, bh, SKIN.feather);
  const weight = new Float32Array(bw * bh);
  for (let i = 0; i < weight.length; i += 1) weight[i] = 1 - Math.min(1, soft[i] * 1.5);
  return weight;
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// The phone print (A46)

async function buildLandscapePhonePlane(sharp) {
  const { planeW: W, planeH: H } = PHONE_LAND;
  const plane = newPlane(W, H);
  const logo = await logoCoverage(sharp, Math.round(PHONE_LAND.logoWidth * W));
  const barsHeight = 3 * PHONE_LAND.barHeight + 2 * PHONE_LAND.barGap;
  const stack = logo.height + PHONE_LAND.barStartGap + barsHeight;
  const logoTop = Math.round((H - stack) * 0.46); // a little above the middle, as on the still
  blit(plane, logo.cov, logo.width, logo.height, Math.round((W - logo.width) / 2), logoTop);
  const rel = PHONE.barOpacity / PHONE.logoOpacity; // the whole plane has ONE colour and ONE opacity: the bars are pre-scaled
  const bars = newPlane(W, H);
  let y = logoTop + logo.height + PHONE_LAND.barStartGap;
  for (const w of PHONE_LAND.barWidths) {
    const bw = Math.round(w * W);
    fillRoundedBar(bars, Math.round((W - bw) / 2), y, bw, PHONE_LAND.barHeight);
    y += PHONE_LAND.barHeight + PHONE_LAND.barGap;
  }
  for (let i = 0; i < bars.cov.length; i += 1) {
    const c = bars.cov[i] * rel;
    if (c > 0) plane.cov[i] = 1 - (1 - plane.cov[i]) * (1 - c);
  }
  return plane;
}

/** Signed distance (plane px, negative inside) of a rounded rectangle centred in the plane. */
function roundRectDistance(u, v, W, H, r) {
  const dx = Math.abs(u - W / 2) - (W / 2 - r);
  const dy = Math.abs(v - H / 2) - (H / 2 - r);
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r;
}

/** Everything about the phone's screen that does not change from frame to frame: the plane coordinates of its pixels, which are inside, and the polynomial terms. */
function buildScreenContext(quad, imgW, imgH) {
  const { planeW: W, planeH: H } = PHONE_LAND;
  const order = [quad[0], quad[1], quad[2], quad[3]];
  const hom = solveHomography(order, [[0, 0], [W, 0], [W, H], [0, H]]);
  const pad = 4;
  const x0 = Math.max(0, Math.floor(Math.min(...order.map((p) => p[0]))) - pad);
  const x1 = Math.min(imgW - 1, Math.ceil(Math.max(...order.map((p) => p[0]))) + pad);
  const y0 = Math.max(0, Math.floor(Math.min(...order.map((p) => p[1]))) - pad);
  const y1 = Math.min(imgH - 1, Math.ceil(Math.max(...order.map((p) => p[1]))) + pad);
  const bw = x1 - x0 + 1;
  const bh = y1 - y0 + 1;
  const nTerms = ((PHONE_LAND.degree + 1) * (PHONE_LAND.degree + 2)) / 2;
  const terms = new Float32Array(bw * bh * nTerms);
  const inside = new Uint8Array(bw * bh);
  const plane = new Float32Array(bw * bh * 2);
  for (let y = 0; y < bh; y += 1) {
    for (let x = 0; x < bw; x += 1) {
      const [u, v] = applyHomography(hom, x0 + x + 0.5, y0 + y + 0.5);
      const i = y * bw + x;
      const nu = (u - W / 2) / (W / 2);
      const nv = (v - H / 2) / (H / 2);
      let k = i * nTerms;
      for (let a = 0; a <= PHONE_LAND.degree; a += 1) for (let b = 0; a + b <= PHONE_LAND.degree; b += 1) terms[k++] = nu ** a * nv ** b;
      plane[i * 2] = u;
      plane[i * 2 + 1] = v;
      inside[i] = roundRectDistance(u, v, W, H, PHONE_LAND.radius) < -PHONE_LAND.insideMargin ? 1 : 0;
    }
  }
  return { x0, y0, bw, bh, terms, nTerms, inside, plane };
}

/** Least-squares polynomial surface per channel over the pixels with valid > 0, fitted again a few times without the pixels that stand out (the model's blocks, steam). */
function fitSurface(frame, imgW, ctx, valid) {
  const { x0, y0, bw, bh, terms, nTerms } = ctx;
  const n = bw * bh;
  const px = (i, c) => frame[((y0 + Math.floor(i / bw)) * imgW + (x0 + (i % bw))) * 3 + c];
  let weights = Float32Array.from(valid, (v) => (v ? 1 : 0));
  let coefs = null;
  for (let pass = 0; pass < 4; pass += 1) {
    coefs = [0, 1, 2].map((c) => {
      const A = Array.from({ length: nTerms }, () => new Array(nTerms).fill(0));
      const b = new Array(nTerms).fill(0);
      for (let i = 0; i < n; i += 1) {
        if (!weights[i]) continue;
        const val = px(i, c);
        for (let r = 0; r < nTerms; r += 1) {
          const tr = terms[i * nTerms + r];
          b[r] += tr * val;
          for (let k = r; k < nTerms; k += 1) A[r][k] += tr * terms[i * nTerms + k];
        }
      }
      for (let r = 0; r < nTerms; r += 1) for (let k = 0; k < r; k += 1) A[r][k] = A[k][r];
      return solveLinear(A, b);
    });
    const next = new Float32Array(n);
    for (let i = 0; i < n; i += 1) {
      if (!valid[i]) continue;
      let sg = 0;
      let sb = 0;
      for (let k = 0; k < nTerms; k += 1) {
        sg += coefs[1][k] * terms[i * nTerms + k];
        sb += coefs[2][k] * terms[i * nTerms + k];
      }
      next[i] = Math.abs((px(i, 1) - sg + (px(i, 2) - sb)) / 2) < PHONE_LAND.rejectBy ? 1 : 0;
    }
    weights = next;
  }
  return coefs.map((coef) => {
    const out = new Float32Array(n);
    for (let i = 0; i < n; i += 1) {
      let sum = 0;
      for (let k = 0; k < nTerms; k += 1) sum += coef[k] * terms[i * nTerms + k];
      out[i] = sum;
    }
    return out;
  });
}

/** Normalised convolution: the smooth field of `values` known only where `known` > 0 (Gaussian sigma px), defined everywhere. */
function diffuse(values, known, w, h, sigma) {
  const num = new Float32Array(values.length);
  for (let i = 0; i < num.length; i += 1) num[i] = values[i] * known[i];
  const a = gaussianBlur(num, w, h, sigma);
  const b = gaussianBlur(known, w, h, sigma);
  const out = new Float32Array(values.length);
  for (let i = 0; i < out.length; i += 1) out[i] = b[i] > 1e-3 ? a[i] / b[i] : 0;
  return out;
}

/** The static mask of the model's pale blocks, found on the first frame: compact regions of the screen that are paler (green and blue) than the smooth surface. */
function findBlocks(frame, imgW, ctx) {
  const { x0, y0, bw, bh, inside, plane } = ctx;
  const surface = fitSurface(frame, imgW, ctx, inside);
  const box = PHONE_LAND.blockBox;
  const raw = new Float32Array(bw * bh);
  for (let i = 0; i < raw.length; i += 1) {
    if (!inside[i]) continue;
    const u = plane[i * 2] / PHONE_LAND.planeW;
    const v = plane[i * 2 + 1] / PHONE_LAND.planeH;
    if (u < box.u0 || u > box.u1 || v < box.v0 || v > box.v1) continue;
    const o = ((y0 + Math.floor(i / bw)) * imgW + (x0 + (i % bw))) * 3;
    const d = (frame[o + 1] - surface[1][i] + (frame[o + 2] - surface[2][i])) / 2;
    if (Math.abs(d) > PHONE_LAND.blockThreshold) raw[i] = 1;
  }
  const closed = erode(dilate(raw, bw, bh, 2), bw, bh, 1);
  // keep only the compact regions (8-connected, big enough): specks along the edge are not blocks
  const label = new Uint8Array(bw * bh);
  const keep = new Float32Array(bw * bh);
  let regions = 0;
  for (let start = 0; start < label.length; start += 1) {
    if (!closed[start] || label[start]) continue;
    const stack = [start];
    const members = [];
    label[start] = 1;
    while (stack.length) {
      const i = stack.pop();
      members.push(i);
      const x = i % bw;
      const y = Math.floor(i / bw);
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= bw || ny >= bh) continue;
          const j = ny * bw + nx;
          if (closed[j] && !label[j]) {
            label[j] = 1;
            stack.push(j);
          }
        }
      }
    }
    if (members.length >= PHONE_LAND.blockMinArea) {
      regions += 1;
      for (const i of members) keep[i] = 1;
    }
  }
  const grown = dilate(keep, bw, bh, PHONE_LAND.blockGrow);
  const hard = new Float32Array(bw * bh);
  for (let i = 0; i < hard.length; i += 1) hard[i] = inside[i] ? grown[i] : 0;
  return { hard, soft: gaussianBlur(hard, bw, bh, 1), regions };
}

/** Paints the model's blocks out of this frame (in place) and returns the weight of the print (lower where steam crosses the screen). */
function cleanScreen(frame, imgW, ctx, blocks) {
  const { x0, y0, bw, bh, inside } = ctx;
  const n = bw * bh;
  const known = new Float32Array(n);
  for (let i = 0; i < n; i += 1) known[i] = inside[i] && !blocks.hard[i] ? 1 : 0;
  const surface = fitSurface(frame, imgW, ctx, known);
  const smooth = [];
  for (let c = 0; c < 3; c += 1) {
    const resid = new Float32Array(n);
    for (let i = 0; i < n; i += 1) if (known[i]) resid[i] = frame[((y0 + Math.floor(i / bw)) * imgW + (x0 + (i % bw))) * 3 + c] - surface[c][i];
    smooth.push(diffuse(resid, known, bw, bh, 4));
  }
  for (let i = 0; i < n; i += 1) {
    const a = blocks.soft[i];
    if (a <= 0.002) continue;
    const o = ((y0 + Math.floor(i / bw)) * imgW + (x0 + (i % bw))) * 3;
    for (let c = 0; c < 3; c += 1) {
      const target = surface[c][i] + smooth[c][i];
      frame[o + c] = Math.max(0, Math.min(255, Math.round(frame[o + c] * (1 - a) + target * a)));
    }
  }
  // steam: the smooth, paler-than-the-screen residual (green and blue)
  const steam = new Float32Array(n);
  for (let i = 0; i < n; i += 1) steam[i] = (smooth[1][i] + smooth[2][i]) / 2;
  const blurred = gaussianBlur(steam, bw, bh, 2);
  const weight = new Float32Array(n);
  for (let i = 0; i < n; i += 1) weight[i] = 1 - PHONE_LAND.steamTake * smoothstep(PHONE_LAND.steamLow, PHONE_LAND.steamHigh, blurred[i]);
  return weight;
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Check pictures

async function writeCheck(sharp, name, frameNo, frame, info, area, scale, label) {
  const pad = 14;
  const left = Math.max(0, area.x0 - pad);
  const top = Math.max(0, area.y0 - pad);
  const width = Math.min(info.width - left, area.bw + 2 * pad);
  const height = Math.min(info.height - top, area.bh + 2 * pad);
  await sharp(frame, { raw: { width: info.width, height: info.height, channels: 3 } })
    .extract({ left, top, width, height })
    .resize(Math.round(width * scale), Math.round(height * scale), { kernel: 'lanczos3' })
    .png()
    .toFile(join(CHECK_DIR, `bake-video-${name}-f${String(frameNo).padStart(3, '0')}${label}.png`));
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// The jobs

async function bakeA46(sharp, options) {
  const quads = JSON.parse(await readFile(QUAD_FILE, 'utf8')).a46;
  const clip = CLIPS.a46;
  const src = join(ORIG_DIR, clip.file);
  const info = probe(src);
  const last = info.frames - 1;
  const { plane: cardPlane, layout } = await buildCardPlane(sharp, VIDEO_CARD);
  const cardQuad = quads.card;
  const win = cardWindow(cardQuad, cardPlane, layout, clip.alpha, clip.fy);
  const cardArea = warpCoverage(cardPlane, cornersOf(cardQuad), VIDEO_CARD.samples, info.width, info.height, { window: win.window, blurSigma: VIDEO_BLUR });
  const phonePlane = await buildLandscapePhonePlane(sharp);
  const phoneArea = warpCoverage(phonePlane, cornersOf(quads.phone), PHONE_LAND.samples, info.width, info.height, { blurSigma: VIDEO_BLUR });
  const screen = buildScreenContext(quads.phone, info.width, info.height);

  // two clean reference frames for the card: the first and the last (the glow drifts slowly between them)
  const refs = [];
  for await (const f of readFrames(src, info, new Set([0, last]))) refs.push(f);
  if (refs.length !== 2) throw new Error(`expected 2 reference frames, got ${refs.length}`);
  const cut = (frame) => {
    const out = new Float32Array(cardArea.bw * cardArea.bh * 3);
    for (let y = 0; y < cardArea.bh; y += 1) {
      for (let x = 0; x < cardArea.bw; x += 1) {
        const o = ((cardArea.y0 + y) * info.width + (cardArea.x0 + x)) * 3;
        const i = y * cardArea.bw + x;
        out[i * 3] = frame[o];
        out[i * 3 + 1] = frame[o + 1];
        out[i * 3 + 2] = frame[o + 2];
      }
    }
    return out;
  };
  const refA = cut(refs[0]);
  const refB = cut(refs[1]);
  const refGrad = sobel(gaussianBlur(lumaOver(refs[0], info.width, cardArea), cardArea.bw, cardArea.bh, 1), cardArea.bw, cardArea.bh);
  const blocks = findBlocks(refs[0], info.width, screen);
  console.log(`  A46: card face ${win.w.toFixed(1)} x ${win.h.toFixed(1)} px, print scale ${win.sc.toFixed(4)} px per plane unit (QR ${(layout.qrSize * win.sc).toFixed(0)} px); phone screen: ${blocks.regions} blocks (${blocks.hard.reduce((a, v) => a + v, 0)} px) painted out`);

  const encoder = options.encode ? startEncoder(join(OUT_DIR, clip.file), src, info) : null;
  let n = 0;
  for await (const frame of readFrames(src, info)) {
    const t = last > 0 ? n / last : 0;
    const frameNo = n + 1;
    if (!options.onlyFrames || options.onlyFrames.has(frameNo)) {
      const cardMask = occluderWeight(frame, info.width, cardArea, refA, refB, t, refGrad);
      const phoneMask = cleanScreen(frame, info.width, screen, blocks);
      composite(frame, 3, info.width, cardArea, 'multiply', INK_RGB, INK_DENSITY, { mask: cardMask, tooth: null });
      composite(frame, 3, info.width, { ...phoneArea }, 'normal', PAPER_RGB, PHONE.logoOpacity, { mask: resample(phoneMask, screen, phoneArea), tooth: null });
      if (options.checks && clip.checks.includes(frameNo)) {
        await writeCheck(sharp, 'a46-card', frameNo, frame, info, cardArea, 3, '');
        await writeCheck(sharp, 'a46-phone', frameNo, frame, info, phoneArea, 5, '');
      }
    }
    if (encoder) await encoder.write(frame);
    n += 1;
  }
  if (encoder) await encoder.finish();
  return n;
}

/** Moves a plane defined over the screen context's box onto the phone coverage's box (both are boxes of the same image). */
function resample(plane, ctx, area) {
  const out = new Float32Array(area.bw * area.bh).fill(1);
  for (let y = 0; y < area.bh; y += 1) {
    for (let x = 0; x < area.bw; x += 1) {
      const sx = area.x0 + x - ctx.x0;
      const sy = area.y0 + y - ctx.y0;
      if (sx >= 0 && sy >= 0 && sx < ctx.bw && sy < ctx.bh) out[y * area.bw + x] = plane[sy * ctx.bw + sx];
    }
  }
  return out;
}

async function bakeA44(sharp, options) {
  const quads = JSON.parse(await readFile(QUAD_FILE, 'utf8')).a44.frames;
  const clip = CLIPS.a44;
  const src = join(ORIG_DIR, clip.file);
  const info = probe(src);
  if (quads.length !== info.frames) throw new Error(`the quad file has ${quads.length} frames, the clip has ${info.frames}`);
  const { plane, layout } = await buildCardPlane(sharp, VIDEO_CARD);
  const encoder = options.encode ? startEncoder(join(OUT_DIR, clip.file), src, info) : null;
  let n = 0;
  let minRatio = 99;
  for await (const frame of readFrames(src, info)) {
    const frameNo = n + 1;
    if (!options.onlyFrames || options.onlyFrames.has(frameNo)) {
      const quad = quads[n];
      const win = cardWindow(quad, plane, layout, clip.alpha, clip.fy);
      const ratio = win.w / win.h;
      minRatio = Math.min(minRatio, ratio);
      const fade = smoothstep(0.3, 0.5, ratio); // 0 when the face is edge-on
      if (fade > 0.001) {
        const area = warpCoverage(plane, cornersOf(quad), VIDEO_CARD.samples, info.width, info.height, { window: win.window, blurSigma: VIDEO_BLUR });
        const mask = skinWeight(frame, info.width, area);
        composite(frame, 3, info.width, area, 'multiply', INK_RGB, INK_DENSITY * fade, { mask, tooth: null });
        if (options.checks && clip.checks.includes(frameNo)) await writeCheck(sharp, 'a44-card', frameNo, frame, info, area, 3, '');
      }
    }
    if (encoder) await encoder.write(frame);
    n += 1;
  }
  if (encoder) await encoder.finish();
  console.log(`  A44: tracked card quad in ${n} frames, smallest width/height of the face ${minRatio.toFixed(2)} (the print fades under 0.5)`);
  return n;
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Main

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    console.log('Usage: node scripts/art/bake-video-prints.mjs [--only a44,a46] [--no-encode] [--no-checks] [--frames 1,20,30]\nSee the header of the script.');
    return 0;
  }
  if (!ffmpeg || !ffprobe) {
    console.error('ffmpeg and ffprobe were not found on PATH (or FFMPEG_PATH / FFPROBE_PATH).');
    return 1;
  }
  const flagValue = (name) => {
    const i = args.indexOf(name);
    return i >= 0 ? args[i + 1] : null;
  };
  const only = flagValue('--only') ? flagValue('--only').toLowerCase().split(',') : Object.keys(CLIPS);
  const framesFlag = flagValue('--frames');
  const options = {
    encode: !args.includes('--no-encode') && !framesFlag,
    checks: !args.includes('--no-checks'),
    onlyFrames: framesFlag ? new Set(framesFlag.split(',').map(Number)) : null,
  };
  if (options.onlyFrames) for (const key of only) CLIPS[key].checks = [...options.onlyFrames];
  const sharp = await loadSharp();
  await mkdir(ORIG_DIR, { recursive: true });
  await mkdir(OUT_DIR, { recursive: true });
  await mkdir(CHECK_DIR, { recursive: true });
  for (const key of only) {
    const clip = CLIPS[key];
    if (!clip) {
      console.error(`unknown clip "${key}" (a44, a46)`);
      return 2;
    }
    const original = join(ORIG_DIR, clip.file);
    if (!existsSync(original)) {
      const current = join(OUT_DIR, clip.file);
      if (!existsSync(current)) {
        console.error(`${clip.file}: not in ${ORIG_DIR} and not in ${OUT_DIR}.`);
        return 1;
      }
      await copyFile(current, original); // first run: keep the unprinted clip (never overwritten afterwards)
      console.log(`${clip.file}: unprinted clip kept in scratch-art/clips-src-original/`);
    }
    const began = performance.now();
    console.log(`${key.toUpperCase()} ${clip.file}`);
    const frames = key === 'a46' ? await bakeA46(sharp, options) : await bakeA44(sharp, options);
    console.log(`  ${frames} frames ${options.encode ? `printed and encoded -> scratch-art/clips-src/${clip.file}` : 'checked (nothing encoded)'} in ${((performance.now() - began) / 1000).toFixed(1)} s`);
  }
  return 0;
}

process.exitCode = await main();
