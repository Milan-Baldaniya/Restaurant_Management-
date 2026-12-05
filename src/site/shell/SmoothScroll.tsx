'use client';

import * as React from 'react';
import { subscribeMotion } from './motionMode';

// Smooth wheel scrolling for a mouse or a trackpad (D-30: the owner finds the page's scroll "not premium"). The library is Lenis (MIT, ~4 KB gzipped, loaded
// after first paint): it only eases the wheel's steps toward their target, it still moves the page's own native scroll position, so the pinned story, sticky
// bars, anchors, find-in-page and the scroll-driven animations see an ordinary scrolling page.
//
// What it does NOT do, on purpose:
//   - touch: a phone keeps its native fling (the library's `syncTouch` stays off, and a coarse pointer does not start it at all);
//   - Halka mode, prefers-reduced-motion: no easing (the library is destroyed the moment <html data-motion> turns `static`, and started again when it is `full`);
//   - dialogs, inner scrollers: elements marked `data-lenis-prevent` (the call-back dialog and the phone menu sheet) scroll natively;
//   - keyboard, scrollbar drag, anchor links (`#plans`): native, instant, with the page's own `scroll-padding-top`.
// Nothing here draws anything and nothing waits for it: if the import fails the page simply scrolls natively.

interface LenisLike {
  raf: (time: number) => void;
  destroy: () => void;
}

export function SmoothScroll() {
  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const html = document.documentElement;
    // A real pointer with hover (a mouse or a trackpad). A phone or a tablet in touch mode keeps its native scroll.
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

    let lenis: LenisLike | null = null;
    let frame = 0;
    let cancelled = false;
    let loading = false;

    const wanted = () => finePointer.matches && !reduced.matches && html.dataset.motion !== 'static';

    const stop = () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
      lenis?.destroy();
      lenis = null;
      html.classList.remove('lenis', 'lenis-smooth');
    };

    const start = async () => {
      if (lenis || loading || cancelled || !wanted()) return;
      loading = true;
      try {
        const { default: Lenis } = await import('lenis');
        if (cancelled || lenis || !wanted()) return;
        const instance = new Lenis({
          autoRaf: false,
          smoothWheel: true,
          syncTouch: false,
          lerp: 0.09,
          wheelMultiplier: 0.95,
          anchors: false,
        });
        lenis = instance;
        const tick = (time: number) => {
          instance.raf(time);
          frame = window.requestAnimationFrame(tick);
        };
        frame = window.requestAnimationFrame(tick);
      } catch {
        /* native scrolling it is */
      } finally {
        loading = false;
      }
    };

    const sync = () => {
      if (wanted()) void start();
      else stop();
    };

    // Start after the page has painted and the main thread is quiet, so nothing here can delay the first view.
    const w = window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    const hasIdle = typeof w.requestIdleCallback === 'function';
    const kickoff = hasIdle ? (w.requestIdleCallback as NonNullable<Window['requestIdleCallback']>)(sync, { timeout: 2500 }) : window.setTimeout(sync, 800);
    const unsubscribe = subscribeMotion(sync);
    finePointer.addEventListener('change', sync);
    reduced.addEventListener('change', sync);

    return () => {
      cancelled = true;
      if (hasIdle) w.cancelIdleCallback?.(kickoff);
      else window.clearTimeout(kickoff);
      unsubscribe();
      finePointer.removeEventListener('change', sync);
      reduced.removeEventListener('change', sync);
      stop();
    };
  }, []);

  return null;
}
