'use client';

import * as React from 'react';
import { ControlledClip } from '@/site/art/ControlledClip';
import type { ClipView } from '@/site/art/manifest';
import { motionAllowed } from '@/site/motion/wobble';
import { useScrollProgress } from '@/site/story/useScrollProgress';
import layout from './layout.module.css';
import styles from './faces.module.css';

// The stage of "Ek order, teen log" (D-35, D-36): the three clips of the order, ONE clip playing at a time, and who decides which one is a function of the screen.
// Faces.tsx (the server shell) hands over the heading and the three cards; the DOM below is the same in every mode (a list of three cards), only the attributes and the CSS
// that read them change, so the server HTML is a finished picture: three posters, no script needed.
//
//   still     (the server HTML, no script, Halka mode, reduced motion, no IntersectionObserver, a very short phone)
//             Nothing plays, nothing moves, nothing is pinned: three cards side by side at equal size from 768 px, a sideways row with snap on a phone.
//   carousel  (from 768 px) The three cards stand on one baseline: the active one in the middle (full size), the other two left and right, smaller and dimmed, on their
//             posters. Only the middle clip plays. When it has ended, after a beat, the carousel turns (transform and opacity only) so the next card is in the middle and its
//             clip plays: Scan, Kitchen, Serve, then it STOPS. Clicking a card (or Enter and Space on it) brings it to the middle and plays it; a card in the middle plays again;
//             the arrow keys turn it too. It starts when 40 % of the cards are on screen and a clip goes back to its poster when the band leaves the screen.
//   pinned    (a phone) The band is a tall track (--faces-track screens) with ONE sticky stage inside it, the same pattern as the story: the page's own scroll drives a
//             sideways move from card to card (a transform on the strip), the page above and below stays where it is while the stage is pinned, and after the third card
//             the stage lets go and the page goes on. The card the scroll has reached plays once; three short dashes under the strip show where you are.
//
// Positions are `data-pos` (before | middle | after) computed from the active index with wrap-around: with three cards every card is always one of the three. The card that
// changes sides in a turn (before <-> after) would fly across the middle one, so it fades out where it stands, jumps while it is invisible and fades in on the other side
// (`data-wrap`, CSS only). Nothing here uses a layout property to move: transforms and opacity, the site's settle curve.
// The root carries `data-mode` (still | carousel | pinned), `data-enhanced="true"` in the two moving modes (like the story's track: the server HTML and a visitor without the
// script never have it) and `data-ready` (transitions are on) for tests and CSS.
// New words (they wait for the owner's nod): the three control names "<label> clip chalao" (Faces.tsx).

export interface FacesItem {
  name: string;
  clip: ClipView | null;
  alt: string;
  label: string;
  line: string;
  /** The accessible name of the card while it is a control (carousel). */
  control: string;
}

export interface FacesStageProps {
  /** The heading, rendered by the server (Words). */
  head: React.ReactNode;
  items: readonly FacesItem[];
}

const WIDE = '(min-width: 768px)';
const TALL = '(min-height: 521px)';
const REDUCED = '(prefers-reduced-motion: reduce)';

type Mode = 'still' | 'carousel' | 'pinned';
type Slot = 'before' | 'middle' | 'after';

/** Slot of a card by its distance from the active one (0, 1, 2) in a ring of three. */
const SLOTS: readonly Slot[] = ['middle', 'after', 'before'];

/** The pause between the end of a clip and the turn of the carousel (ms). */
const BEAT_MS = 600;
/** The turn itself (ms): the same number as --faces-move in faces.module.css. */
const MOVE_MS = 650;
/** How much of the cards must be on screen for the first clip to start (the share of what could be seen at most). */
const START_CAROUSEL = 0.4;
const START_PINNED = 0.5;
/** A clip goes back to its poster when less than this is left on screen. */
const KEEP = 0.1;
/** The scroll progress has to cross a third by this much more to change the card (and by this much less to come back). */
const HYSTERESIS = 0.02;

const STEPS = Array.from({ length: 21 }, (_, step) => step / 20);

function slotOf(index: number, active: number, count: number): Slot {
  return SLOTS[(index - active + count) % count];
}

// ---- What the page is allowed and able to do right now --------------------------------------------------------------------------------------------------------------

function readMode(): Mode {
  if (!motionAllowed() || typeof IntersectionObserver === 'undefined') return 'still';
  if (window.matchMedia(WIDE).matches) return 'carousel';
  // A phone held sideways (under about 520 px tall) cannot hold a pinned card with its words: it keeps the plain row.
  return window.matchMedia(TALL).matches ? 'pinned' : 'still';
}

const serverMode = (): Mode => 'still';

