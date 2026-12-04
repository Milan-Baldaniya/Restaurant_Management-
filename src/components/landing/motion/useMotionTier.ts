'use client';

import * as React from 'react';

/**
 * How much motion this visitor's phone can carry (see .claude/skills/immersive-web/SKILL.md). The page always starts in `static` (the
 * server's markup, posters and stacked steps), so nothing mismatches when it hydrates; once mounted it takes the tier its signals allow,
 * and a short frame-rate probe, after the page has settled, can only take it down.
 *
 *   static  reduced motion, Save-Data or a slow connection, 2 GB of memory or less, or a probe under 40 fps: no 3D, no pin, no tilt.
 *   lite    a touch phone with 4 cores or 4 GB or less, or a probe under 55 fps: crossfades and a flat carousel.
 *   full    everything else: CSS 3D, tilt of a few degrees, the scrubbed story.
 *
 * Tests can force a tier with `window.__RESTONU_MOTION_TIER__`. The tier is also written to `<html data-motion>`.
 */
export type MotionTier = 'static' | 'lite' | 'full';

declare global {
  interface Window {
    __RESTONU_MOTION_TIER__?: MotionTier;
  }
}

const RANK: Record<MotionTier, number> = { static: 0, lite: 1, full: 2 };
const PROBE_KEY = 'rm:v1:motion-probe';

type NavigatorHints = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } };

function fromSignals(): MotionTier {
  const forced = window.__RESTONU_MOTION_TIER__;
  if (forced === 'static' || forced === 'lite' || forced === 'full') return forced;
  const nav = navigator as NavigatorHints;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'static';
  if (nav.connection?.saveData || ['slow-2g', '2g', '3g'].includes(nav.connection?.effectiveType ?? '')) return 'static';
  if (nav.deviceMemory !== undefined && nav.deviceMemory <= 2) return 'static';
  const touch = window.matchMedia('(pointer: coarse)').matches;
  if (touch && ((nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4)) return 'lite';
  return 'full';
}

/** Median frame rate over about 0.7 s, or null when the page was hidden meanwhile. */
function probeFps(): Promise<number | null> {
  return new Promise((resolve) => {
    const deltas: number[] = [];
    let last = 0;
    const start = performance.now();
    const tick = (now: number) => {
      if (document.visibilityState !== 'visible') return resolve(null);
      if (last) deltas.push(now - last);
      last = now;
      if (now - start < 700) return void requestAnimationFrame(tick);
      const sorted = deltas.slice(2).sort((a, b) => a - b); // the first frames are the page still settling
      resolve(sorted.length ? 1000 / sorted[Math.floor(sorted.length / 2)] : null);
    };
    requestAnimationFrame(tick);
  });
}

// Safari has no requestIdleCallback.
const whenIdle = (fn: () => void) => (typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback(fn, { timeout: 2500 }) : setTimeout(fn, 1200));

export function useMotionTier(): MotionTier {
  const [tier, setTier] = React.useState<MotionTier>('static');

  React.useEffect(() => {
    let cancelled = false;
    const base = fromSignals();
    const apply = (next: MotionTier) => {
      if (cancelled) return;
      const lowered = RANK[next] < RANK[base] ? next : base;
      setTier(lowered);
      document.documentElement.dataset.motion = lowered;
    };
    apply(base);

    // A forced tier is final; and where the signals already say static there is nothing left to lower.
    if (window.__RESTONU_MOTION_TIER__ || base === 'static') return () => void (cancelled = true);

    let remembered: MotionTier | null = null;
    try {
      const saved = window.sessionStorage.getItem(PROBE_KEY);
      if (saved === 'static' || saved === 'lite' || saved === 'full') remembered = saved;
    } catch {
      /* blocked storage: probe again */
    }
    if (remembered) {
      apply(remembered);
    } else {
      whenIdle(() => {
        void probeFps().then((fps) => {
          if (fps === null || cancelled) return;
          const result: MotionTier = fps < 40 ? 'static' : fps < 55 ? 'lite' : 'full';
          try {
            window.sessionStorage.setItem(PROBE_KEY, result);
          } catch {
            /* the probe just runs again next time */
          }
          apply(result);
        });
      });
    }
    return () => void (cancelled = true);
  }, []);

  return tier;
}
