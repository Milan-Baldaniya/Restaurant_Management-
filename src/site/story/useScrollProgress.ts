'use client';

import * as React from 'react';

// Scroll progress of a tall track with a sticky stage inside it: 0 when the track's top reaches the top of the screen, 1 when the stage lets go at the
// track's bottom. Native scroll only: a passive listener, no wheel or touch handling of any kind, nothing that moves the scroll. (The hook of the S2 spike,
// src/site/counter, kept as it was reviewed: the spike folder is deleted before launch, so the story carries its own copy.)
//
// What it does per scroll event: store the scroll offset and ask for ONE animation frame. In that frame it turns the offset into p with two cached
// numbers (where the track starts and how far the stage can travel) and calls `onProgress` if p changed. The two numbers are measured once, and again
// only when the page changes size (a resize, a rotation, fonts arriving, something above the track growing): there is no layout read at all while
// scrolling.

/** Layout effect in the browser, plain effect where there is no DOM (the server render stays free of warnings). */
export const useIsomorphicLayoutEffect = typeof window === 'undefined' ? React.useEffect : React.useLayoutEffect;

export function useScrollProgress(
  track: React.RefObject<HTMLElement | null>,
  stage: React.RefObject<HTMLElement | null>,
  onProgress: (p: number) => void,
): void {
  const latest = React.useRef(onProgress);
  React.useEffect(() => {
    latest.current = onProgress;
  });

  React.useEffect(() => {
    const section = track.current;
    const pinned = stage.current;
    if (!section || !pinned) return;

    let top = 0;
    let range = 1;
    let offset = window.scrollY;
    let queued = 0;
    let last = Number.NaN;

    const measure = () => {
      top = section.getBoundingClientRect().top + window.scrollY;
      range = Math.max(1, section.offsetHeight - pinned.offsetHeight);
    };
    const read = () => {
      queued = 0;
      const p = Math.min(1, Math.max(0, (offset - top) / range));
      if (p === last) return;
      last = p;
      latest.current(p);
    };
    const ask = () => {
      if (!queued) queued = window.requestAnimationFrame(read);
    };
    const onScroll = () => {
      offset = window.scrollY;
      ask();
    };
    const onResize = () => {
      measure();
      offset = window.scrollY;
      last = Number.NaN;
      ask();
    };

    measure();
    read();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    window.addEventListener('load', onResize);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(onResize);
    observer?.observe(section);
    observer?.observe(document.body);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('load', onResize);
      observer?.disconnect();
      if (queued) window.cancelAnimationFrame(queued);
    };
  }, [track, stage]);
}
