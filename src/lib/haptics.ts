// Haptic feedback through the Vibration API: it works in Chrome and the other Chromium browsers on Android (about 95% of Indian phones),
// and not at all in Safari on iPhone, so every haptic here also has a visual twin and nothing depends on it. The rules, the pattern
// table and the reasons are in .claude/skills/immersive-web/references/haptics.md.
//
// `createHaptics` takes everything it touches from the browser as arguments, so its rules can be tested without one;
// `browserHaptics()` builds the real one the first time it is asked for (nothing runs when this file is imported).

export type HapticName = 'tick' | 'tap' | 'press' | 'heavy' | 'longpress' | 'success' | 'ticket' | 'error';

/** Milliseconds, alternating vibrate and pause. A single pulse is at most 50 ms and a whole pattern at most 200 ms. */
export const HAPTIC_PATTERNS: Readonly<Record<HapticName, readonly number[]>> = {
  tick: [10], // a carousel settling, a language segment changing
  tap: [20], // Add, buttons, toggles
  press: [35], // a primary call to action
  heavy: [50], // rare, a snap into place
  longpress: [30],
  success: [20, 50, 30], // a QR scanned, an order placed, a form sent
  ticket: [30, 90, 30], // a kitchen ticket arrived
  error: [50, 40, 50], // a rejected action
};

/** Where the visitor's choice is kept: 'on' or 'off'. Without it the default below applies. */
export const HAPTICS_KEY = 'rm:v1:haptics';
/** Two haptics closer than this are one too many; a tick must be even further from the last one. */
export const MIN_GAP_MS = 60;
export const TICK_GAP_MS = 80;

export interface HapticsEnv {
  /** `navigator.vibrate` bound to the navigator, or null where there is none. */
  vibrate: ((pattern: number | number[]) => boolean) | null;
  /** The visitor has touched, clicked or typed on this page (Chrome ignores `vibrate` before that and logs an intervention). */
  hasBeenActive: () => boolean;
  isVisible: () => boolean;
  coarsePointer: () => boolean;
  reducedMotion: () => boolean;
  /** The page chose its static tier (no motion at all): no haptics either. */
  staticTier: () => boolean;
  read: () => string | null;
  write: (value: 'on' | 'off') => void;
  now: () => number;
}

export interface Haptics {
  /** This device could vibrate at all. Where it cannot, the toggle is not shown. */
  available: () => boolean;
  /** Available and switched on (by the visitor, or by the default: a touch device whose visitor has not asked for less motion). */
  enabled: () => boolean;
  setEnabled: (on: boolean) => void;
  /** Vibrates the pattern if every rule allows it; returns whether it did. Never throws and never logs. */
  fire: (name: HapticName) => boolean;
  /** Stops any vibration in progress (the page was hidden or the component went away). */
  cancel: () => void;
}

export function createHaptics(env: HapticsEnv): Haptics {
  let last = Number.NEGATIVE_INFINITY;

  const available = () => env.vibrate !== null && env.coarsePointer();
  const enabled = () => {
    if (!available()) return false;
    const chosen = env.read();
    if (chosen === 'on') return true;
    if (chosen === 'off') return false;
    return !env.reducedMotion();
  };

  return {
    available,
    enabled,
    setEnabled: (on) => env.write(on ? 'on' : 'off'),
    fire(name) {
      if (!enabled() || env.staticTier() || !env.isVisible() || !env.hasBeenActive()) return false;
      const now = env.now();
      if (now - last < (name === 'tick' ? TICK_GAP_MS : MIN_GAP_MS)) return false;
      try {
        const pattern = HAPTIC_PATTERNS[name];
        if (!env.vibrate?.(pattern.length === 1 ? pattern[0] : [...pattern])) return false;
        last = now;
        return true;
      } catch {
        return false;
      }
    },
    cancel() {
      try {
        env.vibrate?.(0);
      } catch {
        /* nothing to cancel */
      }
    },
  };
}

/** The real thing, for the browser. Built once, on first use. */
let shared: Haptics | null = null;
let touched = false;

export function browserHaptics(): Haptics {
  if (shared) return shared;
  const nav = typeof navigator === 'undefined' ? null : navigator;
  const media = (query: string) => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(query).matches;

  // Browsers without `navigator.userActivation` still stay quiet until the first tap.
  if (typeof window !== 'undefined') window.addEventListener('pointerup', () => (touched = true), { once: true, capture: true });

  shared = createHaptics({
    vibrate: nav && typeof nav.vibrate === 'function' ? (pattern) => nav.vibrate(pattern) : null,
    hasBeenActive: () => touched || Boolean((nav as (Navigator & { userActivation?: { hasBeenActive: boolean } }) | null)?.userActivation?.hasBeenActive),
    isVisible: () => typeof document === 'undefined' || document.visibilityState === 'visible',
    coarsePointer: () => media('(pointer: coarse)'),
    reducedMotion: () => media('(prefers-reduced-motion: reduce)'),
    // The home page writes the tier it chose to <html data-motion>; a test can also force it with a global.
    staticTier: () =>
      typeof document !== 'undefined' &&
      (document.documentElement.dataset.motion === 'static' || (window as Window & { __RESTONU_MOTION_TIER__?: string }).__RESTONU_MOTION_TIER__ === 'static'),
    read: () => {
      try {
        return window.localStorage.getItem(HAPTICS_KEY);
      } catch {
        return null;
      }
    },
    write: (value) => {
      try {
        window.localStorage.setItem(HAPTICS_KEY, value);
      } catch {
        /* the choice just will not persist */
      }
      window.dispatchEvent(new Event('rm:haptics'));
    },
    now: () => Date.now(),
  });
  return shared;
}
