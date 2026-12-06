#!/usr/bin/env node
// Bake our OWN print onto three of the owner's AI pictures, so every crop of them carries it (docs/website/assets/art-pipeline.md, rule C4: the AI pictures
// hold no AI-made text or logos; the QR pattern, the logo and the words are ours, drawn here with code).
//
//   node scripts/art/bake-prints.mjs            prints what changed (a stamp in scratch-art/checks/ remembers the inputs), about 1 s
//   node scripts/art/bake-prints.mjs --force    prints again regardless
//   then:  node scripts/art/process-stills.mjs --src scratch-art/source      (it re-processes only the changed files)
//
// READS   scratch-art/source-original/A12_tent_blank.png, A13_tent_glow.png, A18_plate_phone.png (the untouched AI pictures; copied there from
//         scratch-art/source/ on the first run if they are missing, and never overwritten: the script always starts from them, so it is idempotent).
// WRITES  scratch-art/source/<same names>   the printed pictures (the story and the art pipeline refer to these slots), and
//         scratch-art/checks/bake-<slot>-printed.png  (the printed area, zoomed) and bake-<slot>-corners.png (the ORIGINAL with the measured quad drawn) to look at.
// Everything under scratch-art/ is git-ignored. Nothing outside the quad of the card face / phone screen is touched (pixels with no print keep their exact bytes).
//
// WHAT IS PRINTED
//  * A12 (blank card) and A13 (the same card glowing saffron): on the card's front face, in dark ink, MULTIPLIED into the card's own lighting
//    (result = base * (1 - a) + base * ink * a): the 21 x 21 QR-LOOKING pattern (three finder squares, timing lines, a seeded fill, same idea as
//    src/site/sections/QrPattern.tsx; it does NOT scan), the Restonu logo (public/brand/restonu-logo.png, its wordmark + steaming cloche without the small
//    tagline, in ONE ink colour: black letters and the orange disc become ink, the cream cloche and the transparent area become paper) and "SCAN KARO" in a bold sans.
//  * A18 (the phone on the counter): on the saffron SCREEN, in paper-white (NORMAL blend, light on a lit screen): the logo at 92% and three tiny rounded
//    "menu row" bars at 40%, so it reads as an app screen.
// Everything is drawn flat on a rectangle (the "plane") and mapped onto the object with a perspective warp (homography) from the four measured corners,
// with a 4x4 (card) / 8x8 (phone) supersample per output pixel, then a 0.4 px Gaussian blur on the coverage so it has the photo's softness. On the card the ink
// also keeps 97% density and takes a little less on the paper's raised fibres (PAPER_TOOTH), so the card's own grain shows through the print.
//
// THE CORNERS (source pixels, continuous coordinates, measured by zooming the pictures 6x with a 10 px grid; TL, TR, BR, BL as seen)
//  * card face, A12 and A13 (the two pictures are the same shot, the face is identical): TL (129,482) TR (802,483) BR (745,1052) BL (56,997). The top edge is the fold,
//    horizontal; the side edges lean left going down; the bottom is where the steel foot's lip covers the card (it slopes down to the right, which is the
//    perspective of the foot, so the quad is projectively consistent). The card is read as 1.25 : 1 (the face is almost square on to the camera, so the plane
//    keeps the picture's own proportions: 680 x 545 px).
//  * phone screen, A18: the four edges of the flat saffron area were fitted by least squares (residual 0.2 to 0.3 px) and intersected:
//    TL (336.1,976.6) TR (446.7,955.6) BR (573.3,1037.2) BL (449.8,1062.1) (the phone lies with its charging port on the BR-BL edge, so that is the screen's bottom).
//    The screen is read as a 9 : 19.5 phone (0.4615), the foreshortening of the long side is what the homography undoes.
//
// The drawing code (QR pattern, logo and text coverage, the planes, the homography warp, the composite) lives in scripts/art/lib-print.mjs, which
// scripts/art/bake-video-prints.mjs uses too for the clips A44 and A46. Moving it there did not change a pixel of what this script prints.
import { copyFile, mkdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { REPO_ROOT, loadSharp, writeFileAtomic } from './lib.mjs';
import { CARD, INK, INK_DENSITY, LOGO_FILE, PAPER, PHONE, buildCardPlane, buildPhonePlane, composite, hexToRgb, warpCoverage } from './lib-print.mjs';

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Settings

const SRC_DIR = join(REPO_ROOT, 'scratch-art', 'source');
const ORIG_DIR = join(REPO_ROOT, 'scratch-art', 'source-original');
const CHECK_DIR = join(REPO_ROOT, 'scratch-art', 'checks');
const STAMP_FILE = join(CHECK_DIR, 'bake-prints.stamp.json');
const LIB_FILE = join(fileURLToPath(import.meta.url), '..', 'lib-print.mjs');
const SELF_FILE = fileURLToPath(import.meta.url);

const CARD_CORNERS = { TL: [129, 482], TR: [802, 483], BR: [745, 1052], BL: [56, 997] };
const PHONE_CORNERS = { TL: [336.1, 976.6], TR: [446.7, 955.6], BR: [573.3, 1037.2], BL: [449.8, 1062.1] };

const JOBS = [
  { slot: 'a12_tent_blank', file: 'A12_tent_blank.png', kind: 'card', corners: CARD_CORNERS },
  { slot: 'a13_tent_glow', file: 'A13_tent_glow.png', kind: 'card', corners: CARD_CORNERS },
  { slot: 'a18_plate_phone', file: 'A18_plate_phone.png', kind: 'phone', corners: PHONE_CORNERS },
];

const sha1 = (data) => createHash('sha1').update(data).digest('hex');

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Checks to look at

async function writeChecks(sharp, job, original, printed, w, h, corners) {
  const pts = [corners.TL, corners.TR, corners.BR, corners.BL];
  const pad = 24;
  const left = Math.max(0, Math.floor(Math.min(...pts.map((p) => p[0]))) - pad);
  const top = Math.max(0, Math.floor(Math.min(...pts.map((p) => p[1]))) - pad);
  const right = Math.min(w, Math.ceil(Math.max(...pts.map((p) => p[0]))) + pad);
  const bottom = Math.min(h, Math.ceil(Math.max(...pts.map((p) => p[1]))) + pad);
  const cw = right - left;
  const ch = bottom - top;
  const scale = job.kind === 'phone' ? 5 : 2;
  const crop = { left, top, width: cw, height: ch };
  const raw = { raw: { width: w, height: h, channels: 3 } };
  await sharp(printed, raw).extract(crop).resize(cw * scale, ch * scale, { kernel: 'lanczos3' }).png().toFile(join(CHECK_DIR, `bake-${job.slot}-printed.png`));
  const outline = pts.map((p) => `${((p[0] - left) * scale).toFixed(1)},${((p[1] - top) * scale).toFixed(1)}`).join(' ');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cw * scale}" height="${ch * scale}"><polygon points="${outline}" fill="none" stroke="#00ffff" stroke-width="1.5"/></svg>`;
  await sharp(original, raw)
    .extract(crop)
    .resize(cw * scale, ch * scale, { kernel: 'lanczos3' })
    .composite([{ input: Buffer.from(svg) }])
    .png()
    .toFile(join(CHECK_DIR, `bake-${job.slot}-corners.png`));
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Main

async function readStamp() {
  try {
    return JSON.parse(await readFile(STAMP_FILE, 'utf8'));
  } catch {
    return { slots: {} };
  }
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    console.log('Usage: node scripts/art/bake-prints.mjs [--force]\nPrints our QR pattern, logo and "SCAN KARO" on the tent card (A12, A13) and the logo on the phone screen (A18).\nSee the header of the script.');
    return;
  }
  const force = args.includes('--force');
  const sharp = await loadSharp();
  await mkdir(ORIG_DIR, { recursive: true });
  await mkdir(CHECK_DIR, { recursive: true });
  const stamp = await readStamp();
  const common = sha1(Buffer.concat([await readFile(SELF_FILE), await readFile(LIB_FILE), await readFile(LOGO_FILE)]));

  let failed = false;
  for (const job of JOBS) {
    const originalPath = join(ORIG_DIR, job.file);
    const outPath = join(SRC_DIR, job.file);
    if (!existsSync(originalPath)) {
      if (!existsSync(outPath)) {
        console.error(`${job.file}: not in ${ORIG_DIR} and not in ${SRC_DIR}.`);
        failed = true;
        continue;
      }
      // First run: keep the untouched picture. Refuse to copy a picture that is our own printed output (it would become the "original").
      const have = sha1(await readFile(outPath));
      if (stamp.slots?.[job.slot]?.outSha1 === have) {
        console.error(`${job.file}: the original is missing and scratch-art/source/ holds the PRINTED picture; restore the original into ${ORIG_DIR}.`);
        failed = true;
        continue;
      }
      await copyFile(outPath, originalPath);
      console.log(`${job.file}: original kept in scratch-art/source-original/`);
    }
    const originalBytes = await readFile(originalPath);
    const inputHash = sha1(Buffer.concat([originalBytes, Buffer.from(common)]));
    if (!force && existsSync(outPath) && stamp.slots?.[job.slot]?.inputHash === inputHash && stamp.slots[job.slot].outSha1 === sha1(await readFile(outPath))) {
      console.log(`${job.slot}: up to date (use --force to print again)`);
      continue;
    }

    const { data: original, info } = await sharp(originalBytes).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const { width: w, height: h, channels } = info;
    if (channels !== 3) throw new Error(`${job.file}: expected 3 channels, got ${channels}`);
    const printed = Buffer.from(original);

    let touched;
    let note;
    if (job.kind === 'card') {
      const { plane, layout } = await buildCardPlane(sharp);
      const area = warpCoverage(plane, job.corners, CARD.samples, w, h);
      touched = composite(printed, channels, w, area, 'multiply', hexToRgb(INK), INK_DENSITY);
      note = `QR ${layout.qrSize} px (module ${layout.module}), stack ${layout.stack} of ${CARD.planeH} plane px, margins top ${layout.topMargin} bottom ${layout.bottomMargin}`;
    } else {
      const { plane, layout } = await buildPhonePlane(sharp);
      const area = warpCoverage(plane, job.corners, PHONE.samples, w, h);
      touched = composite(printed, channels, w, area, 'normal', hexToRgb(PAPER), PHONE.logoOpacity);
      note = `logo ${layout.logoWidth}x${layout.logoHeight} plane px, rows end at ${layout.barsEnd} of ${PHONE.planeH}`;
    }

    const png = await sharp(printed, { raw: { width: w, height: h, channels } }).png({ compressionLevel: 9 }).toBuffer();
    await writeFileAtomic(outPath, png);
    await writeChecks(sharp, job, original, printed, w, h, job.corners);
    stamp.slots ??= {};
    stamp.slots[job.slot] = { inputHash, outSha1: sha1(png), date: new Date().toISOString().slice(0, 10) };
    console.log(`${job.slot}: printed ${touched} px (${note}) -> scratch-art/source/${job.file}, checks in scratch-art/checks/bake-${job.slot}-*.png`);
  }
  await writeFileAtomic(STAMP_FILE, `${JSON.stringify(stamp, null, 2)}\n`);
  if (failed) process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
