'use client';

import * as React from 'react';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v14-appRouter';
import { Experimental_CssVarsProvider as CssVarsProvider } from '@mui/material/styles';
import { M3ThemeProvider, standardTheme } from '@/design-system/theme';
import { AppThemeProvider } from '@/providers/AppThemeProvider';
import { LocaleProvider } from '@/i18n';
import { MobileInputManager } from '@/components/ui/MobileInputManager';

export default function EmotionRegistry({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AppRouterCacheProvider>
      <CssVarsProvider theme={standardTheme} defaultMode="system">
        <M3ThemeProvider theme={standardTheme}>
          <AppThemeProvider>
            <LocaleProvider>
              <MobileInputManager />
              {children}
            </LocaleProvider>
          </AppThemeProvider>
        </M3ThemeProvider>
      </CssVarsProvider>
    </AppRouterCacheProvider>
  );
}
