'use client';

import { EntIconButton } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { useAppTheme, type Appearance } from '@/providers/AppThemeProvider';

const NEXT: Record<Appearance, Appearance> = { system: 'light', light: 'dark', dark: 'system' };
const ICON: Record<Appearance, string> = { system: 'contrast', light: 'light_mode', dark: 'dark_mode' };

/** Cycles automatic, light and dark. One 44px button, so it fits a phone header next to the sign-in link. */
export function ThemeToggle() {
  const { prefs, setAppearance } = useAppTheme();
  const { t } = useLocale();
  const current = prefs.appearance;

  return (
    <EntIconButton
      icon={ICON[current]}
      label={t('theme.change', { mode: t(`theme.${current}`) })}
      onClick={() => setAppearance(NEXT[current])}
      data-testid="theme-toggle"
      sx={{ width: (theme: any) => theme.spacing(11), height: (theme: any) => theme.spacing(11) }}
    />
  );
}
