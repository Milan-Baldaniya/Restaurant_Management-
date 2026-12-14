'use client';

import * as React from 'react';
import { ageTone, type AgeTone } from './kds-utils';

// One interval for the whole screen: every ticket clock and the connection indicator read the same tick, so the timers on
// a board move together instead of drifting a few hundred milliseconds apart.
//
// It is an external store (useSyncExternalStore), so a component chooses what it listens to. A clock listens to the second and
// redraws every second; a ticket card listens only to its age TONE ("fresh", "slow", "late") and redraws when that changes,
// which is twice in the life of an order, not once a second.
const listeners = new Set<() => void>();
let timer: number | undefined;
let now = Date.now();

const refresh = () => {
  now = Date.now();
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    // Nobody was listening, so the stored time may be old: bring it up to date before the first tick is due.
    refresh();
    timer = window.setInterval(() => {
      refresh();
      listeners.forEach((l) => l());
    }, 1000);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.clearInterval(timer);
  };
}

/**
 * The shared time in milliseconds, as of the last tick. React asks for it many times while rendering, so it must be the same
 * value each time until the store changes: while nobody listens there is no tick, so a stale value is renewed here (at most once a second).
 */
export function getNow(): number {
  if (listeners.size === 0 && Date.now() - now >= 1000) refresh();
  return now;
}

// On the server (and for the hydration pass) the screen has no clock yet: everything reads as "just now", then the real time arrives.
const serverNow = () => 0;

/** The current time in milliseconds, refreshed once a second. Whatever calls it redraws once a second. */
export function useNow(): number {
  return React.useSyncExternalStore(subscribe, getNow, serverNow);
}

/** A value worked out from the time, which redraws the caller only when that value changes. `select` must return a primitive. */
export function useNowSelector<T extends string | number | boolean>(select: (now: number) => T): T {
  const getSnapshot = () => select(getNow());
  const getServerSnapshot = () => select(serverNow());
  return React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** How old an order is, as a tone. A ticket card reads this instead of the clock, so it redraws when the tone changes and not once a second. */
export function useAgeTone(createdAt: string): AgeTone {
  return useNowSelector((t) => ageTone(createdAt, t));
}
