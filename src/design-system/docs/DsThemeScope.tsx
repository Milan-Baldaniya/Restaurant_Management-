'use client';

// Scopes one of the four M3 modes (light, dark, light high-contrast, dark high-contrast) and an optional
// brand seed over everything beneath it.
//
// Two colour systems have to agree, which is what the legacy page got wrong (it flipped only the first):
//   1. token CSS      --md-sys-color-*      switched by [data-theme] on <html> (tokens/colors.css)
//   2. MUI CSS vars   --md-palette-*        read by every M3* component (theme.vars.palette.m3.*);
//                                           light/dark come from [data-mui-color-scheme], and the two
//                                           high-contrast schemes are a different THEME OBJECT, so the
//                                           provider's theme is swapped for them.
// The scope's CssVarsProvider uses disableNestedContext so it emits its own stylesheet even though the
// root EmotionRegistry already mounted a provider with the same cssVarPrefix (MUI otherwise skips
// stylesheet generation for a nested provider with an equal prefix).

import * as React from 'react';
import { Experimental_CssVarsProvider as CssVarsProvider, useColorScheme } from '@mui/material/styles';
import { M3ThemeProvider, standardTheme, highContrastTheme, generateTheme, DEFAULT_SEED } from '@/design-system/theme';

export type DsMode = 'light' | 'dark' | 'lightHc' | 'darkHc';
export const DS_MODES: readonly DsMode[] = ['light', 'dark', 'lightHc', 'darkHc'];
export const DS_THEME_ATTR: Record<DsMode, string> = {
  light: 'light', dark: 'dark', lightHc: 'light-high-contrast', darkHc: 'dark-high-contrast',
};

export const modeParts = (m: DsMode) => ({ dark: m === 'dark' || m === 'darkHc', hc: m === 'lightHc' || m === 'darkHc' });
export const composeMode = (dark: boolean, hc: boolean): DsMode => (dark ? (hc ? 'darkHc' : 'dark') : hc ? 'lightHc' : 'light');
export const parseMode = (v: string | null | undefined): DsMode => (DS_MODES as readonly string[]).includes(v ?? '') ? (v as DsMode) : 'light';

interface DsThemeContextValue { mode: DsMode; seed: string }
const DsThemeContext = React.createContext<DsThemeContextValue>({ mode: 'light', seed: DEFAULT_SEED });
export const useDsTheme = () => React.useContext(DsThemeContext);

const camel = (s: string) => s.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase());
const applied = new Set<string>();

function clearSeed(root: HTMLElement) {
  applied.forEach((k) => root.style.removeProperty(k));
  applied.clear();
}

/** Overrides both colour systems for the active mode from a HCT-generated scheme. No-op for the default seed. */
function applySeed(root: HTMLElement, seed: string, mode: DsMode) {
  clearSeed(root);
  if (seed.toUpperCase() === DEFAULT_SEED) return;
  const res = generateTheme({ brandPrimaryHex: seed });
  const set = { light: res.light, dark: res.dark, lightHc: res.lightHighContrast, darkHc: res.darkHighContrast }[mode];
  const put = (k: string, v: string) => { root.style.setProperty(k, v); applied.add(k); };
  for (const [token, hex] of Object.entries(set.hex)) {
    put(`--md-sys-color-${token}`, hex);
    if (set.rgb[token]) put(`--md-sys-color-${token}-rgb`, set.rgb[token]);
    put(`--md-palette-m3-${camel(token)}`, hex);
  }
  const h = set.hex;
  const channels = (hex: string) => set.rgb[Object.keys(h).find((k) => h[k] === hex) ?? ''] ?? '';
  for (const r of ['primary', 'secondary', 'tertiary', 'error']) {
    put(`--md-palette-${r}-main`, h[r]);
    put(`--md-palette-${r}-contrastText`, h[`on-${r}`]);
    put(`--md-palette-${r}-container`, h[`${r}-container`]);
    put(`--md-palette-${r}-onContainer`, h[`on-${r}-container`]);
    const ch = channels(h[r]);
    if (ch) put(`--md-palette-${r}-mainChannel`, ch);
  }
  put('--md-palette-background-default', h.surface);
  put('--md-palette-background-paper', h['surface-container-low']);
  put('--md-palette-text-primary', h['on-surface']);
  put('--md-palette-text-secondary', h['on-surface-variant']);
  put('--md-palette-divider', h['outline-variant']);
}

