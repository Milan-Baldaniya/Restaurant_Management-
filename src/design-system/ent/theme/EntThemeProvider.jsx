'use client';

import React from 'react';
import { CssBaseline, ScopedCssBaseline } from '@mui/material';
import { Experimental_CssVarsProvider as CssVarsProvider, useColorScheme, useTheme } from '@mui/material/styles';
import { entTheme, entThemeHighContrast } from '../ent-theme';

// DESIGN.md §1.4 / Appendix A — the single entry point every application mounts.
// Scheme switching happens through CSS custom properties (MUI CSS variables mode), not a remount.
//
// #128: `defaultMode` alone does NOT work. It seeds the initial value only, and MUI persists the
// resolved mode in localStorage under `modeStorageKey` — which then wins over `defaultMode` on every
// later render and reload. So passing mode="dark" left the palette on light: verified by capturing
// light/dark/lightHc through this provider (design-system/proof/), where light and dark came out
// pixel-identical while lightHc differed. High contrast only appeared to work because it swaps the
// whole `theme` object, which IS a real prop change.
// The mode must be pushed imperatively via useColorScheme().setMode() whenever the prop changes.
// ModeSync renders nothing; it exists solely to own that effect INSIDE the provider, because
// useColorScheme() is only valid below CssVarsProvider.
function ModeSync({ mode }) {
  const { setMode } = useColorScheme();
  React.useEffect(() => {
    // Keep MUI's own state in agreement…
    setMode(mode);
    // …but do not depend on it. Verified: with only setMode(), `data-mui-color-scheme` stayed
    // "light" and localStorage['ent-m3-mode'] stayed "light" even though ModeSync was mounted and
    // running (confirmed present in the compiled bundle). MUI's persisted mode wins over both
    // `defaultMode` and `setMode` in this UMD/CssVars configuration.
    // This attribute is exactly what MUI writes internally, and it is the selector the theme's
    // generated custom properties are emitted under ([data-mui-color-scheme="dark"]), so setting
    // it directly is the same operation — just prop-driven and deterministic.
    // (Port: "system" is left to MUI, which resolves it to light/dark itself — writing the literal
    // string "system" would match no stylesheet.)
    if (mode !== 'system') document.documentElement.setAttribute('data-mui-color-scheme', mode);
  }, [mode, setMode]);
  return null;
}

// Port: CssBaseline is page-global (it styles <body>/<html>), which is right for an app and wrong inside the
// design-system canvas, where it would restyle the surrounding shell. baseline="scoped" gives the SAME body
// rules (body1 typography, text colour, box-sizing, the theme's focus ring and reduced-motion overrides) to a
// wrapper that generates no box of its own, so the children are laid out exactly as if they were in <body>.
const SCOPED_BASELINE_SX = {
  display: 'contents',
  '& :where(button, a, [role="button"], input, select, textarea):focus-visible': {
    outline: '3px solid var(--md-palette-secondary-main)', outlineOffset: '2px',
  },
  '@media (prefers-reduced-motion: reduce)': {
    '&, & *, & *::before, & *::after': { animationDuration: '1ms !important', transitionDuration: '1ms !important', scrollBehavior: 'auto !important' },
  },
};

export function EntThemeProvider({ mode = 'light', dir = 'ltr', baseline = true, children }) {
  // Hooks run before any early return — never conditionally (rules of hooks).
  React.useEffect(() => { document.documentElement.setAttribute('dir', dir); }, [dir]);

  const hc = mode === 'lightHc' || mode === 'darkHc';
  const theme = hc ? entThemeHighContrast : entTheme;
  const muiMode = mode === 'lightHc' ? 'light' : mode === 'darkHc' ? 'dark' : mode;
  // Port: disableNestedContext. The Ent theme is mounted INSIDE the host app's own CssVarsProvider (the design-system
  // shell's), and both use cssVarPrefix "md". Without it MUI treats this as a nested provider, reuses the outer mode and
  // skips the stylesheet when the prefixes match — so the Ent palette would never be emitted and Ent components would
  // render with the outer theme's values. Standalone (no outer provider) it is a no-op.
  return (
    <CssVarsProvider theme={theme} defaultMode={muiMode} modeStorageKey={hc ? 'ent-m3-mode-hc' : 'ent-m3-mode'} disableNestedContext>
      <ModeSync mode={muiMode} />
      {baseline === true ? <CssBaseline /> : null}
      {baseline === 'scoped' ? <ScopedCssBaseline sx={SCOPED_BASELINE_SX}>{children}</ScopedCssBaseline> : children}
    </CssVarsProvider>
  );
}

// Reads the live MUI theme — the only sanctioned way for Layer 4 to reach theme values (§0.2).
export function useEntTheme() {
  return useTheme();
}
