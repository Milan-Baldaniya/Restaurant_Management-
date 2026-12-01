'use client';

import { EntSegmentedButtons } from '@/design-system/ent';
import { LOCALES, LOCALE_META, isLocale, useLocale } from '@/i18n';

/**
 * English / हिन्दी / ગુજરાતી, each in its own script so a guest can find their language whatever the page is showing.
 * Shows only the languages the current restaurant offers (hidden when there is a single one).
 * Segments are at least 44px tall; labels may wrap, so a longer translation never clips.
 */
export function LanguageSwitcher({ fullWidth = false }: { fullWidth?: boolean }) {
  const { locale, setLocale, allowed, t } = useLocale();
  const offered = LOCALES.filter((l) => allowed.includes(l));
  if (offered.length < 2) return null;

  return (
    <EntSegmentedButtons
      label={t('common.language')}
      value={locale}
      onChange={(v) => isLocale(v) && setLocale(v)}
      segments={offered.map((l) => ({ value: l, label: LOCALE_META[l].autonym }))}
      data-testid="language-switcher"
      sx={{
        width: fullWidth ? '100%' : undefined,
        height: (theme: any) => theme.spacing(11),
        '& .MuiToggleButton-root.MuiToggleButton-root': {
          height: 'auto',
          minHeight: (theme: any) => theme.spacing(11),
          flex: fullWidth ? 1 : undefined,
          whiteSpace: 'normal',
          lineHeight: 1.5,
        },
      }}
    />
  );
}
