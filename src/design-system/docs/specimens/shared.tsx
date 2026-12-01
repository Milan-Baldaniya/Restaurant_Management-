'use client';

// Shared plumbing for the specimen modules.
//
// The legacy page kept ONE snackbar (snackbarOpen / snackbarMessage) at page level: blocks 2.4, 3.4 and 5.2 opened it,
// 6.3 set its message and the page rendered it as a fixed bottom-left toast. The specimens are now independent
// components, so that single snackbar is provided through context. The toast markup below is the legacy JSX
// (legacy lines 1245-1254) unchanged.
import { createContext, useContext, useMemo, useState } from 'react';
import type { ComponentType, ReactNode } from 'react';
import { M3Snackbar } from '@/design-system';

export interface SnackbarApi {
  setSnackbarOpen: (open: boolean) => void;
  setSnackbarMessage: (message: string) => void;
}

const SnackbarContext = createContext<SnackbarApi | null>(null);

/** Owns the snackbar state (same initial message as the legacy page) and renders the fixed bottom-left toast. */
export function SnackbarProvider({ children }: { children?: ReactNode }) {
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('Enterprise action performed successfully.');
  const api = useMemo<SnackbarApi>(() => ({ setSnackbarOpen, setSnackbarMessage }), []);

  return (
    <SnackbarContext.Provider value={api}>
      {children}
      {snackbarOpen && (
        <div style={{ position: 'fixed', bottom: 24, left: 24, zIndex: 1000 }}>
          <M3Snackbar
            supportingText={snackbarMessage}
            actionLabel="Dismiss"
            onAction={() => setSnackbarOpen(false)}
            onClose={() => setSnackbarOpen(false)}
          />
        </div>
      )}
    </SnackbarContext.Provider>
  );
}

/** setSnackbarOpen / setSnackbarMessage of the nearest SnackbarProvider (use inside a withSnackbarScope component). */
export function useSnackbar(): SnackbarApi {
  const api = useContext(SnackbarContext);
  if (!api) throw new Error('useSnackbar must be used inside <SnackbarProvider> (wrap the component with withSnackbarScope).');
  return api;
}

/**
 * Makes a snackbar-triggering specimen work both ways: inside a registry view (TierView / SpecimenView) it joins the
 * view's single shared provider, exactly like the legacy page-level state; mounted on its own it brings its own.
 */
export function withSnackbarScope<P extends object>(Inner: ComponentType<P>): ComponentType<P> {
  function WithSnackbarScope(props: P) {
    const api = useContext(SnackbarContext);
    return api ? <Inner {...props} /> : (
      <SnackbarProvider>
        <Inner {...props} />
      </SnackbarProvider>
    );
  }
  WithSnackbarScope.displayName = `withSnackbarScope(${Inner.displayName || Inner.name || 'Specimen'})`;
  return WithSnackbarScope;
}
