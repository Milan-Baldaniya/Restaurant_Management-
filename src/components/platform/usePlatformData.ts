'use client';

import * as React from 'react';

export interface PlatformData<T> {
  data: T | null;
  /** The failure of the latest load, kept alongside the last good data so a list does not vanish when a reload fails. */
  error: unknown;
  loading: boolean;
  reload: () => void;
  /** Replaces the data with what a change returned, and drops any older load still on its way. */
  set: (next: T) => void;
}

/**
 * Loads data for a screen. `key` names what is being asked for (the filters, the customer): when it changes the screen asks again,
 * and an answer that arrives after a newer question was asked is ignored, so a slow first search can never overwrite a faster second one.
 */
export function usePlatformData<T>(load: () => Promise<T>, key: string): PlatformData<T> {
  const loadRef = React.useRef(load);
  loadRef.current = load;
  const latest = React.useRef(0);
  const [state, setState] = React.useState<{ data: T | null; error: unknown; loading: boolean }>({ data: null, error: null, loading: true });

  const reload = React.useCallback(() => {
    const ticket = ++latest.current;
    setState((s) => ({ ...s, loading: true }));
    loadRef
      .current()
      .then((data) => {
        if (ticket === latest.current) setState({ data, error: null, loading: false });
      })
      .catch((error: unknown) => {
        if (ticket === latest.current) setState((s) => ({ ...s, error, loading: false }));
      });
  }, []);

  const set = React.useCallback((next: T) => {
    latest.current++;
    setState({ data: next, error: null, loading: false });
  }, []);

  React.useEffect(() => {
    reload();
    // The key is the question; `reload` reads the latest loader itself.
  }, [reload, key]);

  return { ...state, reload, set };
}
