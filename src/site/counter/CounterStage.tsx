'use client';

import * as React from 'react';
import type { HapticName } from '@/lib/haptics';
import { useHaptics } from '@/lib/useHaptics';
import { AiLine, Back, CounterCopy, Plate, Tally, Wall, type TentHandle } from './CounterParts';
import { groupOf, sameState, stateAt, type CounterState } from './timeline';
import { useIsomorphicLayoutEffect, useScrollProgress } from './useScrollProgress';
import styles from './counter.module.css';

// "Counter saaf" (spike S2): a tall section with one sticky stage, driven by the native scroll position and nothing else. The stage is stand-in art on
// purpose (flat shapes in the site's neutrals); what the spike is for is the FEEL on a phone: the objects leaving the counter in step with their
// Pehle -> Ab row, Table 7's three calls ticking into the tally, the fourth call that never comes, and the blank tent card landing with the one hero
// jelly. The words are the approved copy (./copy.ts); the scroll timeline is ./timeline.ts.
//
// Light on the main thread by construction. A scroll event only asks for a frame (useScrollProgress); in that frame p is turned into a small state
// object and compared with the last one; only when something changed are a few `data-*` flags written straight to the elements (cached once), and
// CSS does the rest with opacity and translate transitions. The progress rail is one CSS variable on one element. No React state per frame: the one
// piece of React state is whether the tent card has landed, held inside <TentSlot>, and it flips once per landing.

export interface CounterStageProps {
  /** Called in every animation frame in which the scroll position changed, with p from 0 to 1 (the lab's dev overlay reads it). */
  onProgress?: (p: number) => void;
  /** Called whenever a haptic was asked for, with whether the phone really vibrated (a phone that has not been tapped yet refuses). */
  onHaptic?: (name: HapticName, vibrated: boolean) => void;
}

interface Parts {
  track: HTMLElement;
  phases: HTMLElement[];
  groups: HTMLElement[];
  scenes: HTMLElement[];
  rows: HTMLElement[];
  /** In the order they leave the counter. */
  objects: HTMLElement[];
  marks: HTMLElement[];
  blocks: HTMLElement[];
  slot4: HTMLElement[];
  ownerStart: HTMLElement[];
  ownerEnd: HTMLElement[];
  wall: HTMLElement[];
}

const all = (root: ParentNode, selector: string) => Array.from(root.querySelectorAll<HTMLElement>(selector));

function collect(track: HTMLElement): Parts {
  return {
    track,
    phases: all(track, '[data-phase-block]'),
    groups: all(track, '[data-group]'),
    scenes: all(track, '[data-scene]'),
    rows: all(track, '[data-row]'),
    objects: all(track, '[data-exit]').sort((a, b) => Number(a.dataset.exit) - Number(b.dataset.exit)),
    marks: all(track, '[data-mark]'),
    blocks: all(track, '[data-block]'),
    slot4: all(track, '[data-slot4], [data-slot4-note]'),
    ownerStart: all(track, '[data-owner="start"]'),
    ownerEnd: all(track, '[data-owner="end"]'),
    wall: all(track, '[data-wall]'),
  };
}

const PHASE_NAMES = ['problems', 'solution', 'serve'] as const;

/** Writes one flag, and only when it differs (a write that changes nothing still costs a style recalculation in some engines). */
function setFlag(el: HTMLElement, name: string, on: boolean): void {
  const value = on ? 'true' : 'false';
  if (el.dataset[name] !== value) el.dataset[name] = value;
}

function paint(parts: Parts, state: CounterState): void {
  const phase = PHASE_NAMES[state.phase];
  if (parts.track.dataset.phase !== phase) parts.track.dataset.phase = phase;
  const group = groupOf(state.scene);
  parts.phases.forEach((el, i) => setFlag(el, 'active', i === state.phase));
  parts.groups.forEach((el, i) => setFlag(el, 'active', i === group));
  parts.scenes.forEach((el, i) => setFlag(el, 'active', i === state.scene));
  parts.rows.forEach((el, i) => setFlag(el, 'active', i === state.row));
  parts.objects.forEach((el, i) => setFlag(el, 'gone', i < state.gone));
  parts.marks.forEach((el, i) => setFlag(el, 'on', i < state.tally));
  parts.blocks.forEach((el, i) => setFlag(el, 'lit', i < state.status));
  parts.slot4.forEach((el) => setFlag(el, 'shown', state.slot4));
  parts.ownerStart.forEach((el) => setFlag(el, 'on', state.ownerStart));
  parts.ownerEnd.forEach((el) => setFlag(el, 'on', state.ownerEnd));
  parts.wall.forEach((el) => setFlag(el, 'on', state.cool));
}

export function CounterStage({ onProgress, onHaptic }: CounterStageProps) {
  const trackRef = React.useRef<HTMLDivElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const railRef = React.useRef<HTMLDivElement>(null);
  const tentRef = React.useRef<TentHandle>(null);
  const parts = React.useRef<Parts | null>(null);
  const last = React.useRef<CounterState | null>(null);
  const callbacks = React.useRef({ onProgress, onHaptic });
  const { fire } = useHaptics();

  React.useEffect(() => {
    callbacks.current = { onProgress, onHaptic };
  });

  // Before the first paint of the client: switch the markup from "everything flows" (what the server sent, and what a visitor without the script
  // keeps) to the pinned stage with stacked scenes. It happens before the scroll hook measures the section, which is a passive effect.
  useIsomorphicLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    track.dataset.enhanced = 'true';
    return () => {
      delete track.dataset.enhanced;
      delete track.dataset.ready;
      parts.current = null;
      last.current = null;
    };
  }, []);

  const haptic = React.useCallback(
    (name: HapticName) => {
      callbacks.current.onHaptic?.(name, fire(name));
    },
    [fire],
  );

  const onFrame = React.useCallback(
    (p: number) => {
      const track = trackRef.current;
      if (!track) return;
      railRef.current?.style.setProperty('--p', p.toFixed(4));
      callbacks.current.onProgress?.(p);
      const before = last.current;
      const next = stateAt(p);
      if (before && sameState(before, next)) return;
      const cached = (parts.current ??= collect(track));
      paint(cached, next);
      last.current = next;
      // The scroll state has been painted at least once: the stage is live (a test waits for this).
      if (track.dataset.ready !== 'true') track.dataset.ready = 'true';
      if (!before || before.landed !== next.landed) tentRef.current?.land(next.landed);
      // The haptics are the twins of what just happened on screen; the first paint of a page opened half way down fires nothing.
      if (before) {
        if (next.tally > before.tally) haptic('tick');
        if (next.landed && !before.landed) haptic('success');
      }
    },
    [haptic],
  );

  useScrollProgress(trackRef, stageRef, onFrame);

  return (
    <div ref={trackRef} className={`${styles.palette} ${styles.track}`} data-testid="counter-track" data-phase="problems">
      <div ref={stageRef} className={styles.stage} data-testid="counter-stage">
        <div className={styles.rail} aria-hidden="true">
          <div ref={railRef} className={styles.railFill} />
        </div>
        <div className={styles.frameCol}>
          <div className={styles.frame} data-testid="counter-frame">
            <Wall cool />
            <div className={styles.hud}>
              <Tally />
            </div>
            <Back mode="live" />
            <Plate mode="live" tentRef={tentRef} />
            <AiLine />
          </div>
        </div>
        <CounterCopy />
      </div>
    </div>
  );
}
