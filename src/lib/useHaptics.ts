'use client';

import * as React from 'react';
import { browserHaptics, type HapticName } from './haptics';

const subscribe = (notify: () => void) => {
  window.addEventListener('rm:haptics', notify); // the choice changed in this tab
  window.addEventListener('storage', notify); // ...or in another one
  return () => {
    window.removeEventListener('rm:haptics', notify);
    window.removeEventListener('storage', notify);
  };
};

/**
 * Haptics for a component. On the server and for the first client render nothing is available (so the markup matches); once mounted
 * `available` says whether this phone can vibrate at all, which is when the toggle is worth showing.
 */
export function useHaptics() {
  const available = React.useSyncExternalStore(subscribe, () => browserHaptics().available(), () => false);
  const enabled = React.useSyncExternalStore(subscribe, () => browserHaptics().enabled(), () => false);
  const fire = React.useCallback((name: HapticName) => browserHaptics().fire(name), []);
  const setEnabled = React.useCallback((on: boolean) => browserHaptics().setEnabled(on), []);

  // A vibration in progress stops when the page goes to the background or the component goes away.
  React.useEffect(() => {
    const stop = () => document.visibilityState !== 'visible' && browserHaptics().cancel();
    document.addEventListener('visibilitychange', stop);
    return () => {
      document.removeEventListener('visibilitychange', stop);
      browserHaptics().cancel();
    };
  }, []);

  return { available, enabled, fire, setEnabled };
}
