'use client';

// App-level theme for the restaurant routes: one place that keeps the three colour systems in agreement
// (token CSS via [data-theme], MUI via data-mui-color-scheme, the seed overrides) and mounts both component layers
// (M3* through the DsThemeScope's provider, Ent* through EntThemeProvider).
//
// It reuses DsThemeScope, the implementation the /design-system shell already verifies, rather than a second copy.
// /design-system* keeps its own scope, so this provider steps aside there; two scopes writing the same <html>
// attributes would fight each other.
//
// Tailwind's `dark` class is deliberately left alone (syncDarkClass={false}): the legacy pages still hard-code it.
// The final cleanup step removes both together.

import * as React from 'react';
import { usePathname } from 'next/navigation';
import { DsThemeScope, composeMode } from '@/design-system/docs/DsThemeScope';
import { EntThemeProvider } from '@/design-system/ent';
import { BRAND_SEED, isSeedHex } from '@/design-system/theme';

export type Appearance = 'system' | 'light' | 'dark';

export interface ThemePrefs {
  appearance: Appearance;
  highContrast: boolean;
  seed: string;
}

interface AppThemeContextValue {
  prefs: ThemePrefs;
  /** The mode actually rendered once "system" has been resolved against the OS setting. */
  resolvedDark: boolean;
  setAppearance: (a: Appearance) => void;
  setHighContrast: (on: boolean) => void;
  setSeed: (hex: string) => void;
}

/** Brand seed used when no restaurant has set its own: the orange of the Restonu logo. Changing BRAND_SEED re-brands the whole app. */
export const APP_DEFAULT_SEED = BRAND_SEED;

const STORAGE_KEY = 'rm:v1:theme';

const AppThemeContext = React.createContext<AppThemeContextValue | null>(null);

export function useAppTheme(): AppThemeContextValue {
  const ctx = React.useContext(AppThemeContext);
  if (!ctx) throw new Error('useAppTheme must be used inside <AppThemeProvider>');
  return ctx;
}

// The brand colour lives in the restaurant's database row, never in this browser: it is read from the restaurant being viewed
// (see useRestaurantTheming) and held in memory only. Only the person's own light/dark and contrast choices are stored here.
type StoredPrefs = Pick<ThemePrefs, 'appearance' | 'highContrast'>;
const DEFAULT_STORED: StoredPrefs = { appearance: 'system', highContrast: false };

function readPrefs(): StoredPrefs | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<StoredPrefs> & { seed?: unknown };
    const prefs: StoredPrefs = {
      appearance: p.appearance === 'light' || p.appearance === 'dark' ? p.appearance : 'system',
      highContrast: p.highContrast === true,
    };
    // Earlier versions also kept the brand colour here, which let one device show a colour the restaurant had since changed.
    if ('seed' in p) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    return prefs;
  } catch {
    return null;
  }
}

function writePrefs(p: StoredPrefs) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ appearance: p.appearance, highContrast: p.highContrast }));
  } catch {
    /* private mode or blocked storage: the choice just won't persist */
  }
}

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [stored, setStored] = React.useState<StoredPrefs>(DEFAULT_STORED);
  // Not part of the stored choices: starts at the app default on every load and follows the restaurant on screen.
  const [seed, setSeedState] = React.useState(APP_DEFAULT_SEED);
  const [systemDark, setSystemDark] = React.useState(false);
  // Only a choice the person makes is written down; the OS-driven starting values are not.
  const personChose = React.useRef(false);

  // First paint uses the defaults so server and client markup match; stored choices and the OS setting load after mount.
  React.useEffect(() => {
    const saved = readPrefs();
    if (saved) setStored(saved);
    else if (window.matchMedia('(prefers-contrast: more)').matches) setStored((p) => ({ ...p, highContrast: true }));

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    setSystemDark(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  React.useEffect(() => {
    if (personChose.current) writePrefs(stored);
  }, [stored]);

  // An update that changes nothing returns the same state object, so React skips the re-render. Without that, effects that
  // reset the seed on cleanup (see useRestaurantTheming) re-triggered themselves forever.
  const setAppearance = React.useCallback((appearance: Appearance) => {
    personChose.current = true;
    setStored((p) => (p.appearance === appearance ? p : { ...p, appearance }));
  }, []);
  const setHighContrast = React.useCallback((highContrast: boolean) => {
    personChose.current = true;
    setStored((p) => (p.highContrast === highContrast ? p : { ...p, highContrast }));
  }, []);
  const setSeed = React.useCallback((next: string) => {
    const clean = isSeedHex(next) ? next : APP_DEFAULT_SEED;
    setSeedState((current) => (current.toUpperCase() === clean.toUpperCase() ? current : clean));
  }, []);

  const prefs = React.useMemo<ThemePrefs>(() => ({ ...stored, seed }), [stored, seed]);
  const resolvedDark = prefs.appearance === 'dark' || (prefs.appearance === 'system' && systemDark);

  const value = React.useMemo<AppThemeContextValue>(
    () => ({ prefs, resolvedDark, setAppearance, setHighContrast, setSeed }),
    [prefs, resolvedDark, setAppearance, setHighContrast, setSeed],
  );

  const mode = composeMode(resolvedDark, prefs.highContrast);
  const insideDesignSystem = pathname?.startsWith('/design-system') ?? false;
  return (
    <AppThemeContext.Provider value={value}>
      {insideDesignSystem ? (
        children
      ) : (
        <DsThemeScope mode={mode} seed={prefs.seed} syncDarkClass={false}>
          <EntThemeProvider mode={mode} baseline={false}>
            {children}
          </EntThemeProvider>
        </DsThemeScope>
      )}
    </AppThemeContext.Provider>
  );
}
