// The motion of the dish drawer (docs/menu/CONTRACT-F.md, lane F2). The timing comes from the theme's own spring tokens through the library's engine
// (src/design-system/src/foundations/m3-motion.js, the same spring maths `springTransition` / `spatialTransition` use), so nothing here is a literal duration or a
// bare easing keyword. One difference on purpose: a spatial spring overshoots by design, and a drawer that rises to the top of the screen must not overshoot (the paper
// would lift off the bottom edge and show a gap), so the curve is clamped at 1. Reduced motion is a 1 ms linear change (an instant swap, never a slide).
// PURE (the unit tests run it with node's type stripping).
import { springDurationMs, springSolve } from '../../../design-system/src/foundations/m3-motion.js';

export interface SpringToken {
  damping: number;
  stiffness: number;
}

/** What MUI's transitions take: a duration in ms and a CSS easing. */
export interface Timing {
  durationMs: number;
  easing: string;
}

export interface DrawerTimings {
  /** The drawer rising from the bottom (a spatial spring, clamped so it stops at the top edge). */
  rise: Timing;
  /** The drawer going back down (an effects spring: it never overshoots and is quick). */
  leave: Timing;
  /** The dialog and the scrim fading (an effects spring). */
  fade: Timing;
}

/** The part of the M3 theme object this reads (`theme.m3` of src/design-system/theme/m3-theme.js). */
export interface MotionTheme {
  m3?: { spring?: Record<string, Record<string, SpringToken>>; motionScheme?: string };
}

/** The reduced-motion timing: one millisecond, linear. */
export const INSTANT: Timing = { durationMs: 1, easing: 'linear' };

// Used only when the theme is not in reach (it always is in the app): the expressive scheme's own tokens, so the feel does not change.
const FALLBACK_SPATIAL: SpringToken = { damping: 0.8, stiffness: 380 };
const FALLBACK_EFFECTS: SpringToken = { damping: 1, stiffness: 1600 };

/** A spring as a CSS `linear()` curve from 0 to 1 that never goes above 1, with the spring's own settling time as the duration. */
export function clampedTiming(spring: SpringToken, samples = 48): Timing {
  const durationMs = springDurationMs(spring) as number;
  const seconds = durationMs / 1000;
  const points: number[] = [];
  for (let i = 0; i <= samples; i++) {
    const x = springSolve(spring, (i / samples) * seconds) as number;
    points.push(Math.round(Math.min(1, Math.max(0, x)) * 10000) / 10000);
  }
  points[samples] = 1;
  return { durationMs, easing: `linear(${points.join(', ')})` };
}

export function drawerTimings(theme: MotionTheme | null | undefined, reducedMotion: boolean): DrawerTimings {
  if (reducedMotion) return { rise: INSTANT, leave: INSTANT, fade: INSTANT };
  const springs = theme?.m3?.spring?.[theme.m3.motionScheme ?? 'expressive'];
  const rise = clampedTiming(springs?.spatialDefault ?? FALLBACK_SPATIAL);
  const leave = clampedTiming(springs?.effectsDefault ?? FALLBACK_EFFECTS);
  return { rise, leave, fade: leave };
}

/** Whether the guest asked for less motion (false where there is no window). */
export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