function subscribeMode(notify: () => void): () => void {
  const watcher = new MutationObserver(notify);
  watcher.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
  const queries = [WIDE, TALL, REDUCED].map((query) => window.matchMedia(query));
  queries.forEach((query) => query.addEventListener('change', notify));
  return () => {
    watcher.disconnect();
    queries.forEach((query) => query.removeEventListener('change', notify));
  };
}

function subscribeTab(notify: () => void): () => void {
  document.addEventListener('visibilitychange', notify);
  return () => document.removeEventListener('visibilitychange', notify);
}

const tabHidden = () => document.hidden;
const tabHiddenOnServer = () => false;

/** 0 = (almost) out of sight, 1 = partly in sight, 2 = enough in sight to play. Hysteresis: it takes `start` to get to 2 and falls to 0 only below KEEP. */
function useVisibility(target: React.RefObject<Element | null>, enabled: boolean, start: number): 0 | 1 | 2 {
  const [level, setLevel] = React.useState<0 | 1 | 2>(0);
  React.useEffect(() => {
    const element = target.current;
    if (!enabled || !element || typeof IntersectionObserver === 'undefined') {
      setLevel(0);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;
        // A target taller than the screen can never be fully visible: the share is measured against what is possible.
        const viewport = entry.rootBounds?.height ?? window.innerHeight;
        const reachable = Math.min(1, viewport / Math.max(1, entry.boundingClientRect.height));
        const share = Math.min(1, entry.intersectionRatio / reachable);
        setLevel((before) => (share >= start ? 2 : share < KEEP ? 0 : before === 2 ? 2 : 1));
      },
      { threshold: STEPS },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      setLevel(0);
    };
  }, [target, enabled, start]);
  return level;
}

/** Phone only: turns the scroll progress of the tall track into the index of the card on show (hysteresis at each third). Renders nothing. */
function PinnedDriver({ track, stage, count, onIndex }: { track: React.RefObject<HTMLElement | null>; stage: React.RefObject<HTMLElement | null>; count: number; onIndex: (index: number) => void }) {
  const shown = React.useRef(-1);
  useScrollProgress(track, stage, (p) => {
    let next = Math.max(0, shown.current);
    while (next < count - 1 && p >= (next + 1) / count + HYSTERESIS) next += 1;
    while (next > 0 && p < next / count - HYSTERESIS) next -= 1;
    if (next === shown.current) return;
    shown.current = next;
    onIndex(next);
  });
  return null;
}

