import * as React from 'react';

/**
 * The system's theme provider — real MUI Experimental_CssVarsProvider carrying the canonical M3 theme
 * (DESIGN.md Appendix A). Every application wraps its tree in exactly one of these and never
 * redefines the theme. Emits CSS custom properties under the "md" prefix, so light, dark and both
 * high-contrast schemes coexist without a remount.
 *
 * Mount exactly ONE per document. MUI resolves colour mode globally — it writes a single
 * data-mui-color-scheme attribute onto the document element — so nested providers cannot show
 * different modes side by side. To preview several schemes at once, use the [data-theme] scopes
 * shipped in tokens/colors.css instead (see guidelines/colors-dark.card.html).
 */
export interface EntThemeProviderProps {
  /** "system" follows the OS preference. lightHc / darkHc are the generated high-contrast schemes. */
  mode?: 'light' | 'dark' | 'lightHc' | 'darkHc' | 'system';
  /** Sets dir on <html>. RTL is equal to LTR (R6) — logical properties only. */
  dir?: 'ltr' | 'rtl';
  /** Renders MUI CssBaseline with the M3 reduced-motion and focus-ring corrections. */
  baseline?: boolean | 'scoped';
  children?: React.ReactNode;
}
export declare function EntThemeProvider(props: EntThemeProviderProps): JSX.Element;

/** Access the live MUI theme (palette roles, m3.shape, m3.state, transitions). */
export declare function useEntTheme(): any;
