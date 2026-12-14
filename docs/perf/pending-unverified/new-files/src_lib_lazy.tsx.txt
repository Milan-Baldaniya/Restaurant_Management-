'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';

/**
 * A big dialog or sheet that is not needed on first paint, loaded as its own script chunk the first time it is rendered.
 *
 * Render `Component` only when the dialog is open (or once it has been opened, so a closing one still plays its exit): it is a
 * client-only `next/dynamic` component with no loading placeholder, so a chunk that is not there yet shows nothing new, the dialog
 * simply appears the moment the chunk arrives. Call `preload()` (see `useIdlePreload`) so that is almost never visible.
 *
 * `loader` must be written as `() => import('./Thing').then((m) => m.Thing)` so webpack can see the module to split.
 */
export function lazyOnOpen<P extends object>(loader: () => Promise<React.ComponentType<P>>) {
  const Component = dynamic<P>(loader, { ssr: false });
  const preload = () => {
    loader().catch(() => undefined);
  };
  return { Component, preload };
}

/**
 * Starts the given preloads once the page is idle after its first paint (`requestIdleCallback`, with a timer where it is missing), or
 * at the person's first tap or key press if that comes first, so the first open of a dialog does not wait on a network round trip.
 */
export function useIdlePreload(preloads: ReadonlyArray<() => void>) {
  const list = React.useRef(preloads);
  React.useEffect(() => {
    list.current = preloads;
  });
  React.useEffect(() => {
    let done = false;
    const run = () => {
      if (done) return;
      done = true;
      for (const preload of list.current) preload();
    };
    const w = window as Window & { requestIdleCallback?: (cb: () => void, options?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    let idle: number | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (typeof w.requestIdleCallback === 'function') idle = w.requestIdleCallback(run, { timeout: 3000 });
    else timer = setTimeout(run, 1500);
    window.addEventListener('pointerdown', run, { once: true, capture: true, passive: true });
    window.addEventListener('keydown', run, { once: true, capture: true, passive: true });
    return () => {
      done = true;
      if (idle !== undefined && typeof w.cancelIdleCallback === 'function') w.cancelIdleCallback(idle);
      if (timer !== undefined) clearTimeout(timer);
      window.removeEventListener('pointerdown', run, { capture: true });
      window.removeEventListener('keydown', run, { capture: true });
    };
  }, []);
}
