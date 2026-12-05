'use client';

import * as React from 'react';
import { useHaptics } from '@/lib/useHaptics';
import styles from './lab.module.css';

// DELETE BEFORE LAUNCH. The lab's dev overlay: live frame rate and the scroll progress p, so that the owner can read the kill criterion of the spike
// (under 45 fps on a low-end Android) straight off his phone. It measures the gaps between animation frames (requestAnimationFrame timestamps) over
// the last 5 seconds: the rate right now (last half second), the 1% low (the frame time that 99% of the frames beat, as a rate) and the minimum
// (the single slowest frame). It writes its text straight into two elements four times a second; React never re-renders for a frame.
//
// Scroll while you read it: a page that is not scrolling renders at the display's idle rate, which says nothing about the scrolling stage.

/** Shared, written by the stage (never a React state): the last scroll progress and the last haptic that was asked for. */
export interface Probe {
  p: number;
  haptic: string;
  count: number;
}

const CAPACITY = 1024; // 144 fps for 5 seconds is 720 frames
const WINDOW_MS = 5000;
const RECENT_MS = 500;
const REPORT_MS = 250;

export function DevOverlay({ probe, live }: { probe: React.MutableRefObject<Probe>; live: boolean }) {
  const rateLine = React.useRef<HTMLSpanElement>(null);
  const stateLine = React.useRef<HTMLSpanElement>(null);
  const { available, enabled } = useHaptics();
  const vibration = React.useRef('');
  React.useEffect(() => {
    vibration.current = !available ? 'none' : enabled ? 'on' : 'off';
  });

  React.useEffect(() => {
    const rate = rateLine.current;
    const state = stateLine.current;
    if (!rate || !state) return;
    if (!live) {
      rate.textContent = 'fps off (static tier)';
      state.textContent = 'p -';
      return;
    }

    const gaps = new Float32Array(CAPACITY);
    const stamps = new Float64Array(CAPACITY);
    const scratch = new Float32Array(CAPACITY);
    let head = 0;
    let size = 0;
    let previous = performance.now();
    let reported = previous;
    let raf = 0;

    const report = (now: number) => {
      let n = 0;
      let recentSum = 0;
      let recentCount = 0;
      for (let i = 0; i < size; i += 1) {
        const at = (head - 1 - i + CAPACITY) % CAPACITY;
        const age = now - stamps[at];
        if (age > WINDOW_MS) break;
        scratch[n] = gaps[at];
        n += 1;
        if (age <= RECENT_MS) {
          recentSum += gaps[at];
          recentCount += 1;
        }
      }
      if (n === 0) {
        rate.textContent = 'fps -';
      } else {
        const sorted = scratch.subarray(0, n).sort();
        const low = sorted[Math.min(n - 1, Math.floor(n * 0.99))];
        const slowest = sorted[n - 1];
        const current = recentCount > 0 ? (recentCount / recentSum) * 1000 : 0;
        rate.textContent = `fps ${Math.round(current)} | 1% low ${Math.round(1000 / low)} | min ${Math.round(1000 / slowest)}`;
      }
      const { p, haptic, count } = probe.current;
      state.textContent = `p ${p.toFixed(3)} | ${haptic || 'haptic -'} (${count}) | vib ${vibration.current}`;
    };

    const frame = (now: number) => {
      const gap = now - previous;
      previous = now;
      // A gap of half a second or more is a hidden tab or a stalled page, not a frame rate.
      if (gap > 0 && gap < 500) {
        gaps[head] = gap;
        stamps[head] = now;
        head = (head + 1) % CAPACITY;
        if (size < CAPACITY) size += 1;
      }
      if (now - reported >= REPORT_MS) {
        reported = now;
        report(now);
      }
      raf = window.requestAnimationFrame(frame);
    };
    raf = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(raf);
  }, [live, probe]);

  return (
    <div className={styles.overlay} aria-hidden="true" data-testid="dev-overlay" lang="en">
      <span ref={rateLine} />
      <span ref={stateLine} />
    </div>
  );
}
