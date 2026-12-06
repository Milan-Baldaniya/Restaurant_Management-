'use client';

import * as React from 'react';
import type { HapticName } from '@/lib/haptics';
import { useHaptics } from '@/lib/useHaptics';
import { JELLY_DEFAULTS, arriveOptions } from '@/site/motion/settings';
import { motionAllowed, playArrive } from '@/site/motion/wobble';
import type { Probe } from './DevOverlay';
import { HOW, type ArtMap } from './data';
import { Frame, Hud, HowCopy, ProblemsCopy, SolutionCopy } from './StoryParts';
import { AT, CHAPTER_RANGES, TRACK_SVH, describe, movers, sameState, stateAt, type StoryState } from './timeline';
import { useIsomorphicLayoutEffect, useScrollProgress } from './useScrollProgress';
import styles from './story.module.css';

// The live stage of the story: one tall track with ONE sticky stage inside it, driven by the native scroll position and nothing else. The stage is a pure
// function of p (timeline.ts); this file turns p into a small state object and writes the difference to the page as `data-*` flags, straight onto the
// elements (cached once), so React never re-renders per frame. CSS does the rest with opacity and translate transitions.
//
// Skip, never stack (design-system-site.md 6.5 item 1). A step that starts more than one mover, or a mover less than 320 ms after the last one started,
// is applied with `data-snap` on the track: every transition is off for that step, so a visitor who flings through the story gets the end states and
// never a pile of animations. The haptics are not skipped with it: they are the twins of what appeared, and haptics.ts keeps two ticks 80 ms apart.
// The landing of the tent card (the one hero jelly) and the arrival of each Pehle -> Ab card (the five card jellies, once per page load each) are played
// here with the same engine as <Jelly> (src/site/motion/wobble.ts), on elements the stage already holds.

const DevOverlay = React.lazy(() => import('./DevOverlay'));

/** Two movers start at least this far apart (ms), or the second is skipped. */
const MOVER_GAP_MS = 320;

const PHASES = ['problems', 'solution', 'how'] as const;
const INITIAL = stateAt(0);
const cssVars = (vars: Record<string, string | number>) => vars as React.CSSProperties;

interface Parts {
  frame: HTMLElement | null;
  hud: HTMLElement | null;
  wash: HTMLElement | null;
  glow: HTMLElement | null;
  landing: HTMLElement | null;
  phases: HTMLElement[];
  groups: HTMLElement[];
  scenes: HTMLElement[];
  rows: HTMLElement[];
  cards: HTMLElement[];
  chapters: HTMLElement[];
  /** In `OBJ` order. */
  patches: HTMLElement[];
  marks: HTMLElement[];
  blocks: HTMLElement[];
  slot4: HTMLElement[];
  grade: HTMLElement[];
  /** The cut-in layers by view id. */
  views: Map<string, HTMLElement>;
}

const all = (root: ParentNode, selector: string) => Array.from(root.querySelectorAll<HTMLElement>(selector));

function collect(track: HTMLElement): Parts {
  const views = new Map<string, HTMLElement>();
  for (const el of all(track, '[data-view]')) views.set(el.dataset.view ?? '', el);
  return {
    frame: track.querySelector<HTMLElement>('[data-showing]'),
    hud: track.querySelector<HTMLElement>('[data-hud]'),
    wash: track.querySelector<HTMLElement>('[data-wash-layer]'),
    glow: track.querySelector<HTMLElement>('[data-glow]'),
    landing: track.querySelector<HTMLElement>('[data-landing]'),
    phases: all(track, '[data-phase-block]'),
    groups: all(track, '[data-group]'),
    scenes: all(track, '[data-scene]'),
    rows: all(track, '[data-row]'),
    cards: all(track, '[data-card-body]'),
    chapters: all(track, '[data-chapter-block]'),
    patches: all(track, '[data-patch]').sort((a, b) => Number(a.dataset.patch) - Number(b.dataset.patch)),
    marks: all(track, '[data-mark]'),
    blocks: all(track, '[data-block]'),
    slot4: all(track, '[data-slot4], [data-slot4-note]'),
    grade: all(track, '[data-wall]'),
    views,
  };
}

/** Writes one flag, and only when it differs (a write that changes nothing still costs a style recalculation in some engines). */
function setFlag(el: HTMLElement | null, name: string, on: boolean): void {
  if (!el) return;
  const value = on ? 'true' : 'false';
  if (el.dataset[name] !== value) el.dataset[name] = value;
}

