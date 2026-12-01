import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { CIRCULAR_SETS, CIRCULAR_INLINE, CIRCULAR_LAYERS, CIRCULAR_ART, CIRCULAR_VARIANTS, verifyCircularProgress } from './m3-progress-circular.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3CircularProgress — the M3 Expressive circular progress indicator.
   TARGET VERIFIED AGAINST THE .fig FIRST: **32** symbols (58005:8460…8547) = determinate 24
   (Type=Flat/Wave × Thickness=4/8 × Progress 0/10/THIRTY/50/80/100 — 30, not the linear set's 20;
   #191) + stepped 8 (× Step 1/2). `verifyCircularProgress()` is the receipt.

   RENDERING — the file's own artwork, placed at the file's own offsets (G7/P1). Every variant is a
   stack of 1–2 layers (active arc + track arc); each layer is either a copied SVG asset
   (assets/cp-<node>-<role>.svg, fill normalized to currentColor) or one of the 5 inline paths the
   extractor emitted, drawn at the measured left/top/size and — where the file rotates a layer — its
   exact matrix. Boxes are the file's: 40 / 44 / 48 / 52 per combo. Nothing is computed from a rule:
   a determinate `value` therefore accepts ONLY the file's stops (0/10/30/50/80/100) and snaps to the
   nearest with a console warning — inventing intermediate arcs would be drawing glyphs the file does
   not carry. (The linear indicator accepts any value; use it when the value is continuous.)

   MOTION — full fidelity (never sliced):
   · The Step 1/2 symbols are the indeterminate SPIN's keyframes — the P10/P50 arcs rotated by the
     file's own matrices. Indeterminate therefore rotates the whole indicator continuously
     (`extraLong4` × 2 per turn, linear) while alternating between the file's Step 1 and Step 2
     artwork each half-turn — arc grows and shrinks as it spins, exactly the behaviour the two frames
     pin down.
   · `prefers-reduced-motion`: no rAF; indeterminate holds the Step 1 frame. `reducedMotion={false}`
     is the proof-board override.

   COLOUR — `primary` arcs on `secondary-container` tracks, as roles (the file's rgb(103,80,164) /
   rgb(232,222,248) in this theme's light scheme).

   SEMANTICS — determinate: role="progressbar" + aria-valuenow/-min/-max. Indeterminate/step: same
   role, no value. Artwork hidden, nothing focusable.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export { CIRCULAR_SETS, CIRCULAR_INLINE, CIRCULAR_LAYERS, CIRCULAR_ART, CIRCULAR_VARIANTS, verifyCircularProgress };

const STOPS = [0, 10, 30, 50, 80, 100];

/* cubic-bezier(0.2, 0, 0, 1) — the emphasized token's curve, solved by Newton (x1=0.2, x2=0 →
   y = 3t²−2t³ once t is recovered from x). Evaluated in JS because a rAF-driven sector clip cannot
   hand its interpolation to CSS. */
function easeEmphC(u) {
  const target = Math.min(Math.max(u, 0), 1);
  /* x(t) = 3·0.2·t(1−t)² + t³ */
  let t = target;
  for (let i = 0; i < 6; i++) {
    const omt = 1 - t;
    const x = 0.6 * t * omt * omt + t * t * t;
    const dx = 0.6 * omt * omt - 1.2 * t * omt + 3 * t * t;
    if (Math.abs(dx) < 1e-6) break;
    t -= (x - target) / dx;
    t = Math.min(Math.max(t, 0), 1);
  }
  return 3 * t * t - 2 * t * t * t;
}

/* A sector clip from `a0` to `a1` degrees (0 = 12 o'clock, clockwise), as a clip-path path() string.
   The radius deliberately exceeds the box so only ANGLE clips — the ring pixels stay the file's. */
function sectorPath(box, a0, a1) {
  const sweep = Math.min(Math.max(a1 - a0, 0), 359.99);
  const c = box / 2, R = box * 1.5;
  const rad = (d) => (d * Math.PI) / 180;
  const px = (d) => (c + R * Math.sin(rad(d))).toFixed(2) + ' ' + (c - R * Math.cos(rad(d))).toFixed(2);
  return "path('M " + c + ' ' + c + ' L ' + px(a0) + ' A ' + R + ' ' + R + ' 0 ' + (sweep > 180 ? 1 : 0) + ' 1 ' + px(a0 + sweep) + " Z')";
}

function Layer({ nodeNum, layer, ink, track }) {
  const role = layer[0], art = layer[1];
  const color = role === 'active' ? ink : track;
  const style = {
    position: 'absolute', left: layer[2], top: layer[3], width: layer[4], height: layer[5],
    color: color, display: 'block', overflow: 'visible'
  };
  if (layer[6]) { style.transform = layer[6]; style.transformOrigin = '0 0'; }
  if (art === 'svg') {
    const a = CIRCULAR_ART[nodeNum + ':' + role];
    if (!a) return null;
    return (
      <svg data-m3-layer={role} viewBox={a.vb} width={layer[4]} height={layer[5]} fill="currentColor"
        style={style} dangerouslySetInnerHTML={{ __html: a.inner }} />
    );
  }
  const inline = CIRCULAR_INLINE[art];
  return (
    <svg data-m3-layer={role} viewBox={inline.vb} width={layer[4]} height={layer[5]} fill="currentColor" style={style}>
      <path d={inline.d} fillRule="evenodd" />
    </svg>
  );
}

export function M3CircularProgress({
  type = 'flat',
  thickness = 4,
  value,
  step,
  indeterminate,
  reducedMotion,
  label = 'Progress',
  size,
  node,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const v = theme.vars.palette.m3;
  const motion = theme.transitions.duration;
  const set = CIRCULAR_SETS[type + ':' + thickness];

  const prefersReduced = React.useMemo(() => typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false, []);
  const reduced = reducedMotion == null ? prefersReduced : !!reducedMotion;
  const isIndeterminate = indeterminate == null ? (value == null && step == null) : !!indeterminate;
  const animating = isIndeterminate && !reduced;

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

  /* Resolve which symbol's artwork to draw. */
  let nodeNum, snapped = null, breath = null;
  if (isIndeterminate) {
    /* REAL spinner physics (owner report 2026-08-15: frame-swapping is not motion). The arc BREATHES:
       its head and its tail advance ALTERNATELY on the emphasized curve — head runs while the tail
       holds (the arc grows), then the tail catches up while the head holds (it shrinks) — and the
       whole thing precesses. The sweep oscillates between the file's own two keyframe arcs: S1 is the
       P10 arc (36°), S2 is the P50 arc (180°) — those symbols calibrate the physics, they are not
       swapped as pictures. The PIXELS stay the file's: the full-ring artworks (P100 active, P0 track)
       clipped by the animated sector, so no arc is ever drawn that the kit did not draw. */
    const MIN_SWEEP = 36, MAX_SWEEP = 180;
    const C = motion.extraLong4 * 2;      /* one grow+shrink breath */
    const R = motion.extraLong4 * 4;      /* one base rotation */
    const adv = MAX_SWEEP - MIN_SWEEP;
    const ph = animating ? (tick % C) / C : 0;
    const laps = animating ? Math.floor(tick / C) : 0;
    const base = animating ? (tick / R) * 360 : 0;
    let head, tail;
    if (ph < 0.5) { head = laps * adv + MIN_SWEEP + easeEmphC(ph * 2) * adv; tail = laps * adv; }
    else { head = (laps + 1) * adv + MIN_SWEEP; tail = laps * adv + easeEmphC((ph - 0.5) * 2) * adv; }
    breath = { head: base + head, tail: base + tail, sweep: head - tail };
    nodeNum = set.P[100];
  } else if (step != null) {
    nodeNum = set.S[Math.min(Math.max(step, 1), 2)];
  } else {
    const p = Math.min(Math.max(value == null ? 0 : value, 0), 100);
    snapped = STOPS.reduce((a, b) => Math.abs(b - p) < Math.abs(a - p) ? b : a, 0);
    if (snapped !== p && typeof console !== 'undefined') {
      console.warn('M3CircularProgress: the kit draws circular progress only at ' + STOPS.join('/') +
        ' — value ' + p + ' snapped to ' + snapped + '. Use M3LinearProgress for continuous values.');
    }
    nodeNum = set.P[snapped];
  }
  const layers = CIRCULAR_LAYERS[nodeNum] || [];
  const box = set.box;
  const scale = size == null ? 1 : size / box;

  return (
    <span
      role="progressbar"
      aria-label={label}
      aria-valuemin={snapped == null ? undefined : 0}
      aria-valuemax={snapped == null ? undefined : 100}
      aria-valuenow={snapped == null ? undefined : snapped}
      data-m3-circular-progress={type + '-' + thickness}
      data-m3-progress={snapped == null ? undefined : String(snapped)}
      data-m3-step={!isIndeterminate && step != null ? String(step) : undefined}
      data-m3-indeterminate={isIndeterminate ? 'true' : 'false'}
      data-m3-animated={animating ? 'true' : 'false'}
      data-m3-box={String(box)}
      data-m3-node={node || ('58005:' + nodeNum)}
      style={{ position: 'relative', display: 'block', width: box * scale, height: box * scale, flexShrink: 0, ...style }}
      {...rest}
    >
      <span aria-hidden="true" data-m3-artwork={breath ? 'ring' : String(nodeNum)}
        data-m3-head={breath ? String(Math.round(breath.head % 360)) : undefined}
        data-m3-sweep={breath ? String(Math.round(breath.sweep)) : undefined}
        style={{ position: 'absolute', left: 0, top: 0, width: box, height: box, display: 'block',
          transform: scale !== 1 ? 'scale(' + scale + ')' : undefined, transformOrigin: '0 0' }}>
        {breath ? [
          /* Track: the file's P0 full ring, clipped to the complement of the arc plus a gap each side
             (the gap subtends 6 dp at the ring's mid-radius, the kit's own gap width). */
          (() => {
            const gap = (6 / ((box - thickness) / 2 - 1)) * (180 / Math.PI);
            return (
              <span key="track" data-m3-ring="track" style={{ position: 'absolute', inset: 0, display: 'block',
                clipPath: sectorPath(box, breath.head + gap, breath.tail + 360 - gap) }}>
                {(CIRCULAR_LAYERS[set.P[0]] || []).map((layer, i) => (
                  <Layer key={i} nodeNum={set.P[0]} layer={layer} ink={v.primary} track={v.secondaryContainer} />
                ))}
              </span>
            );
          })(),
          <span key="arc" data-m3-ring="active" style={{ position: 'absolute', inset: 0, display: 'block',
            clipPath: sectorPath(box, breath.tail, breath.head) }}>
            {(CIRCULAR_LAYERS[set.P[100]] || []).map((layer, i) => (
              <Layer key={i} nodeNum={set.P[100]} layer={layer} ink={v.primary} track={v.secondaryContainer} />
            ))}
          </span>
        ] : layers.map((layer, i) => (
          <Layer key={i} nodeNum={nodeNum} layer={layer} ink={v.primary} track={v.secondaryContainer} />
        ))}
      </span>
    </span>
  );
}

export default M3CircularProgress;