export function FacesStage({ head, items }: FacesStageProps) {
  const mode = React.useSyncExternalStore(subscribeMode, readMode, serverMode);
  const hidden = React.useSyncExternalStore(subscribeTab, tabHidden, tabHiddenOnServer);
  const count = items.length;

  const rootRef = React.useRef<HTMLDivElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const viewportRef = React.useRef<HTMLDivElement>(null);
  const cards = React.useRef<Array<HTMLDivElement | null>>([]);

  const [current, setCurrent] = React.useState(0);
  const [pinIndex, setPinIndex] = React.useState(0);
  const [wrap, setWrap] = React.useState<{ index: number; tick: number } | null>(null);
  /** The visitor chose a card: it plays even before the carousel's own start (as long as part of it is on screen). */
  const [forced, setForced] = React.useState(false);
  /** The middle card is pressed again: its clip is put back for one moment so that it starts over. */
  const [rewinding, setRewinding] = React.useState(false);
  const [ready, setReady] = React.useState(false);
  const currentRef = React.useRef(0);
  const book = React.useRef({ beat: 0, wrap: 0, replay: 0, ticks: 0 });

  const level = useVisibility(mode === 'pinned' ? stageRef : viewportRef, mode !== 'still', mode === 'pinned' ? START_PINNED : START_CAROUSEL);
  const playing = !hidden && !rewinding && (level === 2 || (forced && level >= 1));
  const activeIndex = mode === 'carousel' ? current : mode === 'pinned' ? pinIndex : -1;

  // Transitions are switched on two frames after the first enhanced paint, so the switch from the server's row to the carousel (or the strip) is a snap, never a slide.
  React.useEffect(() => {
    if (mode === 'still') {
      setReady(false);
      return;
    }
    let second = 0;
    const first = window.requestAnimationFrame(() => {
      second = window.requestAnimationFrame(() => setReady(true));
    });
    return () => {
      window.cancelAnimationFrame(first);
      window.cancelAnimationFrame(second);
    };
  }, [mode]);

  // Nothing pending outlives the carousel.
  React.useEffect(() => {
    const timers = book.current;
    if (mode !== 'carousel') {
      window.clearTimeout(timers.beat);
      window.clearTimeout(timers.wrap);
      window.clearTimeout(timers.replay);
      setWrap(null);
      setRewinding(false);
      setForced(false);
    }
    return () => {
      window.clearTimeout(timers.beat);
      window.clearTimeout(timers.wrap);
      window.clearTimeout(timers.replay);
    };
  }, [mode]);

  // A card chosen by hand only counts while part of the band is on screen.
  React.useEffect(() => {
    if (level === 0) setForced(false);
  }, [level]);

  const turnTo = React.useCallback(
    (target: number) => {
      const from = currentRef.current;
      if (target === from) return;
      currentRef.current = target;
      setCurrent(target);
      // The one card that changes sides fades out, jumps and fades in (see the header).
      for (let index = 0; index < count; index += 1) {
        const was = slotOf(index, from, count);
        const now = slotOf(index, target, count);
        if (was === now || was === 'middle' || now === 'middle') continue;
        const timers = book.current;
        timers.ticks += 1;
        setWrap({ index, tick: timers.ticks });
        window.clearTimeout(timers.wrap);
        timers.wrap = window.setTimeout(() => setWrap(null), MOVE_MS + 50);
      }
    },
    [count],
  );

  /** The visitor picks a card (click, Enter, Space, arrow): it comes to the middle and plays; the middle one plays again. */
  const choose = (target: number) => {
    const timers = book.current;
    window.clearTimeout(timers.beat);
    setForced(true);
    if (target === currentRef.current) {
      setRewinding(true);
      window.clearTimeout(timers.replay);
      timers.replay = window.setTimeout(() => setRewinding(false), 80);
      return;
    }
    turnTo(target);
  };

  /** The middle clip has played to its end: a beat, then the next card (the last one stays). */
  const clipEnded = (index: number) => {
    if (mode !== 'carousel' || index !== currentRef.current || index >= count - 1) return;
    const timers = book.current;
    window.clearTimeout(timers.beat);
    timers.beat = window.setTimeout(() => turnTo(Math.min(currentRef.current + 1, count - 1)), BEAT_MS);
  };

  const onCardKey = (event: React.KeyboardEvent, index: number) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      choose(index);
      return;
    }
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    // The arrows follow what is drawn: Right brings the card on the right to the middle, Left the one on the left.
    const target = (currentRef.current + (event.key === 'ArrowRight' ? 1 : count - 1)) % count;
    choose(target);
    cards.current[target]?.focus({ preventScroll: true });
  };

  const control = mode === 'carousel';

  return (
    <div ref={rootRef} className={styles.root} data-mode={mode} data-enhanced={mode === 'still' ? undefined : 'true'} data-ready={ready ? 'true' : undefined}>
      <div ref={stageRef} className={styles.stage}>
        <div className={layout.wrap}>{head}</div>

        <div ref={viewportRef} className={styles.viewport}>
          <ul className={styles.list} data-testid="faces-list" style={{ '--i': pinIndex } as React.CSSProperties}>
            {items.map((item, index) => {
              const slot = control ? slotOf(index, current, count) : undefined;
              const wrapped = wrap && wrap.index === index ? (wrap.tick % 2 === 0 ? 'b' : 'a') : undefined;
              return (
                <li
                  key={item.name}
                  className={styles.item}
                  data-testid="faces-item"
                  data-pos={slot}
                  data-wrap={wrapped}
                  data-active={mode === 'pinned' ? (index === pinIndex ? 'true' : 'false') : undefined}
                >
                  <div
                    ref={(element) => {
                      cards.current[index] = element;
                    }}
                    className={styles.card}
                    role={control ? 'button' : undefined}
                    tabIndex={control ? 0 : undefined}
                    aria-label={control ? item.control : undefined}
                    aria-current={control && slot === 'middle' ? 'true' : undefined}
                    onClick={control ? () => choose(index) : undefined}
                    onKeyDown={control ? (event) => onCardKey(event, index) : undefined}
                  >
                    <figure className={styles.figure}>
                      <div className={styles.frame}>
                        <ControlledClip clip={item.clip} name={item.name} alt={item.alt} className={styles.clip} active={playing && index === activeIndex} onEnded={() => clipEnded(index)} />
                      </div>
                      <figcaption className={styles.caption}>
                        <span className={`t-chip ${styles.label}`}>{item.label}</span>
                        <span className={`t-body ${styles.line}`}>{item.line}</span>
                      </figcaption>
                    </figure>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        {mode === 'pinned' ? (
          <ol className={styles.dashes} aria-hidden="true">
            {items.map((item, index) => (
              <li key={item.name} className={styles.dash} data-on={index === pinIndex ? 'true' : 'false'} />
            ))}
          </ol>
        ) : null}
      </div>
      {mode === 'pinned' ? <PinnedDriver track={rootRef} stage={stageRef} count={count} onIndex={setPinIndex} /> : null}
    </div>
  );
}