function setValue(el: HTMLElement | null, name: string, value: string): void {
  if (el && el.dataset[name] !== value) el.dataset[name] = value;
}

function paint(parts: Parts, track: HTMLElement, s: StoryState): void {
  setValue(track, 'phase', PHASES[s.phase]);
  setValue(parts.frame, 'showing', s.view);
  parts.phases.forEach((el, i) => setFlag(el, 'active', i === s.phase));
  parts.groups.forEach((el, i) => setFlag(el, 'active', i === s.group));
  parts.scenes.forEach((el, i) => setFlag(el, 'active', i === s.scene));
  parts.rows.forEach((el, i) => setFlag(el, 'active', i === s.row));
  parts.chapters.forEach((el, i) => setFlag(el, 'active', i === s.chapter));
  parts.patches.forEach((el, i) => {
    setFlag(el, 'on', (s.on & (1 << i)) !== 0);
    setFlag(el, 'gone', (s.gone & (1 << i)) !== 0);
  });
  parts.marks.forEach((el, i) => setFlag(el, 'on', i < s.tally));
  parts.blocks.forEach((el, i) => {
    setFlag(el, 'lit', i < s.status);
    setValue(el, 'state', i < s.status - 1 ? 'done' : i === s.status - 1 ? 'current' : 'todo');
  });
  parts.slot4.forEach((el) => setFlag(el, 'shown', s.slot4));
  parts.views.forEach((el, id) => setFlag(el, 'on', id === s.view));
  setFlag(parts.glow, 'on', s.glow);
  parts.grade.forEach((el) => setFlag(el, 'on', s.cool));
  setFlag(parts.wash, 'on', s.cool);
  setFlag(parts.hud, 'on', s.tally > 0);
}

/** The invisible geometry the order tracker of the shell reads (see the README block of Story.tsx): five chapter sentinels, their anchors, the start mark. */
function Sentinels() {
  const steps = HOW.steps;
  return (
    <>
      <span className={styles.startMark} data-tracker-start aria-hidden="true" style={cssVars({ '--from': AT.how })} />
      {steps.map((step, i) => {
        const range = CHAPTER_RANGES[i];
        const last = i === steps.length - 1;
        return (
          <React.Fragment key={step.key}>
            <span className={last ? `${styles.sentinel} ${styles.sentinelLast}` : styles.sentinel} data-chapter={step.key} aria-hidden="true" style={cssVars({ '--from': range.from, '--to': range.to })} />
            <span id={step.key} className={styles.anchor} aria-hidden="true" style={cssVars({ '--from': range.from })} />
          </React.Fragment>
        );
      })}
    </>
  );
}

export interface LiveStageProps {
  art: ArtMap;
  /** `?dev=1` is in the URL: draw the dev overlay. */
  dev: boolean;
}

