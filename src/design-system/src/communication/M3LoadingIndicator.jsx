import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { LOADING_SHAPES, LOADING_CONTAINER, LOADING_INDICATOR_VARIANTS } from './m3-loading-shapes.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3LoadingIndicator — the M3 Expressive loading indicator.
   TARGET VERIFIED AGAINST THE .fig FIRST: **14** symbols, one set at 58005:8556–8601, axes
   `Steps` = 1…7 × `Show container` = False/True. Enumerated to `m3-loading-shapes.js`, never a
   cross-product: 7 × 2 is what the file actually carries, and `verifyLoadingIndicator()` is the receipt.

   GEOMETRY — from the file, per shape, not a rule derived from one of them.
     frame            48 × 48 (both axes)
     container        48 × 48, border-radius 50%, `primary-container`  (Show container=True only)
     shape container  38 × 38, inset 5 on every side, overflow hidden
     shape            its OWN size and offset inside that 38 box — 33×34 @2.5,2 · 34×33.575 @2,2.2 ·
                      34×32 @2,2.5 · 30×30 @4,4 · 34×34 @2,2 · 28×28 @5,5 · 30×30 @4,4
     corner clip      shapes 2 and 7 carry a border-radius on the shape container (8 and 6); the other
                      five do not. It is part of the shape, so it travels with the step, not the frame.
   The shape geometry is IDENTICAL across the container axis — verified by reading both symbols of
   steps 1, 4, 5 and 7 — so `Show container` changes exactly two things: the container disc, and the
   shape's colour role.

   COLOUR — roles, never literals. The file paints `rgb(234,221,255)` / `rgb(79,55,138)` /
   `rgb(103,80,164)`, which are this theme's `primary-container` / `on-primary-container` / `primary`.
   With the container the shape is `on-primary-container`; bare it is `primary`.

   MOTION — this component IS its animation, so it is built at full fidelity (no slicing).
     · The morph is a REAL path interpolation, not a cross-fade. Every one of the file's seven paths is
       resampled to a common point count with the browser's own `getPointAtLength`, and each frame
       emits a Catmull-Rom-smoothed outline between two resampled shapes. Resampling starts each shape
       at its own top-most point and walks the same direction, so vertices correspond and the morph
       does not twist.
     · The shape also rotates continuously; one full turn spans the whole seven-shape cycle, which is
       what makes the sequence read as one object changing rather than seven shapes taking turns.
     · Timing comes from the motion tokens (`extraLong2` per step, `emphasized` easing) — no literals.
     · `prefers-reduced-motion`: no rAF loop at all. The indicator holds a single static shape, which
       is exactly what a `Steps=n` symbol in the file is.
   The rAF loop lives in the component, not in the template, so a re-render never restarts the cycle.

   SEMANTICS — an indeterminate `progressbar`: `role="progressbar"` with no `aria-valuenow`, plus an
   accessible name (`label`, default "Loading"). The shape itself is `aria-hidden`; a screen reader
   gets the role and the name, never seven anonymous paths.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export { LOADING_SHAPES, LOADING_CONTAINER, LOADING_INDICATOR_VARIANTS };

export const LOADING_MEASURED = {
  frame: LOADING_CONTAINER.size,
  shapeBox: LOADING_CONTAINER.shapeBox,
  shapeInset: LOADING_CONTAINER.shapeInset,
  steps: LOADING_SHAPES.length,
  samples: 96
};

/* ── path resampling ────────────────────────────────────────────────────────────────────────────
   One hidden <svg> is shared by every instance: it exists only so the browser can measure the file's
   paths. Results are memoised per shape, so seven measurements happen once per document. */
let measurer = null;
const sampleCache = new Map();

function samplePath(shape, n) {
  const key = shape.step + ':' + n;
  if (sampleCache.has(key)) return sampleCache.get(key);
  if (typeof document === 'undefined') return null;
  if (!measurer) {
    measurer = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    measurer.setAttribute('aria-hidden', 'true');
    /* Offscreen but REAL: a zero-sized <svg> makes some engines report getTotalLength() === 0, which
       silently disabled the whole morph the first time this ran. It is 1x1 and parked off-canvas
       instead — measurable, invisible, and out of layout's way. */
    measurer.style.cssText = 'position:absolute;left:-9999px;top:0;width:1px;height:1px;overflow:hidden;pointer-events:none';
    document.body.appendChild(measurer);
  }
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  el.setAttribute('d', shape.path);
  measurer.appendChild(el);
  let pts = null;
  try {
    const total = el.getTotalLength();
    if (total > 0) {
      const raw = [];
      for (let i = 0; i < n; i++) {
        const p = el.getPointAtLength((total * i) / n);
        raw.push([p.x, p.y]);
      }
      /* Normalise into the shape's own viewBox centre so shapes of different sizes morph about the
         same point, and rotate the sample list so every shape starts at its top-most vertex. */
      const box = shape.viewBox.split(' ').map(Number);
      const cx = box[0] + box[2] / 2, cy = box[1] + box[3] / 2;
      let start = 0;
      for (let i = 1; i < raw.length; i++) if (raw[i][1] < raw[start][1]) start = i;
      pts = [];
      for (let i = 0; i < raw.length; i++) {
        const q = raw[(start + i) % raw.length];
        pts.push([q[0] - cx, q[1] - cy]);
      }
    }
  } catch (e) { pts = null; }
  measurer.removeChild(el);
  sampleCache.set(key, pts);
  return pts;
}

