'use client';

import * as React from 'react';
import { EntIconButton, EntMenu, type EntMenuItem, type EntMenuProps } from '@/design-system/ent';
import { LOCALES, LOCALE_META, isLocale, useLocale } from '@/i18n';
import { useAppTheme, type Appearance } from '@/providers/AppThemeProvider';
import { LANGUAGE_NAME_FONT } from '@/components/restaurant/LanguageSwitcher';

// EntMenu is a MUI Menu when it is given an anchor, but its type lists only the unanchored form (see AdminTopBar).
const AnchoredMenu = EntMenu as unknown as React.ComponentType<EntMenuProps & { anchorEl: HTMLElement | null; onClose: () => void; slotProps?: Record<string, unknown>; id?: string }>;

const px44 = (theme: any) => theme.spacing(11);

const APPEARANCES: readonly { value: Appearance; key: 'guestMenuV2.themeSystem' | 'guestMenuV2.themeLight' | 'guestMenuV2.themeDark' }[] = [
  { value: 'system', key: 'guestMenuV2.themeSystem' },
  { value: 'light', key: 'guestMenuV2.themeLight' },
  { value: 'dark', key: 'guestMenuV2.themeDark' },
];

/**
 * The top bar's last button: a menu of the settings a guest touches once. The languages the restaurant offers, each in its own script so a guest finds theirs
 * whatever language the page is in, then the theme (automatic, light, dark). Both are one-of-many choices, so their rows are `menuitemradio` with the current one
 * checked (the pattern of the back office's profile menu).
 */
export function MoreMenu() {
  const { t, locale, setLocale, allowed } = useLocale();
  const { prefs, setAppearance } = useAppTheme();
  const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
  const menuId = React.useId();
  const languages = LOCALES.filter((l) => allowed.includes(l));

  const items: EntMenuItem[] = [
    ...(languages.length > 1
      ? [
          { label: t('common.language'), icon: 'translate', disabled: true, info: true },
          ...languages.map((l) => ({
            value: `lang:${l}`,
            label: <span style={{ fontFamily: LANGUAGE_NAME_FONT }}>{LOCALE_META[l].autonym}</span>,
            icon: l === locale ? 'radio_button_checked' : 'radio_button_unchecked',
            role: 'menuitemradio' as const,
            checked: l === locale,
          })),
          { divider: true },
        ]
      : []),
    { label: t('guestMenuV2.themeTitle'), icon: 'contrast', disabled: true, info: true },
    ...APPEARANCES.map(({ value, key }) => ({
      value: `theme:${value}`,
      label: t(key),
      icon: value === prefs.appearance ? 'radio_button_checked' : 'radio_button_unchecked',
      role: 'menuitemradio' as const,
      checked: value === prefs.appearance,
    })),
  ];

  return (
    <>
      <EntIconButton
        icon="more_vert"
        label={t('guestMenuV2.moreLabel')}
        aria-haspopup="menu"
        aria-expanded={anchor !== null}
        aria-controls={anchor ? menuId : undefined}
        data-testid="more-menu"
        onClick={(e: React.MouseEvent<HTMLElement>) => setAnchor(e.currentTarget)}
        sx={{ width: px44, height: px44 }}
      />
      <AnchoredMenu
        id={menuId}
        open={anchor !== null}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        items={items}
        onSelect={(value) => {
          if (typeof value !== 'string') return;
          if (value.startsWith('lang:') && isLocale(value.slice(5))) setLocale(value.slice(5) as typeof locale);
          else if (value.startsWith('theme:')) {
            const chosen = APPEARANCES.find((a) => a.value === value.slice(6));
            if (chosen) setAppearance(chosen.value);
          }
        }}
        slotProps={{ list: { 'aria-label': t('guestMenuV2.moreLabel') }, paper: { sx: { maxWidth: 'calc(100vw - 16px)' } } }}
        data-testid="more-menu-list"
      />
    </>
  );
}