export function LiveStage({ art, dev }: LiveStageProps) {
  const trackRef = React.useRef<HTMLDivElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const parts = React.useRef<Parts | null>(null);
  const last = React.useRef<StoryState | null>(null);
  const probe = React.useRef<Probe>({ p: 0, beat: '', haptic: '', count: 0 });
  // When the last mover started (ms), the pending un-snap frame, and the rows whose card has already arrived with its jelly (once per page load).
  const clock = React.useRef({ mover: Number.NEGATIVE_INFINITY, snapFrame: 0, arrived: new Set<number>() });
  const { fire } = useHaptics();

  // Before the first paint of the client: switch the markup from "everything flows" (what the server sent, and what a visitor without the script keeps)
  // to the pinned stage with stacked scenes. It happens before the scroll hook measures the track, which is a passive effect.
  useIsomorphicLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const book = clock.current;
    track.dataset.enhanced = 'true';
    return () => {
      delete track.dataset.enhanced;
      delete track.dataset.ready;
      delete track.dataset.snap;
      window.cancelAnimationFrame(book.snapFrame);
      parts.current = null;
      last.current = null;
    };
  }, []);

  const haptic = React.useCallback(
    (name: HapticName) => {
      const vibrated = fire(name);
      probe.current.haptic = `${name} ${vibrated ? 'ok' : 'blocked'}`;
      probe.current.count += 1;
    },
    [fire],
  );

  const onFrame = React.useCallback(
    (p: number) => {
      const track = trackRef.current;
      if (!track) return;
      probe.current.p = p;
      const before = last.current;
      const next = stateAt(p);
      if (before && sameState(before, next)) return;
      const book = clock.current;
      const now = performance.now();

      // Skip, never stack: the very first paint, a step with two movers, or a mover too soon after the last one is applied with no animation.
      let snap = before === null;
      if (before) {
        const moved = movers(before, next);
        snap = moved > 1 || (moved === 1 && now - book.mover < MOVER_GAP_MS);
        if (moved >= 1 && !snap) book.mover = now;
      }
      if (snap) {
        track.dataset.snap = 'true';
        window.cancelAnimationFrame(book.snapFrame);
        book.snapFrame = window.requestAnimationFrame(() => {
          book.snapFrame = window.requestAnimationFrame(() => {
            book.snapFrame = 0;
            delete track.dataset.snap;
          });
        });
      }

      const cached = (parts.current ??= collect(track));
      paint(cached, track, next);
      last.current = next;
      probe.current.beat = describe(next);
      // The scroll state has been painted at least once: the stage is live (a test waits for this).
      if (track.dataset.ready !== 'true') track.dataset.ready = 'true';

      // Haptics and jellies follow what just appeared on screen, going forward only; the first paint of a page opened half way down fires nothing.
      if (!before) return;
      if (next.tally > before.tally) haptic('tick');
      if (next.landed && !before.landed) {
        haptic('success');
        if (!snap && cached.landing && motionAllowed()) playArrive(cached.landing, { ...arriveOptions(JELLY_DEFAULTS), delay: 0 });
      }
      if (next.row > before.row && next.row >= 0 && !snap && !book.arrived.has(next.row)) {
        const body = cached.cards[next.row]?.parentElement;
        if (body && motionAllowed()) {
          book.arrived.add(next.row);
          playArrive(body, { ...arriveOptions(JELLY_DEFAULTS), delay: 0 });
        }
      }
    },
    [haptic],
  );

  useScrollProgress(trackRef, stageRef, onFrame);

  // Warm-up: the stage draws about twenty big pictures (the plate, seven object patches, the owner's close-ups, the tent card). They are lazy images in hidden
  // layers, so the first time one of them shows up the browser may still be fetching it and then decodes and uploads it on the spot: that is a hitch in the
  // middle of a scroll. When the track is two screens away we load them all and decode them one at a time while the main thread is idle.
  React.useEffect(() => {
    const track = trackRef.current;
    if (!track || typeof IntersectionObserver === 'undefined') return;
    let cancelled = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        const images = Array.from(track.querySelectorAll<HTMLImageElement>('img'));
        let next = 0;
        const step = () => {
          if (cancelled || next >= images.length) return;
          const img = images[next++];
          img.loading = 'eager';
          const done = () => window.setTimeout(() => idle(step), 40);
          (typeof img.decode === 'function' ? img.decode() : Promise.resolve()).then(done, done);
        };
        const idle = (cb: () => void) => {
          const w = window as Window & { requestIdleCallback?: (fn: () => void, opts?: { timeout: number }) => number };
          if (typeof w.requestIdleCallback === 'function') w.requestIdleCallback(cb, { timeout: 600 });
          else window.setTimeout(cb, 60);
        };
        idle(step);
      },
      { rootMargin: '200% 0px 200% 0px' },
    );
    observer.observe(track);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, []);

  return (
    <div ref={trackRef} className={`${styles.root} ${styles.track}`} data-testid="counter-track" data-phase="problems" style={cssVars({ '--track': TRACK_SVH })}>
      <Sentinels />
      <div ref={stageRef} className={styles.stage} data-testid="counter-stage">
        <div className={styles.wash} data-wash-layer data-on="true" aria-hidden="true" />
        <div className={styles.frameCol}>
          <Frame art={art} state={INITIAL} mode="live" labels={dev} testId="counter-frame" />
        </div>
        <div className={styles.copy} data-testid="counter-copy" lang="hi-Latn">
          <Hud state={INITIAL} />
          <ProblemsCopy state={INITIAL} />
          <SolutionCopy state={INITIAL} />
          <HowCopy state={INITIAL} />
        </div>
      </div>
      {dev ? (
        <React.Suspense fallback={null}>
          <DevOverlay probe={probe} />
        </React.Suspense>
      ) : null}
    </div>
  );
}
