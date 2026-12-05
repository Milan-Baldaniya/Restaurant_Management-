'use client';

import * as React from 'react';
import { useHaptics } from '@/lib/useHaptics';
import type { HapticName } from '@/lib/haptics';
import { cancelJelly, motionAllowed, playArrive, playJelly } from './wobble';
import { JELLY_DEFAULTS, arriveOptions, hoverOptions, pressOptions, type JellySettings } from './settings';
import styles from './jelly.module.css';

// Jelly for the PUBLIC WEBSITE only (the page at "/"): never import this from the product's screens (admin, kitchen, guest menu, company portal);
// tests/unit/site-isolation.test.mjs fails if anything outside src/site and src/app/(site) does.
//
// A Jelly is two boxes. The slot never moves: it takes the pointer, so the mouse stays "on" the shape while the shape squashes (a shape that
// shrinks under the pointer flickers its own hover). The body inside it is what wobbles, and it sits on its bottom edge: the bottom stays where
// it is, the top comes down, the sides bulge, then it rebounds (the way RasoiDesk's cards feel, which is what the owner asked for).
//   - the mouse arriving: a small wobble (hoverShare of a press), at most once per 350 ms, nothing on leave;
//   - a press or a tap: the full wobble, at once, cancelled if the touch turns into a scroll; the haptic fires on the click, not on touch-down;
//   - rising into view (`arrive`): the shape climbs from below and lands with a wobble, once.
// Use it only where it matters: cards the visitor can touch, the main call-to-action, one hero object. Small controls get a plain press.

const SettingsContext = React.createContext<JellySettings>(JELLY_DEFAULTS);

/** Lets a page (the hidden lab) hand its own numbers to every Jelly below it. The site itself uses the defaults. */
export const JellySettingsProvider = SettingsContext.Provider;

const HOVER_COOLDOWN_MS = 350;
const STAGGER_MS = 70;
const REVEAL_ANYWAY_MS = 10000;

// One observer for every arriving shape on the page.
const arrivals = new WeakMap<Element, () => void>();
let observer: IntersectionObserver | null = null;
function watch(element: Element, onArrive: () => void): () => void {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const arrive = arrivals.get(entry.target);
        arrivals.delete(entry.target);
        observer?.unobserve(entry.target);
        arrive?.();
      }
    },
    { threshold: 0.15, rootMargin: '0px 0px -6% 0px' },
  );
  arrivals.set(element, onArrive);
  observer.observe(element);
  return () => {
    arrivals.delete(element);
    observer?.unobserve(element);
  };
}

export interface JellyProps {
  children: React.ReactNode;
  className?: string;
  /** The haptic a click fires (Android only; the wobble is its visual twin). Default `tap`. */
  haptic?: HapticName;
  /** Rises into place when scrolled into view; the number is its place in a row (70 ms of stagger each, up to 5). */
  arrive?: number;
  /** Plays the arrival even if the shape is already on screen when the page opens (a replay button, or a hero). */
  arriveNow?: boolean;
  /** Wobbles when the mouse arrives. Default true. */
  hover?: boolean;
  /** Takes the width of its content instead of its row (for buttons). */
  inline?: boolean;
}

export function Jelly({ children, className, haptic = 'tap', arrive, arriveNow = false, hover = true, inline = false }: JellyProps) {
  const settings = React.useContext(SettingsContext);
  const latest = React.useRef(settings);
  React.useEffect(() => {
    latest.current = settings;
  });
  const slotRef = React.useRef<HTMLDivElement>(null);
  const bodyRef = React.useRef<HTMLDivElement>(null);
  const lastHover = React.useRef(Number.NEGATIVE_INFINITY);
  const { fire } = useHaptics();

  const onPointerEnter = (event: React.PointerEvent) => {
    const body = bodyRef.current;
    if (!hover || !body || event.pointerType !== 'mouse' || !motionAllowed()) return;
    const now = performance.now();
    if (now - lastHover.current < HOVER_COOLDOWN_MS) return;
    lastHover.current = now;
    playJelly(body, hoverOptions(settings));
  };
  const onPointerDown = (event: React.PointerEvent) => {
    const body = bodyRef.current;
    if (!body || (event.pointerType === 'mouse' && event.button !== 0) || !motionAllowed()) return;
    playJelly(body, pressOptions(settings));
  };
  const onPointerCancel = () => {
    if (bodyRef.current) cancelJelly(bodyRef.current);
  };
  const onClick = (event: React.MouseEvent) => {
    fire(haptic);
    // A keyboard activation (Enter or Space on a control inside) has no pointer-down, so it gets the press wobble here.
    if (event.detail === 0 && bodyRef.current && motionAllowed()) playJelly(bodyRef.current, pressOptions(settings));
  };

  React.useEffect(() => {
    const slot = slotRef.current;
    const body = bodyRef.current;
    if (arrive === undefined || !slot || !body || !motionAllowed() || typeof IntersectionObserver === 'undefined') return;
    const box = slot.getBoundingClientRect();
    const onScreen = box.top < window.innerHeight * 0.92 && box.bottom > 0;
    const scrolledPast = box.bottom <= 0;
    // Shapes that are already in view when the page opens, or already scrolled past, do not need to arrive; only the ones still to come.
    if ((onScreen && !arriveNow) || scrolledPast) return;
    body.dataset.arrive = 'pending';
    const reveal = () => {
      if (body.dataset.arrive !== 'pending') return;
      delete body.dataset.arrive;
      playArrive(body, { ...arriveOptions(latest.current), delay: Math.min(arrive, 5) * STAGGER_MS });
    };
    const stop = watch(slot, reveal);
    // Content is never lost: if nothing has revealed it after a long while (an observer that never fires), it appears anyway.
    const safety = window.setTimeout(reveal, REVEAL_ANYWAY_MS);
    return () => {
      window.clearTimeout(safety);
      stop();
      delete body.dataset.arrive;
    };
  }, [arrive, arriveNow]);

  return (
    <div
      ref={slotRef}
      className={[inline ? styles.slotInline : styles.slot, className].filter(Boolean).join(' ')}
      onPointerEnter={onPointerEnter}
      onPointerDown={onPointerDown}
      onPointerCancel={onPointerCancel}
      onClick={onClick}
    >
      <div ref={bodyRef} className={styles.body} style={{ '--arrive-rise': `${settings.arriveRise}px` } as React.CSSProperties}>
        {children}
      </div>
    </div>
  );
}
