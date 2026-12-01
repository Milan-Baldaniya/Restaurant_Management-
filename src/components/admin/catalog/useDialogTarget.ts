import * as React from 'react';

/**
 * What a dialog is about, and whether it is open. The target stays after the dialog closes so its content does not empty out
 * during the exit transition; `version` changes on every show, so a form keyed by it starts fresh each time it opens.
 */
export function useDialogTarget<T>() {
  const [state, setState] = React.useState<{ target: T | null; open: boolean; version: number }>({ target: null, open: false, version: 0 });
  const show = React.useCallback((target: T) => setState((s) => ({ target, open: true, version: s.version + 1 })), []);
  const hide = React.useCallback(() => setState((s) => ({ ...s, open: false })), []);
  return { ...state, show, hide };
}
