'use client';

import * as React from 'react';
import { useHaptics } from '@/lib/useHaptics';
import { CHAPTERS } from './chapters';

// Everything the shell learns from the page by watching it (design-system-site.md D4.31 to D4.35). It looks the page's elements up by data
// attribute, so a section builder never imports anything from here: see the list at the top of SiteShell.tsx.
//
//   [data-chapter="scan|order|kitchen|serve|bill"]  the five chapter wrappers, in the flow, in order. The one in a 5 % band at 40 to 45 % of the
//                                                   viewport is current, earlier ones are done, later ones are todo (IntersectionObserver, committed
//                                                   after 120 ms, so a chapter the visitor flies past never becomes current and never ticks).
//   [data-tracker-start]                            the S4 heading: the tracker (dock or bar) appears once it reaches 80 % of the viewport and stays
//                                                   until the last chapter has been left downwards (D-32); scrolling back above S4 hides it again. Without one, the first chapter is used.
//   [data-cta-pair]                                 every in-page CtaButtons pair (the hero's and S6's; set by <CtaButtons> itself). The bar's
//                                                   persistent CTA is shown while none of them is 10 % or more visible.
//
// It also writes the scroll range of S4 for the tracker's fill, as `--s4-start` and `--s4-end` on <html> (px): the fill runs 0 to 1 while the
// chapters cover the screen. Elements that appear later (a lazily mounted stage) are picked up by a MutationObserver.

export type NodeState = 'todo' | 'current' | 'done';

export interface TrackerModel {
  /** S4 has been reached: the tracker is on screen. */
  shown: boolean;
  /** One state per chapter, in order. */
  states: readonly NodeState[];
  /** The discrete fill (0, .25, .5, .75 or 1) for the CSS variable `--p`; where scroll-driven animations exist, the animation replaces it. */
  progress: number;
  /** The persistent bar CTA is on screen: neither in-page pair is 10 % visible. */
  barCtaShown: boolean;
  /** An anchor jump started (a tracker link, the skip link, a hash change): the chapters it passes get no tick. */
  markJump: () => void;
}

type Position = 'ahead' | 'band' | 'past';

interface ChapterState {
  /** Index of the current chapter, or -1 before the first. */
  current: number;
  /** The visitor has left the last chapter downwards: the order is complete, every node shows its check. */
  complete: boolean;
}

const LAST = CHAPTERS.length - 1;
const NO_CHAPTER: ChapterState = { current: -1, complete: false };

const BAND_MARGIN = '-40% 0px -55% 0px';
const START_MARGIN = '0px 0px -20% 0px';
const COMMIT_MS = 120;
const PAIR_VISIBLE = 0.1;
const JUMP_FIRST_MS = 400;
const JUMP_IDLE_MS = 180;

function derive(positions: readonly Position[]): ChapterState {
  let current = -1;
  for (let i = 0; i < positions.length; i += 1) if (positions[i] === 'band') current = i;
  // Between two chapters nothing is in the band: the last one the visitor entered stays current (no flicker, no second tick).
  if (current === -1) for (let i = 0; i < positions.length; i += 1) if (positions[i] === 'past') current = i;
  return { current, complete: current === LAST && positions[LAST] === 'past' };
}

function positionOf(entry: IntersectionObserverEntry): Position {
  if (entry.isIntersecting) return 'band';
  const root = entry.rootBounds;
  return root && entry.boundingClientRect.top >= root.bottom ? 'ahead' : 'past';
}

const statesOf = (state: ChapterState): NodeState[] =>
  CHAPTERS.map((_, i) => (state.complete || i < state.current ? 'done' : i === state.current ? 'current' : 'todo'));

