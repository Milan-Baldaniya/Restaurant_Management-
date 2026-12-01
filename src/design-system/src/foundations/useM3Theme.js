import * as React from 'react';

/* useM3Theme — how every component in this library reaches the theme.
   The theme object IS the MUI theme built by library/theme/m3-theme.js (theme.vars.*, theme.m3.*,
   theme.typography.*, theme.transitions.*). Components read it through this local context rather
   than MUI's own hook for one reason: the library then carries ZERO package imports, so the same
   source runs in a bundled React + MUI app, in a plain <script> page, and inside this design
   system's compiled bundle without a resolver.

   In a bundled app:      <CssVarsProvider theme={t}><M3ThemeProvider theme={t}>…
   In a script-tag page:  window.M3Theme is picked up automatically. */
export const M3ThemeContext = React.createContext(null);

export function M3ThemeProvider({ theme, children }) {
  return React.createElement(M3ThemeContext.Provider, { value: theme }, children);
}

export function useM3Theme() {
  const fromContext = React.useContext(M3ThemeContext);
  if (fromContext) return fromContext;
  const global = typeof window !== 'undefined' ? window.M3Theme : null;
  if (global && global.standard) return global.standard;
  throw new Error(
    'M3 components need the theme: wrap them in <M3ThemeProvider theme={theme}> ' +
    '(theme from library/theme/m3-theme.js), or load that file so window.M3Theme exists.'
  );
}

export default useM3Theme;
