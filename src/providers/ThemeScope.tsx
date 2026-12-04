'use client';

// Scopes one of the four M3 modes (light, dark, light high-contrast, dark high-contrast) and an optional
// brand seed over everything beneath it.
//
// Two colour systems have to agree:
//   1. token CSS      --md-sys-color-*      switched by [data-theme] on <html> (tokens/colors.css)
//   2. MUI CSS vars   --md-palette-*        read by every M3* component (theme.vars.palette.m3.*);
//                                           light/dark come from [data-mui-color-scheme], and the two
//                                           high-contrast schemes are a different THEME OBJECT, so the
//                                           provider's theme is swapped for them.
// The scope's CssVarsProvider uses disableNestedContext so it emits its own stylesheet even though the
// root EmotionRegistry already mounted a provider with the same cssVarPrefix (MUI otherwise skips
// stylesheet generation for a nested provider with an equal prefix).
//
// This scope is GLOBAL: it writes the mode and the seed onto <html>. A part of a page that needs its own colour (the demo phone on
// the home page) must not use it; it wraps itself in inline custom properties from `seedCssVars` instead.

import * as React from 'react';
import { Experimental_CssVarsProvider as CssVarsProvider, useColorScheme } from '@mui/material/styles';
import { M3ThemeProvider, standardTheme, highContrastTheme, generateTheme, DEFAULT_SEED } from '@/design-system/theme';
import { seedCssVars } from '@/design-system/theme/seed-vars';

export type ThemeMode = 'light' | 'dark' | 'lightHc' | 'darkHc';
const THEME_ATTR: Record<ThemeMode, string> = {
  light: 'light', dark: 'dark', lightHc: 'light-high-contrast', darkHc: 'dark-high-contrast',
};

export const modeParts = (m: ThemeMode) => ({ dark: m === 'dark' || m === 'darkHc', hc: m === 'lightHc' || m === 'darkHc' });
export const composeMode = (dark: boolean, hc: boolean): ThemeMode => (dark ? (hc ? 'darkHc' : 'dark') : hc ? 'lightHc' : 'light');

const applied = new Set<string>();

function clearSeed(root: HTMLElement) {
  applied.forEach((k) => root.style.removeProperty(k));
  applied.clear();
}

/** Overrides both colour systems for the active mode from a HCT-generated scheme. No-op for the default seed. */
function applySeed(root: HTMLElement, seed: string, mode: ThemeMode) {
  clearSeed(root);
  if (seed.toUpperCase() === DEFAULT_SEED) return;
  const res = generateTheme({ brandPrimaryHex: seed });
  const set = { light: res.light, dark: res.dark, lightHc: res.lightHighContrast, darkHc: res.darkHighContrast }[mode];
  for (const [name, value] of seedCssVars(set)) {
    root.style.setProperty(name, value);
    applied.add(name);
  }
}

function ThemeEffects({ mode, seed, syncDarkClass }: { mode: ThemeMode; seed: string; syncDarkClass: boolean }) {
  const { setMode } = useColorScheme();
  const { dark, hc } = modeParts(mode);

  React.useEffect(() => { setMode(dark ? 'dark' : 'light'); }, [dark, setMode]);

  React.useLayoutEffect(() => {
    const root = document.documentElement;
    const hadDark = root.classList.contains('dark');
    const apply = () => {
      root.setAttribute('data-theme', THEME_ATTR[mode]);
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
      if (root.getAttribute('data-mui-color-scheme') !== (dark ? 'dark' : 'light') || root.getAttribute('data-theme') !== THEME_ATTR[mode]) apply();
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

// syncDarkClass: drives Tailwind's `dark` class from the mode. The app turns it off while legacy pages still hard-code a forced dark
// class, so a light mode there cannot flip their dark: variants.
export function ThemeScope({ mode, seed = DEFAULT_SEED, syncDarkClass = true, children }: { mode: ThemeMode; seed?: string; syncDarkClass?: boolean; children: React.ReactNode }) {
  const { dark, hc } = modeParts(mode);
  const theme = hc ? highContrastTheme : standardTheme;
  return (
    <CssVarsProvider theme={theme} disableNestedContext defaultMode={dark ? 'dark' : 'light'} modeStorageKey="ds-mui-mode">
      <M3ThemeProvider theme={theme}>
        <ThemeEffects mode={mode} seed={seed} syncDarkClass={syncDarkClass} />
        {children}
      </M3ThemeProvider>
    </CssVarsProvider>
  );
}
