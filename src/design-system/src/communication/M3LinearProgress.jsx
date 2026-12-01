import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { LINEAR_MEASURED, WAVE_PATHS, LINEAR_VARIANTS, verifyLinearProgress } from './m3-progress-linear.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3LinearProgress — the M3 Expressive linear progress indicator.
   TARGET VERIFIED AGAINST THE .fig FIRST: **36** symbols in the Loading-progress frame 58005:7966 —
   determinate 24 (Type × Thickness × Progress 0/10/20/50/80/100, 7998…8280) + stepped 12
   (Type × Thickness × Step 0/1/2, 8285…8426). Enumerated in m3-progress-linear.js;
   `verifyLinearProgress()` is the receipt. The adjacent 8460…8522 set is the CIRCULAR indicator,
   a different component (#191's trap — its progress stops are 30, not 20).

   GEOMETRY — from the variant renders (P1), not one rule:
   · At 0 < P < 100 the frame pads 2 per side; at P=0, P=100 and in the step frames it does not —
     exactly as the file draws them.
   · active = P/100 × (content − 4), abutting a track region whose OWN inline padding of 6 is the gap
     the kit shows (P10 → 39.6 vs the file's 39.606; P50 → 198 vs 198.03).
   · track shape: 4 dp → h 4 / r 8 / top 4 · 8 dp → h 8 / r 3 / top 2, `secondary-container`.
   · stop: a 4 × 4 `primary` dot at the right edge (r full at 4 dp, r 3 at 8 dp), gone at P=100.
   · WAVE is the kit's own tile: the filled outline of its stroked sine, VERBATIM per
     thickness × wavelength (40 default, 20 supported — all four wave building blocks), tiled with
     every second tile mirrored exactly as the file mirrors `Segment - wave - start`.

   MOTION — full fidelity (never sliced):
   · `indeterminate` sweeps using the kit's OWN keyframes: the Step 0/1/2 symbols are frames of this
     animation, so the sweep interpolates lead/active through those measured fractions and out the
     right edge. A pinned `step` renders the exact file frame — that is what the 12 stepped symbols are.
   · The wave type also drifts its tiles one wavelength per cycle while active (the Expressive wave
     motion), implemented as a transform on the tile row inside an overflow clip.
   · Timing from motion tokens (`extraLong4` sweep, `long2` wave drift), `emphasized` easing for the
     sweep. No literals.
   · `prefers-reduced-motion`: no rAF at all — indeterminate holds the Step 1 frame (motion contract
     MO3), determinate is static anyway. `reducedMotion={false}` exists for proof boards only.

   SEMANTICS: determinate → `role="progressbar"` + aria-valuenow/-min/-max; indeterminate → the same
   role with NO aria-valuenow. Artwork hidden; nothing focusable.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export { LINEAR_MEASURED, WAVE_PATHS, LINEAR_VARIANTS, verifyLinearProgress };

const easeEmph = (t) => {
  /* cubic-bezier(0.2, 0, 0, 1) via Newton — same evaluator the loading indicator uses. */
  const c1 = 3 * 0.2, c2 = 3 * (0 - 0.2), c3 = 1 - c1 - c2;
  let x = t;
  for (let i = 0; i < 5; i++) {
    const fx = ((c3 * x + c2) * x + c1) * x - t;
    const dx = (3 * c3 * x + 2 * c2) * x + c1;
    if (Math.abs(dx) < 1e-6) break;
    x -= fx / dx;
  }
  const d1 = 0, d2 = 3 * (1 - 0) - 0, d3 = 1 - d1 - d2;
  return ((d3 * x + d2) * x + d1) * x;
};

/* lead/active fractions across one indeterminate cycle: through the file's own Step 1 and Step 2
   frames, then off the right edge. Piecewise-linear in eased time — the two interior stops ARE the
   kit's measured frames, which is what the board's MO2 verifies. */
function sweepAt(t, m) {
  const k = m.steps;
  const pts = [
    { u: 0, lead: 0, active: 0 },
    { u: 0.3, lead: k[1].lead, active: k[1].active },
    { u: 0.65, lead: k[2].lead, active: k[2].active },
    { u: 1, lead: 1, active: 0 }
  ];
  const u = easeEmph(t);
  for (let i = 1; i < pts.length; i++) {
    if (u <= pts[i].u) {
      const a = pts[i - 1], b = pts[i], f = (u - a.u) / (b.u - a.u);
      return { lead: a.lead + (b.lead - a.lead) * f, active: a.active + (b.active - a.active) * f };
    }
  }
  return { lead: 1, active: 0 };
}

function WaveRow({ width, thickness, waveLength, phase, ink }) {
  const tile = waveLength;
  const n = Math.ceil(width / tile) + 2;
  const tiles = [];
  for (let i = 0; i < n; i++) {
    const mirrored = i % 2 === 1;
    tiles.push(
      <svg key={i} width={tile} height={12} viewBox={'0 0 ' + tile + ' 12'}
        style={{ position: 'absolute', left: i * tile - tile + (phase % (2 * tile)), top: 0, overflow: 'visible',
          transform: mirrored ? 'scale(-1,-1)' : undefined }}>
        <path d={WAVE_PATHS[thickness + ':' + waveLength]} fill={ink} fillRule="nonzero" />
      </svg>
    );
  }
  return (
    <span data-m3-wave-row="" data-m3-phase={String(Math.round(phase * 100) / 100)}
      style={{ position: 'absolute', inset: 0, overflow: 'hidden', display: 'block' }}>
      {tiles}
    </span>
  );
}

export function M3LinearProgress({
  type = 'flat',
  thickness = 4,
  value,
  step,
  indeterminate,
  waveLength = 40,
  waveMotion,
  reducedMotion,
  label = 'Progress',
  width = LINEAR_MEASURED.frame,
  node,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const v = theme.vars.palette.m3;
  const motion = theme.transitions.duration;
  const m = LINEAR_MEASURED;

  const prefersReduced = React.useMemo(() => typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false, []);
  const reduced = reducedMotion == null ? prefersReduced : !!reducedMotion;

  const isIndeterminate = indeterminate == null ? (value == null && step == null) : !!indeterminate;
  const animating = (isIndeterminate || (type === 'wave' && (waveMotion == null ? value != null && value > 0 && value < 100 : !!waveMotion))) && !reduced;

  const [tick, setTick] = React.useState(0);
  const raf = React.useRef(0);
  const start = React.useRef(0);
  React.useEffect(() => {
    if (!animating) { setTick(0); return undefined; }
    start.current = 0;
    const loop = (now) => {
      if (!start.current) start.current = now;
      setTick(now - start.current);
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf.current);
  }, [animating]);

  const trk = m.track[thickness];
  const inkTrack = v.secondaryContainer;
  const inkActive = v.primary;

  /* Resolve the frame's three regions: lead track (steps only), active, trailing track + stop. */
  let lead = null, active = null, trail = null, pad = 0;
  if (step != null || (isIndeterminate && (reduced || animating))) {
    const fr = step != null
      ? m.steps[Math.min(Math.max(step, 0), 2)]
      : (reduced ? m.steps[1] : sweepAt((tick % motion.extraLong4 * 4) / (motion.extraLong4 * 4), m));
    const leadW = fr.lead * width, activeW = fr.active * width;
    if (activeW < 0.5) { trail = { x: 0, w: width, padLeft: 0, stop: true }; }
    else {
      lead = leadW > 0.5 ? { x: 0, w: leadW, padRight: m.trackPad } : null;
      active = { x: leadW, w: activeW };
      trail = { x: leadW + activeW, w: width - leadW - activeW, padLeft: m.trackPad, padRight: m.trackPad, stop: true };
    }
  } else {
    const p = Math.min(Math.max(value == null ? 0 : value, 0), 100);
    if (p === 0) { trail = { x: 0, w: width, padLeft: 0, stop: true }; }
    else if (p === 100) { active = { x: 0, w: width }; }
    else {
      pad = m.sidePad;
      const content = width - 2 * pad;
      const activeW = (p / 100) * (content - m.stop.w);
      active = { x: pad, w: activeW };
      trail = { x: pad + activeW, w: content - activeW, padLeft: m.trackPad, padRight: m.trackPad, stop: true };
    }
  }

  const wavePhase = animating ? -((tick / motion.long2) * waveLength) : 0;

  const bar = (region, isActive) => {
    if (!region || region.w <= 0) return null;
    const innerX = region.x + (region.padLeft || 0);
    const innerW = region.w - (region.padLeft || 0) - (region.padRight || 0);
    if (innerW <= 0) return null;
    return (
      <span data-m3-region={isActive ? 'active' : 'track'} aria-hidden="true"
        style={{ position: 'absolute', left: innerX, top: 0, width: innerW, height: m.height, display: 'block' }}>
        {isActive && type === 'wave'
          ? <WaveRow width={innerW} thickness={thickness} waveLength={waveLength} phase={wavePhase} ink={inkActive} />
          : <span style={{ position: 'absolute', left: 0, top: trk.top, width: '100%', height: trk.h,
              borderRadius: isActive ? m.height : trk.r, display: 'block',
              backgroundColor: isActive ? inkActive : inkTrack }} />}
        {!isActive && region.stop && (
          <span data-m3-stop="" style={{ position: 'absolute', right: region.padRight ? 0 : m.stop.boxW - m.stop.w,
            top: m.stop.boxTop + (m.stop.boxH - m.stop.h) / 2, width: m.stop.w, height: m.stop.h,
            borderRadius: m.stop.r[thickness], display: 'block', backgroundColor: inkActive }} />
        )}
      </span>
    );
  };

  return (
    <span
      role="progressbar"
      aria-label={label}
      aria-valuemin={isIndeterminate || step != null ? undefined : 0}
      aria-valuemax={isIndeterminate || step != null ? undefined : 100}
      aria-valuenow={isIndeterminate || step != null ? undefined : Math.min(Math.max(value == null ? 0 : value, 0), 100)}
      data-m3-linear-progress={type + '-' + thickness}
      data-m3-progress={value != null ? String(value) : undefined}
      data-m3-step={step != null ? String(step) : undefined}
      data-m3-indeterminate={isIndeterminate ? 'true' : 'false'}
      data-m3-animated={animating ? 'true' : 'false'}
      data-m3-node={node}
      style={{ position: 'relative', display: 'block', width: width, height: m.height, flexShrink: 0, ...style }}
      {...rest}
    >
      {bar(lead, false)}
      {bar(active, true)}
      {bar(trail, false)}
    </span>
  );
}

export default M3LinearProgress;