export function useTracker(): TrackerModel {
  const { fire } = useHaptics();
  const fireRef = React.useRef(fire);
  React.useEffect(() => {
    fireRef.current = fire;
  }, [fire]);

  const [shown, setShown] = React.useState(false);
  const [barCtaShown, setBarCtaShown] = React.useState(false);
  const [chapter, setChapter] = React.useState<ChapterState>(NO_CHAPTER);
  const jump = React.useRef({ active: false, timer: 0 });

  const markJump = React.useCallback(() => {
    const state = jump.current;
    state.active = true;
    window.clearTimeout(state.timer);
    // If nothing scrolls (the target was already in place) the jump is over soon; once it scrolls, the scroll listener keeps it open until it stops.
    state.timer = window.setTimeout(() => {
      state.active = false;
    }, JUMP_FIRST_MS);
  }, []);

  React.useEffect(() => {
    const html = document.documentElement;
    const jumpState = jump.current;
    const positions: Position[] = CHAPTERS.map(() => 'ahead');
    const ticked = new Set<number>();
    const chapterIndex = new Map<Element, number>();
    const pairVisible = new Map<Element, boolean>();
    let committed = NO_CHAPTER;
    let firstCommit = true;
    let commitTimer = 0;
    let discoverFrame = 0;

    let chapterEls: (Element | null)[] = [];
    let startEl: Element | null = null;
    let pairEls: Element[] = [];
    let chapterObserver: IntersectionObserver | null = null;
    let startObserver: IntersectionObserver | null = null;
    let pairObserver: IntersectionObserver | null = null;
    let resizeObserver: ResizeObserver | null = null;

    // A change of chapter counts only after it has held for COMMIT_MS. It ticks once, forward only, once per chapter per page load, never for the
    // first state of the page, never during an anchor jump (the node, the underline and the check are the visual twin).
    const commit = () => {
      const initial = firstCommit;
      firstCommit = false;
      const next = derive(positions);
      const previous = committed;
      if (next.current === previous.current && next.complete === previous.complete) return;
      committed = next;
      const forward = next.current > previous.current && !next.complete;
      if (forward && !initial && !jumpState.active && !ticked.has(next.current)) fireRef.current('tick');
      if (next.current >= 0 && !next.complete) ticked.add(next.current);
      setChapter(next);
    };
    const schedule = () => {
      window.clearTimeout(commitTimer);
      commitTimer = window.setTimeout(commit, COMMIT_MS);
    };

    const onChapters: IntersectionObserverCallback = (entries) => {
      for (const entry of entries) {
        const index = chapterIndex.get(entry.target);
        if (index !== undefined) positions[index] = positionOf(entry);
      }
      schedule();
    };
    const onStart: IntersectionObserverCallback = (entries) => {
      const entry = entries[entries.length - 1];
      if (entry) setShown(entry.isIntersecting || entry.boundingClientRect.top < 0);
    };
    const onPairs: IntersectionObserverCallback = (entries) => {
      for (const entry of entries) pairVisible.set(entry.target, entry.intersectionRatio >= PAIR_VISIBLE);
      setBarCtaShown(![...pairVisible.values()].some(Boolean));
    };

    // The fill runs 0 to 1 while the chapters cover the screen: from the first chapter's document offset to the last one's bottom edge minus a screen.
    // A custom property on <html> restyles the whole page, so a value that did not change is not written again.
    const writeProperty = (name: string, value: string | null) => {
      if (value === null) html.style.removeProperty(name);
      else if (html.style.getPropertyValue(name) !== value) html.style.setProperty(name, value);
    };
    const writeRange = () => {
      const first = chapterEls.find((el): el is Element => el !== null);
      const last = [...chapterEls].reverse().find((el): el is Element => el !== null);
      if (!first || !last) {
        writeProperty('--s4-start', null);
        writeProperty('--s4-end', null);
        return;
      }
      const start = Math.max(0, Math.round(first.getBoundingClientRect().top + window.scrollY));
      const end = Math.max(start + 1, Math.round(last.getBoundingClientRect().bottom + window.scrollY - window.innerHeight));
      writeProperty('--s4-start', `${start}px`);
      writeProperty('--s4-end', `${end}px`);
    };

    const disconnect = () => {
      chapterObserver?.disconnect();
      startObserver?.disconnect();
      pairObserver?.disconnect();
      resizeObserver?.disconnect();
      chapterObserver = startObserver = pairObserver = resizeObserver = null;
      chapterIndex.clear();
      pairVisible.clear();
    };

    const connect = () => {
      positions.fill('ahead');
      // No IntersectionObserver: the tracker is simply there, every node todo, as plain links (the static tier).
      if (typeof IntersectionObserver === 'undefined') {
        setShown(true);
        setBarCtaShown(true);
        return;
      }
      chapterObserver = new IntersectionObserver(onChapters, { rootMargin: BAND_MARGIN });
      chapterEls.forEach((el, index) => {
        if (!el) return;
        chapterIndex.set(el, index);
        chapterObserver?.observe(el);
      });
      if (startEl) {
        startObserver = new IntersectionObserver(onStart, { rootMargin: START_MARGIN });
        startObserver.observe(startEl);
      } else {
        setShown(false);
      }
      if (pairEls.length > 0) {
        pairObserver = new IntersectionObserver(onPairs, { threshold: PAIR_VISIBLE });
        pairEls.forEach((el) => pairObserver?.observe(el));
      } else {
        setBarCtaShown(true);
      }
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(writeRange);
        resizeObserver.observe(document.body);
        chapterEls.forEach((el) => {
          if (el) resizeObserver?.observe(el);
        });
      }
      writeRange();
      schedule();
    };

    const same = (a: readonly unknown[], b: readonly unknown[]) => a.length === b.length && a.every((item, i) => item === b[i]);
    const discover = () => {
      const nextChapters = CHAPTERS.map((step) => document.querySelector(`[data-chapter="${step.key}"]`));
      const nextStart = document.querySelector('[data-tracker-start]') ?? nextChapters.find((el) => el !== null) ?? null;
      const nextPairs = Array.from(document.querySelectorAll('[data-cta-pair]'));
      if (same(nextChapters, chapterEls) && nextStart === startEl && same(nextPairs, pairEls)) return;
      disconnect();
      chapterEls = nextChapters;
      startEl = nextStart;
      pairEls = nextPairs;
      connect();
    };

    // An IntersectionObserver only speaks when an element's intersecting state changes: a jump (a link, a find-in-page, a fast fling) that carries the last chapter from
    // below the band to above it without touching it says nothing, and the tracker would stay on after the story. So, once per frame while scrolling, the last chapter's
    // own position is checked as well.
    let geometryFrame = 0;
    const checkLast = () => {
      geometryFrame = 0;
      const last = chapterEls[LAST];
      if (!last || positions[LAST] === 'past') return;
      if (last.getBoundingClientRect().bottom < window.innerHeight * 0.4) {
        positions[LAST] = 'past';
        schedule();
      }
    };

    // While a jump is open every scroll event keeps it open; it closes 180 ms after the last one.
    const onScroll = () => {
      if (!geometryFrame) geometryFrame = window.requestAnimationFrame(checkLast);
      if (!jumpState.active) return;
      window.clearTimeout(jumpState.timer);
      jumpState.timer = window.setTimeout(() => {
        jumpState.active = false;
      }, JUMP_IDLE_MS);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', writeRange);
    window.addEventListener('hashchange', markJump);
    const mutations = new MutationObserver(() => {
      if (discoverFrame) return;
      discoverFrame = window.requestAnimationFrame(() => {
        discoverFrame = 0;
        discover();
      });
    });
    mutations.observe(document.body, { childList: true, subtree: true });
    discover();

    return () => {
      window.clearTimeout(commitTimer);
      window.clearTimeout(jumpState.timer);
      window.cancelAnimationFrame(discoverFrame);
      window.cancelAnimationFrame(geometryFrame);
      jumpState.active = false;
      mutations.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', writeRange);
      window.removeEventListener('hashchange', markJump);
      disconnect();
      writeProperty('--s4-start', null);
      writeProperty('--s4-end', null);
    };
  }, [markJump]);

  const states = React.useMemo(() => statesOf(chapter), [chapter]);
  const progress = chapter.complete ? 1 : chapter.current < 0 ? 0 : chapter.current / LAST;
  // D-32: the order tracker belongs to the story. Once the visitor has left the last chapter downwards (the pinned pictures are gone and Features begins) it goes
  // away, on the phone's dock and on the bar's strip alike; scrolling back up into the story brings it back.
  // `shown` comes from the S4 heading crossing a line; an IntersectionObserver says nothing when a jump or a fast fling passes that heading without ever touching the
  // line, so a chapter that is already current counts as well.
  return { shown: (shown || chapter.current >= 0) && !chapter.complete, states, progress, barCtaShown, markJump };
}
