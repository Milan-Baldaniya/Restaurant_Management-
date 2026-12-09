'use client';

import * as React from 'react';
import { useAppTheme } from '@/providers/AppThemeProvider';
import { menuThemeOf, type MenuTheme } from './menu-theme';

/**
 * The cream and deep colours of the menu for the restaurant on screen (its brand seed) and the mode in use. React context crosses portals, so the dish drawer (a
 * dialog rendered into the body) calls this itself and sets the variables on its own element: CSS variables set on the menu's root would not reach it.
 */
export function useMenuTheme(): MenuTheme {
  const { prefs, resolvedDark } = useAppTheme();
  return React.useMemo(() => menuThemeOf(prefs.seed, resolvedDark), [prefs.seed, resolvedDark]);
}
