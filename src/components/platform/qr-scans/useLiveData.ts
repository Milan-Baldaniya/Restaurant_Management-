'use client';

import * as React from 'react';

export interface LiveData<T> {
  data: T | null;
  /** The failure of the latest load; the last good data stays beside it, so a screen does not empty when one refresh fails. */
  error: unknown;
  /** True only for the first load and for a load after `key` changed: a quiet refresh never flashes a loader. */
  loading: boolean;
  /** When the data last arrived (ms), or null. */
  updatedAt: number | null;
  reload: () => void;
}

/**
 * Data that is asked for again every `everyMs` while the tab is visible (none while it is hidden; coming back asks at once). `key` names the question: a new key asks again
 * and shows the loader, and an answer to an older question never replaces a newer one. `everyMs` of 0 asks once per key (a range in the past does not change).
 */
export function useLiveData<T>(load: () => Promise<T>, key: string, everyMs: number): LiveData<T> {
  const loadRef = React.useRef(load);
  loadRef.current = load;
  const latest = React.useRef(0);
  const [state, setState] = React.useState<{ data: T | null; error: unknown; loading: boolean; updatedAt: number | null }>({ data: null, error: null, loading: true, updatedAt: null });

  const run = React.useCallback((quiet: boolean) => {
    const ticket = ++latest.current;
    if (!quiet) setState((s) => ({ ...s, loading: true }));
    loadRef
      .current()
      .then((data) => {
        if (ticket === latest.current) setState({ data, error: null, loading: false, updatedAt: Date.now() });
      })
      .catch((error: unknown) => {
        if (ticket === latest.current) setState((s) => ({ ...s, error, loading: false }));
      });
  }, []);

  React.useEffect(() => {
    run(false);
    if (everyMs <= 0) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const start = () => {
      stop();
      timer = setInterval(() => run(true), everyMs);
    };
    const stop = () => {
      if (timer !== undefined) clearInterval(timer);
      timer = undefined;
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        run(true);
        start();
      } else {
        stop();
      }
    };
    if (document.visibilityState === 'visible') start();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
    };
    // The key is the question; `run` reads the latest loader itself.
  }, [run, key, everyMs]);

  return { ...state, reload: React.useCallback(() => run(false), [run]) };
}
