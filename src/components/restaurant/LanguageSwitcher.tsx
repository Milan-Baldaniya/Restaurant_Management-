'use client';

import { EntSegmentedButtons } from '@/design-system/ent';
import { LOCALES, LOCALE_META, isLocale, useLocale } from '@/i18n';

/**
 * The font stack for a language's own name. The names come from two 2 KB subsets (globals.css); the interface stack names the full Noto faces, which would
 * make every page download about 230 KB to draw three words. Used by the switcher and by the language rows of the back office's profile menu.
 */
export const LANGUAGE_NAME_FONT = 'var(--font-flex, "Roboto Flex"), "Restonu Language Names", Roboto, system-ui, sans-serif';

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
          fontFamily: LANGUAGE_NAME_FONT,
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
