/* library/src/communication/m3-progress-linear.js — THE KIT'S OWN LINEAR-PROGRESS GEOMETRY (G7/P1).
   Enumerated from the .fig: 36 symbols = determinate 24 (Type=Flat/Wave × Thickness=4/8 dp ×
   Progress 0/10/20/50/80/100, nodes 7998…8280) + stepped 12 (… × Step 0/1/2, nodes 8285…8426), plus
   the 10 building blocks (Track/Stop/Segment-flat × Width 4/8 · Segment-wave × Thickness 4/8 ×
   Wavelength 40/20). The ADJACENT circular set (8460…8522) is a DIFFERENT component — its progress
   stops are 0/10/30/50/80/100, not 20 (#191's trap; see feedback/README.md).

   Wave paths are transcribed VERBATIM from the wave building blocks — the filled outline of the kit's
   stroked sine, one seamless tile per (thickness × wavelength). Never redrawn.

   Measured constants (from the variant renders, not one rule):
   · frame 404 × 12 · root gap 6 · side padding 2 when 0 < P < 100, NONE at P=0/100 and in steps
   · track shape: t4 → height 4, radius 8, top 4 · t8 → height 8, radius 3, top 2 — secondary-container
   · stop: 4 × 4 dot in a 6 × 8 box at the right edge (top 2), radius full (t4) / 3 (t8) — primary
   · active width at P: P/100 × (content − stop 4), content = frame − 2·2 (P10 → 39.6 vs file 39.606,
     P50 → 198 vs 198.03)
   · track-and-stop region pads 6 inline — that padding IS the 6 dp gap the kit draws
   · step keyframes (fractions of the 404 frame): f0 = all track · f1 = lead 46.229 / active 120.597 ·
     f2 = lead 86.428 / active 241.194 — the indeterminate sweep's own frames. */

export const LINEAR_MEASURED = {
  frame: 404, height: 12, gap: 6, sidePad: 2, trackPad: 6,
  track: { 4: { h: 4, r: 8, top: 4 }, 8: { h: 8, r: 3, top: 2 } },
  stop: { w: 4, h: 4, boxW: 6, boxH: 8, boxTop: 2, r: { 4: 999, 8: 3 } },
  waveTile: { 40: 40, 20: 20 },
  steps: [
    { lead: 0, active: 0 },
    { lead: 46.229 / 404, active: 120.597 / 404 },
    { lead: 86.428 / 404, active: 241.194 / 404 }
  ]
};

export const WAVE_PATHS = {
  '4:40': 'M 38.971 7.715 C 39.918 8.283 41.147 7.976 41.715 7.029 C 42.283 6.082 41.976 4.853 41.029 4.285 L 38.971 7.715 Z M 21.029 7.715 C 26.551 4.402 33.449 4.402 38.971 7.715 L 41.029 4.285 C 34.24 0.212 25.76 0.212 18.971 4.285 L 21.029 7.715 Z M 18.971 4.285 C 13.449 7.598 6.551 7.598 1.029 4.285 L -1.029 7.715 C 5.76 11.788 14.24 11.788 21.029 7.715 L 18.971 4.285 Z',
  '8:40': 'M 37.942 9.43 C 39.836 10.567 42.293 9.952 43.43 8.058 C 44.567 6.164 43.952 3.707 42.058 2.57 L 37.942 9.43 Z M 22.058 9.43 C 26.946 6.497 33.054 6.497 37.942 9.43 L 42.058 2.57 C 34.636 -1.883 25.364 -1.883 17.942 2.57 L 22.058 9.43 Z M 17.942 2.57 C 13.054 5.503 6.946 5.503 2.058 2.57 L -2.058 9.43 C 5.364 13.883 14.636 13.883 22.058 9.43 L 17.942 2.57 Z',
  '4:20': 'M 18.464 7.28 C 19.171 8.129 20.432 8.244 21.28 7.536 C 22.129 6.829 22.244 5.568 21.536 4.72 L 18.464 7.28 Z M 11.536 7.28 C 13.339 5.117 16.661 5.117 18.464 7.28 L 21.536 4.72 C 18.135 0.638 11.865 0.638 8.464 4.72 L 11.536 7.28 Z M 8.464 4.72 C 6.661 6.883 3.339 6.883 1.536 4.72 L -1.536 7.28 C 1.865 11.362 8.135 11.362 11.536 7.28 L 8.464 4.72 Z',
  '8:20': 'M 16.927 8.561 C 18.341 10.258 20.864 10.487 22.561 9.073 C 24.258 7.659 24.487 5.136 23.073 3.439 L 16.927 8.561 Z M 13.073 8.561 C 14.076 7.357 15.924 7.357 16.927 8.561 L 23.073 3.439 C 18.872 -1.602 11.128 -1.602 6.927 3.439 L 13.073 8.561 Z M 6.927 3.439 C 5.924 4.643 4.076 4.643 3.073 3.439 L -3.073 8.561 C 1.128 13.602 8.872 13.602 13.073 8.561 L 6.927 3.439 Z'
};

const P = [0, 10, 20, 50, 80, 100];
const NODES_PROGRESS = {
  'flat:4': [7998, 8002, 8009, 8017, 8025, 8033],
  'flat:8': [8036, 8040, 8047, 8055, 8063, 8071],
  'wave:4': [8074, 8078, 8085, 8115, 8145, 8175],
  'wave:8': [8178, 8183, 8190, 8220, 8250, 8280]
};
const NODES_STEP = {
  'flat:4': [8285, 8288, 8297], 'flat:8': [8306, 8309, 8318],
  'wave:4': [8327, 8330, 8361], 'wave:8': [8392, 8395, 8426]
};

export const LINEAR_VARIANTS = [];
for (const key of Object.keys(NODES_PROGRESS)) {
  const parts = key.split(':');
  NODES_PROGRESS[key].forEach((n, i) => LINEAR_VARIANTS.push(
    { node: '58005:' + n, type: parts[0], thickness: Number(parts[1]), progress: P[i] }));
}
for (const key of Object.keys(NODES_STEP)) {
  const parts = key.split(':');
  NODES_STEP[key].forEach((n, i) => LINEAR_VARIANTS.push(
    { node: '58005:' + n, type: parts[0], thickness: Number(parts[1]), step: i }));
}

/* The enumeration receipt (E2) — computed, never asserted. */
export function verifyLinearProgress() {
  const nodes = new Set(LINEAR_VARIANTS.map((v) => v.node));
  const det = LINEAR_VARIANTS.filter((v) => v.progress != null);
  const stp = LINEAR_VARIANTS.filter((v) => v.step != null);
  const combos = new Set(LINEAR_VARIANTS.map((v) => v.type + ':' + v.thickness));
  const inRange = LINEAR_VARIANTS.every((v) => {
    const x = Number(v.node.split(':')[1]);
    return v.node.split(':')[0] === '58005' && x >= 7998 && x <= 8426;
  });
  const wavesOk = ['4:40', '8:40', '4:20', '8:20'].every((k) => (WAVE_PATHS[k] || '').length > 100);
  return {
    ok: nodes.size === 36 && det.length === 24 && stp.length === 12 && combos.size === 4 && inRange && wavesOk,
    count: LINEAR_VARIANTS.length, uniqueNodes: nodes.size, determinate: det.length, stepped: stp.length,
    frame: '58005:7966', from: 7998, to: 8426
  };
}