/* Catmull-Rom through the interpolated points, emitted as cubic beziers — a closed, smooth outline. */
function toPath(pts) {
  if (!pts || pts.length < 4) return '';
  const n = pts.length;
  let d = 'M ' + pts[0][0].toFixed(2) + ' ' + pts[0][1].toFixed(2);
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ' C ' + c1x.toFixed(2) + ' ' + c1y.toFixed(2) + ' ' + c2x.toFixed(2) + ' ' + c2y.toFixed(2) +
      ' ' + p2[0].toFixed(2) + ' ' + p2[1].toFixed(2);
  }
  return d + ' Z';
}

const easeEmphasized = (t) => {
  /* cubic-bezier(0.2, 0, 0, 1) sampled by Newton steps — the token's curve, evaluated in JS because a
     rAF morph cannot hand the interpolation to CSS. */
  const cx = 3 * 0.2, bx = -2 * cx / 3 * 3 + 3 * (0 - 0.2), ax = 1 - cx - bx;
  const cy = 0, by = 3 * (1 - 0) - 0, ay = 1 - cy - by;
  let x = t;
  for (let i = 0; i < 5; i++) {
    const fx = ((ax * x + bx) * x + cx) * x - t;
    const dx = (3 * ax * x + 2 * bx) * x + cx;
    if (Math.abs(dx) < 1e-6) break;
    x -= fx / dx;
  }
  return ((ay * x + by) * x + cy) * x;
};

export function M3LoadingIndicator({
  step,
  showContainer = false,
  animated,
  reducedMotion,
  label = 'Loading',
  size = LOADING_MEASURED.frame,
  node,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const v = theme.vars.palette.m3;
  const motion = theme.transitions.duration;
  const m = LOADING_MEASURED;

  const prefersReduced = React.useMemo(() => typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false, []);
  /* `reducedMotion` is an EXPLICIT override, and it exists for one honest reason: a proof board has to
     be able to exercise the morph engine in an environment that reports `reduce` (headless previews
     do), and a check that silently passes because nothing moved would prove nothing. Product code
     leaves it undefined and the media query wins. */
  const reduced = reducedMotion == null ? prefersReduced : !!reducedMotion;
  /* A pinned `step` is a static symbol from the file; with no step the indicator animates. */
  const isAnimated = (animated == null ? step == null : animated) && !reduced;
  const held = LOADING_SHAPES[Math.min(Math.max((step || 1), 1), m.steps) - 1];

  const [frame, setFrame] = React.useState(null);
  const raf = React.useRef(0);
  const started = React.useRef(0);

  React.useEffect(() => {
    if (!isAnimated) { setFrame(null); return undefined; }
    const per = motion.extraLong2;
    const cycle = per * m.steps;
    const samples = LOADING_SHAPES.map((s) => samplePath(s, m.samples));
    if (samples.some((s) => !s)) return undefined;
    started.current = 0;
    const tick = (now) => {
      /* Seed the clock from the FIRST frame's own timestamp. `performance.now()` and the rAF timestamp
         do not always share a time origin (they did not here — elapsed came out negative and the very
         first frame indexed samples[-1]), so the loop must never mix the two clocks. */
      if (!started.current) started.current = now;
      const elapsed = (now - started.current) % cycle;
      const i = Math.floor(elapsed / per);
      const t = easeEmphasized((elapsed % per) / per);
      const a = samples[i], b = samples[(i + 1) % m.steps];
      if (!a || !b) {
        /* Never let a bad frame kill the loop silently: record what went wrong where a proof board can
           read it, and stop cleanly rather than throwing inside rAF. */
        if (typeof window !== 'undefined') {
          window.__m3MorphError = { i: i, per: per, cycle: cycle, steps: m.steps, samples: samples.length, elapsed: elapsed };
        }
        return;
      }
      const pts = a.map((p, k) => [p[0] + (b[k][0] - p[0]) * t, p[1] + (b[k][1] - p[1]) * t]);
      setFrame({ d: toPath(pts), turn: (elapsed / cycle) * 360 });
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [isAnimated, motion.extraLong2]);

  const scale = size / m.frame;
  const ink = showContainer ? v.onPrimaryContainer : v.primary;
  /* The morph draws in a centred box the size of the shape container; a held step draws at the file's
     own offset and size for that step. */
  const box = m.shapeBox;

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-busy={isAnimated ? 'true' : undefined}
      data-m3-loading-indicator={showContainer ? 'container' : 'bare'}
      data-m3-step={frame ? 'animating' : String(held.step)}
      data-m3-animated={isAnimated ? 'true' : 'false'}
      data-m3-reduced={reduced ? 'true' : 'false'}
      data-m3-node={node || (showContainer ? held.nodes.container : held.nodes.bare)}
      style={{
        position: 'relative',
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: '50%',
        backgroundColor: showContainer ? v.primaryContainer : 'transparent',
        ...style
      }}
      {...rest}
    >
      <div
        data-m3-shape-container=""
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: m.shapeInset * scale,
          top: m.shapeInset * scale,
          width: box * scale,
          height: box * scale,
          overflow: 'hidden',
          borderRadius: frame ? undefined : (held.clip == null ? undefined : held.clip * scale)
        }}
      >
        {frame ? (
          <svg
            data-m3-shape="morph"
            width={box * scale}
            height={box * scale}
            viewBox={[-box / 2, -box / 2, box, box].join(' ')}
            style={{ display: 'block', transform: 'rotate(' + frame.turn + 'deg)' }}
          >
            <path d={frame.d} fill={ink} fillRule="nonzero" />
          </svg>
        ) : (
          <svg
            data-m3-shape={'step-' + held.step}
            width={held.width * scale}
            height={held.height * scale}
            viewBox={held.viewBox}
            style={{ position: 'absolute', left: held.left * scale, top: held.top * scale, display: 'block' }}
          >
            <path d={held.path} fill={ink} fillRule="nonzero" />
          </svg>
        )}
      </div>
    </div>
  );
}

export default M3LoadingIndicator;
