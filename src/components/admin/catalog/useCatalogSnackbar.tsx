'use client';

import * as React from 'react';
import { EntSnackbar } from '@/design-system/ent';

const VISIBLE_MS = 4000;

/**
 * One confirmation at a time, naming what changed ("Dal makhani is now sold out"). It has no dismiss button (that would be a 24px
 * target); it simply leaves after a few seconds. On a phone it sits above the bottom navigation bar; `raised` lifts it higher still,
 * clear of a floating action bar.
 */
export function useCatalogSnackbar(raised = false) {
  const [state, setState] = React.useState({ open: false, message: '' });
  const timer = React.useRef<ReturnType<typeof setTimeout>>();

  const show = React.useCallback((message: string) => {
    clearTimeout(timer.current);
    setState({ open: true, message });
    timer.current = setTimeout(() => setState((s) => ({ ...s, open: false })), VISIBLE_MS);
  }, []);

  React.useEffect(() => () => clearTimeout(timer.current), []);

  const snackbar = <EntSnackbar open={state.open} message={state.message} className={raised ? '!bottom-52 m3-medium:!bottom-32' : '!bottom-24 m3-medium:!bottom-6'} data-testid="snackbar" />;
  return { show, snackbar };
}
