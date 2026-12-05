// Spring physics for the public website's feedback motion (the "jelly" feel of a tap, a press and a hover). These are pure functions: no
// DOM, no React, nothing random, so they run in a node test and on the server and give the same numbers everywhere. A spring's whole
// motion is worked out here once and baked into a CSS `linear()` easing or into Web Animations keyframes; nothing is simulated while the
// visitor taps, so on a phone it costs what any other transform animation costs.

export interface SpringOptions {
  /** 0 settles without overshoot, 0.35 is a clear bounce, 0.7 is a lot. Clamped to 0..0.85. */
  bounce: number;
  /** Seconds until the motion is within 1% of rest. */
  duration: number;
}

export interface JellyOptions {
  /** Peak squash and stretch: 0.1 stretches the shape 10% one way while it squashes 10% the other. */
  amplitude: number;
  /** Wobbles per second at the start. */
  frequency: number;
  /** How fast the wobble dies out, per second: 4 settles in about a second, 10 in about half of that. */
  decay: number;
  /** Seconds. */
  duration: number;
  /** How many keyframes to bake. By default 8 per wobble (at least 16, at most 64), so a fast wobble is never sampled too coarsely to read as a wobble. */
  samples?: number;
}

export interface JellyFrame {
  /** 0 at the start, 1 at the end. */
  offset: number;
  /** The CSS `scale` property: "x y". The area stays constant, so it reads as a soft body and not as a zoom. */
  scale: string;
}

export interface ArriveOptions {
  /** How far below its place the shape starts, in px. */
  rise: number;
  /** Seconds the rise takes (an ease-out) before the shape lands and wobbles. */
  riseDuration: number;
  /** The wobble it lands with. */
  jelly: JellyOptions;
}

export interface ArriveFrame {
  offset: number;
  /** The CSS `translate` property: "x y". */
  translate: string;
  scale: string;
  opacity: number;
  /** The easing of the segment that starts at this keyframe. */
  easing?: string;
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const SETTLED = 0.01;

const dampingRatio = (bounce: number) => 1 - clamp(bounce, 0, 0.85);

/** The most the spring can still be away from rest at time t (an upper bound, not the value itself). */
function envelope(t: number, naturalFrequency: number, zeta: number): number {
  if (zeta >= 1) return Math.exp(-naturalFrequency * t) * (1 + naturalFrequency * t);
  return Math.exp(-zeta * naturalFrequency * t) / Math.sqrt(1 - zeta * zeta);
}

/** The natural frequency (rad/s) that puts the spring within 1% of rest after `duration` seconds, found by bisection. */
function naturalFrequencyFor(zeta: number, duration: number): number {
  let low = 0.1;
  let high = 400;
  for (let i = 0; i < 60; i++) {
    const mid = (low + high) / 2;
    if (envelope(duration, mid, zeta) > SETTLED) low = mid;
    else high = mid;
  }
  return high;
}

/** The unit step response of a damped spring: 0 at t = 0, 1 at rest, above 1 on the way while the bounce is more than 0. `t` is in seconds. */
export function springValue(t: number, { bounce, duration }: SpringOptions): number {
  if (t <= 0) return 0;
  const zeta = dampingRatio(bounce);
  const w0 = naturalFrequencyFor(zeta, Math.max(duration, 0.05));
  if (zeta >= 1) return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
  const wd = w0 * Math.sqrt(1 - zeta * zeta);
  return 1 - Math.exp(-zeta * w0 * t) * (Math.cos(wd * t) + ((zeta * w0) / wd) * Math.sin(wd * t));
}

/**
 * A CSS `linear()` easing that draws the spring: use it as the timing function of a transition that lasts `duration` seconds, e.g.
 * `transition: transform 0.5s linear(0, 0.18, ...)`. The curve runs past 1 and comes back when the bounce is more than 0, which is the
 * overshoot. Supported by Chrome 113+, Safari 17.2+ and Firefox 112+; older browsers drop the declaration and the element simply jumps,
 * so the state it ends in must never depend on the overshoot.
 */
export function springEasing({ bounce, duration, stops = 48 }: SpringOptions & { stops?: number }): string {
  const count = clamp(Math.round(stops), 8, 128);
  const points: string[] = [];
  for (let i = 0; i < count; i++) {
    const progress = i / (count - 1);
    const value = i === 0 ? 0 : i === count - 1 ? 1 : springValue(progress * duration, { bounce, duration });
    points.push(String(Number(value.toFixed(4))));
  }
  return `linear(${points.join(', ')})`;
}

/**
 * Keyframes for a jelly wobble: the shape stretches one way while it squashes the other (the product of the two scales stays 1), and the
 * swing dies out like a damped oscillation. It starts and ends at rest. Play it with `element.animate(frames, { duration, easing: 'linear' })`:
 * the keyframes are dense enough that linear easing between them reads as smooth.
 */
export function jellyFrames({ amplitude, frequency, decay, duration, samples }: JellyOptions): JellyFrame[] {
  const peak = clamp(amplitude, 0, 0.4);
  const count = clamp(Math.round(samples ?? Math.ceil(duration * frequency * 8)), samples === undefined ? 16 : 4, 64);
  const round = (value: number) => Number(value.toFixed(4));
  const frames: JellyFrame[] = [];
  for (let i = 0; i < count; i++) {
    const offset = i / (count - 1);
    const t = offset * duration;
    const sx = i === count - 1 ? 1 : 1 + peak * Math.exp(-decay * t) * Math.sin(2 * Math.PI * frequency * t);
    frames.push({ offset: round(offset), scale: `${round(sx)} ${round(1 / sx)}` });
  }
  return frames;
}

/**
 * Keyframes for rising into view: the shape starts `rise` px below its place and transparent, climbs with an ease-out, and when it lands it
 * wobbles like jelly (a squash first, then the stretch, dying out). Translate, scale and opacity are separate CSS properties, so it composes
 * with a hover or press wobble that plays on `scale` later (one animation at a time per element). Play it with
 * `element.animate(frames, { duration: (riseDuration + jelly.duration) * 1000, fill: 'backwards' })`: `backwards` keeps the first keyframe
 * (hidden) through a stagger delay, and afterwards the element is simply in its normal place, so a page that never runs this is fully visible.
 */
export function arriveFrames({ rise, riseDuration, jelly }: ArriveOptions): ArriveFrame[] {
  const settle = jellyFrames(jelly);
  const total = riseDuration + jelly.duration;
  const landing = riseDuration / total;
  const frames: ArriveFrame[] = [
    { offset: 0, translate: `0 ${Math.max(0, rise)}px`, scale: '1 1', opacity: 0, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' },
    { offset: Number(landing.toFixed(4)), translate: '0 0px', scale: '1 1', opacity: 1 },
  ];
  // The wobble starts at the landing; its first keyframe is "1 1" at offset 0, so it is the landing keyframe above.
  for (let i = 1; i < settle.length; i++) {
    frames.push({ offset: Number((landing + settle[i].offset * (1 - landing)).toFixed(4)), translate: '0 0px', scale: settle[i].scale, opacity: 1 });
  }
  return frames;
}
