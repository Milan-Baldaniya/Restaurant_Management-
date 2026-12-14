'use client';

import * as React from 'react';

/**
 * A function that never changes identity but always runs the latest version of `fn`. It is for handlers handed to memoised children: the
 * child is not redrawn because the parent was, yet a tap always uses the current data. Only call the result from an event, never while rendering.
 */
export function useStableCallback<A extends unknown[], R>(fn: (...args: A) => R): (...args: A) => R {
  const latest = React.useRef(fn);
  React.useInsertionEffect(() => {
    latest.current = fn;
  });
  return React.useCallback((...args: A) => latest.current(...args), []);
}
