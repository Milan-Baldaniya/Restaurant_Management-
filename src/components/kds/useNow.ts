'use client';

import * as React from 'react';

// One interval for the whole screen: every ticket clock and the connection indicator read the same tick, so the timers on
// a board move together instead of drifting a few hundred milliseconds apart.
const listeners = new Set<(now: number) => void>();
let timer: number | undefined;

function subscribe(listener: (now: number) => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    timer = window.setInterval(() => {
      const now = Date.now();
      listeners.forEach((l) => l(now));
    }, 1000);
  }
  listener(Date.now());
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.clearInterval(timer);
  };
}

/** The current time in milliseconds, refreshed once a second. */
export function useNow(): number {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => subscribe(setNow), []);
  return now;
}