function ThemeEffects({ mode, seed, syncDarkClass }: { mode: DsMode; seed: string; syncDarkClass: boolean }) {
  const { setMode } = useColorScheme();
  const { dark, hc } = modeParts(mode);

  React.useEffect(() => { setMode(dark ? 'dark' : 'light'); }, [dark, setMode]);

  React.useLayoutEffect(() => {
    const root = document.documentElement;
    const hadDark = root.classList.contains('dark');
    const apply = () => {
      root.setAttribute('data-theme', DS_THEME_ATTR[mode]);
      root.setAttribute('data-mui-color-scheme', dark ? 'dark' : 'light');
      root.setAttribute('data-ds-mode', mode);
      root.setAttribute('data-contrast', hc ? 'high' : 'standard');
      if (syncDarkClass) root.classList.toggle('dark', dark);
      root.style.colorScheme = dark ? 'dark' : 'light';
      applySeed(root, seed, mode);
    };
    apply();
    // The root provider (mounted by EmotionRegistry) also writes data-mui-color-scheme on mount and runs
    // its effect after ours; re-assert whenever anything else changes the two attributes we own.
    const mo = new MutationObserver(() => {
      if (root.getAttribute('data-mui-color-scheme') !== (dark ? 'dark' : 'light') || root.getAttribute('data-theme') !== DS_THEME_ATTR[mode]) apply();
    });
    mo.observe(root, { attributes: true, attributeFilter: ['data-mui-color-scheme', 'data-theme'] });
    return () => {
      mo.disconnect();
      clearSeed(root);
      if (syncDarkClass) root.classList.toggle('dark', hadDark);
    };
  }, [mode, seed, dark, hc, syncDarkClass]);

  // Screenshot / test synchronisation point: set once fonts are ready and two frames have painted.
  React.useEffect(() => {
    let cancelled = false;
    const ready = (document as Document & { fonts?: { ready: Promise<unknown> } }).fonts?.ready ?? Promise.resolve();
    ready.then(() => requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!cancelled) document.documentElement.setAttribute('data-ds-ready', `${mode}:${seed}`);
    })));
    return () => { cancelled = true; document.documentElement.removeAttribute('data-ds-ready'); };
  }, [mode, seed]);

  return null;
}

// syncDarkClass: the /design-system shell drives Tailwind's `dark` class from the mode. The restaurant app turns it off
// while legacy pages still hard-code a forced dark class, so a light mode there cannot flip their dark: variants.
export function DsThemeScope({ mode, seed = DEFAULT_SEED, syncDarkClass = true, children }: { mode: DsMode; seed?: string; syncDarkClass?: boolean; children: React.ReactNode }) {
  const { dark, hc } = modeParts(mode);
  const theme = hc ? highContrastTheme : standardTheme;
  const value = React.useMemo(() => ({ mode, seed }), [mode, seed]);
  return (
    <DsThemeContext.Provider value={value}>
      <CssVarsProvider theme={theme} disableNestedContext defaultMode={dark ? 'dark' : 'light'} modeStorageKey="ds-mui-mode">
        <M3ThemeProvider theme={theme}>
          <ThemeEffects mode={mode} seed={seed} syncDarkClass={syncDarkClass} />
          {children}
        </M3ThemeProvider>
      </CssVarsProvider>
    </DsThemeContext.Provider>
  );
}
