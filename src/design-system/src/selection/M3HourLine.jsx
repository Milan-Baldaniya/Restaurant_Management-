import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3HourLine — Date & time pickers, building block 7 of 9 and the LAST: the dial hand.
   Kit set `.Building Blocks/hour-line`, nodes 52949:28219…, `Line-angle` = 1…24.

   TARGET VERIFIED AGAINST THE .fig FIRST: **24** — and they are NOT 24 directions.
   #185: angles 1–12 carry a **104** dp bar and 13–24 carry a **74.303** dp bar. The set is two RINGS —
   the outer 12-hour ring and the inner 24-hour ring — at the same twelve directions, not a single hand
   at 15° steps. Reading the count alone (24) and assuming 360 / 24 would have produced a hand that
   points between the numbers on every position.

   MEASURED vs DERIVED, stated plainly because the difference matters:
     measured  angle 1  len 104      matrix(0.500, −0.866, −0.866, −0.500, −26.5, 111.5)  → −60°
               angle 2  len 104      matrix(0.866, −0.500, −0.500, −0.866, −64, 73)       → −30°
               angle 7  len 104      matrix(−0.500, 0.866, 0.866, 0.500, 74.5, −63.5)     → +120°
               angle 13 len 74.303   matrix(0.484, −0.875, 0.875, 0.484, −12, 89)         → −61.06°
     derived   the step is **30°** (1 → 2 is +30°, and 1 → 7 is +180° over six steps, which agrees).
               Direction for n is therefore −60° + ((n − 1) mod 12) × 30°, i.e. angle n points at clock
               position n. The remaining twenty angles are DERIVED from that step, not measured.
   #186 — angle 13's stored matrix reads −61.06°, about 1° off the derived −60°. Figma's stored precision
   for that node, not a design intent: a 1° kink in one of twelve identical spokes would be a defect.

   WHY THE MATRICES ARE NOT TRANSCRIBED. Each is a rotate-AND-REFLECT (determinant −1 on the outer ring,
   +1 on the inner) plus a translation that only lands correctly inside the file's own frame. Reproducing
   24 of them would hard-code the file's coordinate space; the hand is one bar rotated about the dial
   centre. Sixth Figma-to-CSS construct that cannot be copied literally, after #38, #54, #58, #161, #167.

   PRESENTATIONAL, BY DESIGN. The selected hour is conveyed by the selected hour cell — the line only
   points at it. So this is `aria-hidden` with `role="presentation"`, has no name, and is not focusable.
   F1 / F2 (focus visibility) DO NOT APPLY here, and the proof says so with an affirmative check that
   nothing in the subtree is focusable, rather than omitting the focus dimension silently.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const HOUR_LINE_MEASURED = {
  outerLength: 104,      // angles 1–12, the 12-hour ring
  innerLength: 74.303,   // angles 13–24, the 24-hour ring
  thickness: 2,
  firstAngle: -60,       // angle 1 points at clock position 1
  step: 30,
  ringSize: 12
};

/** The 24 the file ships: [angle, ring]. */
export const HOUR_LINE_VARIANTS = Array.from({ length: 24 }, (_, i) => [i + 1, i < 12 ? 'outer' : 'inner']);

/** Direction in degrees for a given `Line-angle`, from the measured step. */
export function hourLineDegrees(angle) {
  const n = ((Number(angle) - 1) % HOUR_LINE_MEASURED.ringSize + HOUR_LINE_MEASURED.ringSize) % HOUR_LINE_MEASURED.ringSize;
  return HOUR_LINE_MEASURED.firstAngle + n * HOUR_LINE_MEASURED.step;
}

/** Which ring an angle belongs to — 1–12 outer, 13–24 inner. */
export function hourLineRing(angle) {
  return Number(angle) > HOUR_LINE_MEASURED.ringSize ? 'inner' : 'outer';
}

export function M3HourLine({ angle = 1, length, style, ...rest }) {
  const theme = useM3Theme();
  const v = theme.vars.palette.m3;
  const ring = hourLineRing(angle);
  const len = length != null ? length
    : ring === 'inner' ? HOUR_LINE_MEASURED.innerLength : HOUR_LINE_MEASURED.outerLength;

  return (
    /* Anchored at the dial centre: the parent positions this point, and the bar rotates about it.
       That is what the file's per-angle translations achieve inside their own frame. */
    <span
      role="presentation"
      aria-hidden="true"
      data-m3-hour-line={String(angle)}
      data-m3-ring={ring}
      style={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        width: len,
        height: HOUR_LINE_MEASURED.thickness,
        transformOrigin: '0 50%',
        transform: 'rotate(' + hourLineDegrees(angle) + 'deg)',
        backgroundColor: v.primary,
        pointerEvents: 'none',
        ...style
      }}
      {...rest}
    />
  );
}

export default M3HourLine;
