/* library/src/foundations/m3-motion.js — the M3 Expressive spring engine (Phase M · M1).
   Springs are physics (damping ratio + stiffness, mass 1); CSS transitions are curves. This module
   solves the spring analytically and emits a CSS `linear()` easing sampled from the true solution
   plus its settling duration, so components can run REAL spring physics as ordinary CSS
   transitions — retargetable, interruptible by re-transition, and checkable by M5 (the emitted
   values are pure functions of the token).
   x(t): ζ<1 → 1 − e^(−ζω₀t)(cos ω_d t + (ζω₀/ω_d) sin ω_d t), ω_d = ω₀√(1−ζ²); ζ=1 → 1 − e^(−ω₀t)(1+ω₀t).
   Settling: first t where |x−1| stays within ε=0.001 (analytic envelope bound 6.91/(ζω₀)).
   Reduced motion (#91, M4): duration 1ms + linear, no overshoot — a crossfade, never a morph. */

export function springSolve(spring, t) {
  const z = spring.damping, w0 = Math.sqrt(spring.stiffness);
  if (z >= 1) { const w = w0 * t; return 1 - Math.exp(-w) * (1 + w); }
  const wd = w0 * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + (z * w0 / wd) * Math.sin(wd * t));
}

export function springDurationMs(spring, epsilon) {
  const eps = epsilon || 0.001;
  return Math.ceil((-Math.log(eps) / (spring.damping * Math.sqrt(spring.stiffness))) * 1000);
}

export function springTiming(spring, opts) {
  const o = opts || {};
  if (o.reducedMotion) return { durationMs: 1, easing: 'linear', overshoots: false, reduced: true };
  const durationMs = springDurationMs(spring, o.epsilon);
  const n = o.samples || 64;
  const T = durationMs / 1000;
  let overshoots = false;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const x = springSolve(spring, (i / n) * T);
    if (x > 1.0001) overshoots = true;
    pts.push(Math.round(x * 10000) / 10000);
  }
  pts[n] = 1;
  return { durationMs, easing: 'linear(' + pts.join(', ') + ')', overshoots, reduced: false };
}

/** `transition` shorthand for one property from a theme spring token.
 *  springTransition(theme, 'transform', 'spatialDefault') — scheme from theme.m3.motionScheme. */
export function springTransition(theme, property, tokenName, opts) {
  const scheme = (opts && opts.scheme) || theme.m3.motionScheme || 'expressive';
  const spring = theme.m3.spring[scheme][tokenName];
  const reducedMotion = (opts && 'reducedMotion' in opts) ? opts.reducedMotion
    : (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const t = springTiming(spring, Object.assign({}, opts, { reducedMotion }));
  return property + ' ' + t.durationMs + 'ms ' + t.easing;
}

/** Curve-system shorthand (easing + duration tokens) with the same reduced-motion contract. */
export function curveTransition(theme, property, durationName, easingName, opts) {
  const reducedMotion = (opts && 'reducedMotion' in opts) ? opts.reducedMotion
    : (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (reducedMotion) return property + ' 1ms linear';
  return property + ' ' + theme.transitions.duration[durationName] + 'ms ' + theme.transitions.easing[easingName];
}

/* Per-spring timing cache — springTiming is pure in the token, so each spring solves once. */
const _timingCache = new Map();
function cachedTiming(spring) {
  const key = spring.damping + '/' + spring.stiffness;
  if (!_timingCache.has(key)) _timingCache.set(key, springTiming(spring));
  return _timingCache.get(key);
}
function reduced(opts) {
  return (opts && 'reducedMotion' in opts) ? opts.reducedMotion
    : (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}
function schemeSprings(theme) {
  return theme.m3.spring[theme.m3.motionScheme || 'expressive'];
}

/** EFFECTS transition (color/opacity/elevation — the effectsFast spring, ζ1, never overshoots)
 *  for one or more properties: effectsTransition(theme, 'background-color', 'box-shadow'). */
export function effectsTransition(theme) {
  const props = Array.prototype.slice.call(arguments, 1);
  const last = props[props.length - 1];
  const opts = (last && typeof last === 'object') ? props.pop() : null;
  if (reduced(opts)) return props.map((p) => p + ' 1ms linear').join(', ');
  const t = cachedTiming(schemeSprings(theme).effectsFast);
  return props.map((p) => p + ' ' + t.durationMs + 'ms ' + t.easing).join(', ');
}

/** SPATIAL transition (geometry — overshoots by scheme design): spatialTransition(theme,
 *  'transform', 'fast' | 'default' | 'slow'). */
export function spatialTransition(theme, property, speed, opts) {
  if (reduced(opts)) return property + ' 1ms linear';
  const name = 'spatial' + ((speed || 'default').charAt(0).toUpperCase() + (speed || 'default').slice(1));
  const t = cachedTiming(schemeSprings(theme)[name]);
  return property + ' ' + t.durationMs + 'ms ' + t.easing;
}

const M3Motion = { springSolve, springDurationMs, springTiming, springTransition, curveTransition, effectsTransition, spatialTransition };
export default M3Motion;
