// The jelly settings of the public website and the three roles they are turned into. The defaults are the numbers the owner tuned in the hidden
// /lab/jelly (v2) on his phone and approved on 2026-12-05: amplitude 0.14, 4 wobbles a second, decay 4, 0.85 s, a hover that is 60% of a press,
// and an arrival that rises 28 px over 0.38 s. The shape sits on its bottom edge, it wobbles when the mouse arrives (small) and when it is pressed
// (full), and it settles with a wobble when it rises into view. Jelly belongs to the marketing site only (docs/website/01-decisions.md D-15),
// never to the product's screens, which keep the Material 3 design system.
import type { ArriveOptions, JellyOptions } from './spring';

export interface JellySettings {
  /** Peak squash and stretch of a press: 0.14 squashes the shape 10% on the first swing. */
  amplitude: number;
  /** Wobbles per second. */
  frequency: number;
  /** How fast the wobble dies out, per second. */
  decay: number;
  /** Seconds a press wobble lasts. */
  duration: number;
  /** A hover wobble is this share of a press (the mouse arriving presses a little, it does not slam). */
  hoverShare: number;
  /** How far below its place a card starts when it rises into view, in px. */
  arriveRise: number;
  /** Seconds the rise takes before the settling wobble. */
  arriveDuration: number;
}

export const JELLY_DEFAULTS: JellySettings = { amplitude: 0.14, frequency: 4, decay: 4, duration: 0.85, hoverShare: 0.6, arriveRise: 28, arriveDuration: 0.38 };

/** A press or a tap: the full wobble. */
export const pressOptions = (s: JellySettings): JellyOptions => ({ amplitude: s.amplitude, frequency: s.frequency, decay: s.decay, duration: s.duration });

/** The mouse arriving: smaller, a little quicker, never a lift. */
export const hoverOptions = (s: JellySettings): JellyOptions => ({ amplitude: s.amplitude * s.hoverShare, frequency: s.frequency, decay: s.decay * 1.15, duration: s.duration * 0.7 });

/** Rising into view and landing: the rise, then a settling wobble of 60% of a press. */
export const arriveOptions = (s: JellySettings): ArriveOptions => ({
  rise: s.arriveRise,
  riseDuration: s.arriveDuration,
  jelly: { amplitude: s.amplitude * 0.6, frequency: s.frequency, decay: s.decay, duration: s.duration * 0.8 },
});
