'use client';

import * as React from 'react';
import { useHaptics } from '@/lib/useHaptics';
import styles from './story.module.css';

// The dev overlay of the story, drawn ONLY when the URL has ?dev=1 (LiveStage loads this file lazily, so nobody else ever downloads it): the frame rate
// and the scroll progress p with the name of the beat, so the owner can read the kill criterion of the stage (under 45 fps on a low-end Android) and tune
// the timeline straight off his phone. It measures the gaps between animation frames (requestAnimationFrame timestamps) over the last 5 seconds: the
// rate right now (last half second), the 1% low (the frame time that 99% of the frames beat, as a rate) and the minimum (the single slowest frame). It
// writes its text straight into two elements four times a second; React never re-renders for a frame. (The overlay of the S2 spike, src/site/counter.)
//
// Scroll while you read it: a page that is not scrolling renders at the display's idle rate, which says nothing about the scrolling stage.

/** Shared, written by the stage (never a React state): the last scroll progress, the beat it is in and the last haptic that was asked for. */
export interface Probe {
  p: number;
  beat: string;
  haptic: string;
  count: number;
}

const CAPACITY = 1024; // 144 fps for 5 seconds is 720 frames
const WINDOW_MS = 5000;
const RECENT_MS = 500;
const REPORT_MS = 250;

export default function DevOverlay({ probe }: { probe: React.MutableRefObject<Probe> }) {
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
      const { p, beat, haptic, count } = probe.current;
      state.textContent = `p ${p.toFixed(3)} | ${beat || '-'} | ${haptic || 'haptic -'} (${count}) | vib ${vibration.current}`;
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
  }, [probe]);

  return (
    <div className={styles.devOverlay} aria-hidden="true" data-testid="dev-overlay" lang="en">
      <span ref={rateLine} />
      <span ref={stateLine} />
    </div>
  );
}
