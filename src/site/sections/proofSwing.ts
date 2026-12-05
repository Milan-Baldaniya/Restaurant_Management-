// The motion of the three hanging slips (ProofSlip.tsx), worked out as numbers. Pure functions: no DOM, no React, nothing random, so they give the same
// keyframes everywhere (the same way src/site/motion/spring.ts bakes the jelly). A slip hangs from a clip on the rail, so everything here turns it about the
// clip: a damped pendulum, `rest + direction * amplitude * e^(-decay t) * sin(2 pi f t)` degrees, dying out like a real slip of paper on a clip.
//
//   dropFrames   the arrival: the slip falls from behind the rail, a spring settles it (a small overshoot, 480 ms, the same spring as the site's jelly), then it
//                sways once (about 1 s) and stops. The first frame is hidden, so it needs `fill: 'backwards'` when it has a stagger delay.
//   swingFrames  a hover or a tap: one swing of 600 ms or less, from rest back to rest.
//
// Both start and end exactly at the slip's resting angle, so the CSS pose (`rotate: var(--rest)`) is what is left when an animation ends or is cancelled.
import { springValue } from '@/site/motion/spring';

export interface SlipFrame {
  offset: number;
  /** The CSS `rotate` property, in degrees. */
  rotate: string;
  /** The CSS `translate` property ("x y"); only the arrival moves the slip. */
  translate?: string;
  opacity?: number;
}

export interface Pendulum {
  /** Peak angle away from rest, in degrees. */
  amplitude: number;
  /** Swings per second. */
  frequency: number;
  /** How fast it dies out, per second: 5 is gone in about 0.6 s. */
  decay: number;
  /** Seconds. */
  seconds: number;
}

/** The fall: `rise` px above its place, a spring (bounce 0.5 overshoots by about 16 %, so a few px), 480 ms (the site's arrival step), faded in over the first part. */
export const DROP = { rise: 36, seconds: 0.48, bounce: 0.5, fadeSeconds: 0.14 } as const;
/** The sway after landing: once, a few degrees, about a second. */
export const SWAY: Pendulum = { amplitude: 4.5, frequency: 1.7, decay: 3.4, seconds: 1 };
/** A tap or press, and the mouse arriving: 600 ms at most. */
export const SWING_PRESS: Pendulum = { amplitude: 6, frequency: 2.2, decay: 5, seconds: 0.6 };
export const SWING_HOVER: Pendulum = { amplitude: 3.6, frequency: 2.2, decay: 5.5, seconds: 0.6 };

const round = (value: number) => Number(value.toFixed(3));

const angleAt = (t: number, rest: number, direction: 1 | -1, p: Pendulum) => rest + direction * p.amplitude * Math.exp(-p.decay * t) * Math.sin(2 * Math.PI * p.frequency * t);

/** At least 12 samples a swing, so a fast swing is never sampled too coarsely to read as a swing. */
const samplesOf = (p: Pendulum) => Math.max(16, Math.ceil(p.seconds * p.frequency * 12));

/** One swing from the clip: rest -> out -> back -> rest. Play with `{ duration: p.seconds * 1000, easing: 'linear' }`. */
export function swingFrames(rest: number, direction: 1 | -1, p: Pendulum): SlipFrame[] {
  const count = samplesOf(p);
  const frames: SlipFrame[] = [];
  for (let i = 0; i <= count; i++) {
    const t = (i / count) * p.seconds;
    frames.push({ offset: round(i / count), rotate: `${round(i === count ? rest : angleAt(t, rest, direction, p))}deg` });
  }
  return frames;
}

/** The arrival: the fall, then the sway. Play with `{ duration: (DROP.seconds + SWAY.seconds) * 1000, easing: 'linear', fill: 'backwards', delay }`. */
export function dropFrames(rest: number, direction: 1 | -1): SlipFrame[] {
  const total = DROP.seconds + SWAY.seconds;
  const fall = 14;
  const frames: SlipFrame[] = [];
  for (let i = 0; i <= fall; i++) {
    const t = (i / fall) * DROP.seconds;
    const settled = i === 0 ? 0 : i === fall ? 1 : springValue(t, { bounce: DROP.bounce, duration: DROP.seconds });
    frames.push({
      offset: round(t / total),
      translate: `0 ${round(-DROP.rise * (1 - settled))}px`,
      rotate: `${rest}deg`,
      opacity: round(Math.min(1, t / DROP.fadeSeconds)),
    });
  }
  const sway = samplesOf(SWAY);
  for (let j = 1; j <= sway; j++) {
    const t = (j / sway) * SWAY.seconds;
    frames.push({
      offset: round((DROP.seconds + t) / total),
      translate: '0 0px',
      rotate: `${round(j === sway ? rest : angleAt(t, rest, direction, SWAY))}deg`,
      opacity: 1,
    });
  }
  frames[frames.length - 1].offset = 1;
  return frames;
}
