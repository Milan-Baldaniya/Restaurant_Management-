import * as React from 'react';
import { Experimental_CssVarsProvider as CssVarsProvider, useTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { theme, highContrastTheme } from './theme';

export type EntColorMode = 'light' | 'dark' | 'lightHc' | 'darkHc' | 'system';

export interface EntThemeProviderProps {
  /** "system" follows the OS preference. lightHc / darkHc select the generated high-contrast pair. */
  mode?: EntColorMode;
  /** Sets dir on the document element. Wrap in an RTL-aware Emotion cache for full RTL support. */
  dir?: 'ltr' | 'rtl';
  baseline?: boolean;
  children?: React.ReactNode;
}

/**
 * The single theme entry point. MUI resolves colour mode globally (one data-mui-color-scheme attribute
 * on the document element), so mount exactly ONE provider per document — nested providers with
 * different modes all render the outermost mode.
 *
 * The single theme entry point. Every application mounts exactly one and never redefines the theme.
 * Scheme switching happens through CSS custom properties, not a remount.
 */
export function EntThemeProvider({ mode = 'light', dir = 'ltr', baseline = true, children }: EntThemeProviderProps) {
  React.useEffect(() => { document.documentElement.setAttribute('dir', dir); }, [dir]);

  const hc = mode === 'lightHc' || mode === 'darkHc';
  const muiMode = mode === 'lightHc' ? 'light' : mode === 'darkHc' ? 'dark' : mode;

  return (
    <CssVarsProvider
      theme={hc ? highContrastTheme : theme}
      defaultMode={muiMode}
      modeStorageKey={hc ? 'ent-m3-mode-hc' : 'ent-m3-mode'}
    >
      {baseline ? <CssBaseline /> : null}
      {children}
    </CssVarsProvider>
  );
}

/** Access the live theme — the only sanctioned way for product code to read theme values (§0.2). */
export const useEntTheme = useTheme;
