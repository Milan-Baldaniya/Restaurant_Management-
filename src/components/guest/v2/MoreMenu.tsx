'use client';

import * as React from 'react';
import Link from 'next/link';
// MUI's own Menu and MenuItem, not EntMenu: the rows here need a test id, and one of them is a link (My orders); EntMenu's rows are values only. The rows are drawn the
// way EntMenu draws them (48 px, the same icon and text colours), so this menu looks like every other menu of the app.
import { Divider, ListItemIcon, ListItemText, Menu, MenuItem } from '@mui/material';
import { EntIcon } from '@/design-system/ent';
import { LOCALES, LOCALE_META, useLocale } from '@/i18n';
import type { RestaurantInfo, TableRef } from '@/lib/services';
import { useAppTheme, type Appearance } from '@/providers/AppThemeProvider';
import { LANGUAGE_NAME_FONT } from '@/components/restaurant/LanguageSwitcher';
import { ICON_BUTTON } from './layout';
import { ThinIcon } from './ThinIcon';
import { WaiterNotices, mmss, useWaiterCall } from './WaiterButton';

const APPEARANCES: readonly { value: Appearance; key: 'guestMenuV2.themeSystem' | 'guestMenuV2.themeLight' | 'guestMenuV2.themeDark' }[] = [
  { value: 'system', key: 'guestMenuV2.themeSystem' },
  { value: 'light', key: 'guestMenuV2.themeLight' },
  { value: 'dark', key: 'guestMenuV2.themeDark' },
];

const ROW = { minHeight: 48, paddingInline: 3, gap: 3, color: 'm3.onSurface' } as const;
const INFO_ROW = { ...ROW, '&.Mui-disabled': { opacity: 1 } } as const;
const ICON = { minWidth: 0, color: 'm3.onSurfaceVariant' } as const;

/**
 * The top bar's last button, three dots, and the menu it opens (docs/menu/guest-v2-spec.md): where a restaurant takes orders, "Call waiter" (at a real table) and "My
 * orders" first, the two things a guest at the table reaches for most; then the languages the restaurant offers, each in its own script so a guest finds theirs whatever
 * language the page is in, and the theme (automatic, light, dark). Languages and themes are one-of-many choices, so their rows are `menuitemradio` with the current one
 * checked (the pattern of the back office's profile menu). A Free menu has the languages and the theme only.
 *
 * The call to the waiter is the same call as the current menu's bell, with its 45 second wait; what it says (a snackbar, a line for screen readers) is drawn beside the menu
 * (`WaiterNotices`), because the menu closes when the row is pressed.
 */
export function MoreMenu({ restaurant, table, ordering, onRateUs }: { restaurant: RestaurantInfo; table: TableRef | null; ordering: boolean; onRateUs?: () => void }) {
  const { t, locale, setLocale, allowed } = useLocale();
  const { prefs, setAppearance } = useAppTheme();
  const waiter = useWaiterCall(restaurant, ordering ? table : null);
  const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
  const menuId = React.useId();
  const languages = LOCALES.filter((l) => allowed.includes(l));
  const close = () => setAnchor(null);

  const radioRow = (key: string, checked: boolean, label: React.ReactNode, onSelect: () => void) => (
    <MenuItem
      key={key}
      role="menuitemradio"
      aria-checked={checked}
      onClick={() => {
        onSelect();
        close();
      }}
      sx={ROW}
    >
      <ListItemIcon sx={ICON}>
        <EntIcon name={checked ? 'radio_button_checked' : 'radio_button_unchecked'} size={24} />
      </ListItemIcon>
      <ListItemText>{label}</ListItemText>
    </MenuItem>
  );
  const infoRow = (key: string, icon: string, label: string) => (
    <MenuItem key={key} disabled sx={INFO_ROW}>
      <ListItemIcon sx={ICON}>
        <EntIcon name={icon} size={24} />
      </ListItemIcon>
      <ListItemText>{label}</ListItemText>
    </MenuItem>
  );

  // "Rate us" is for every menu that has reviews on (a Free one too), so it stands outside the ordering block.
  const rateRow = onRateUs ? (
    <MenuItem
      key="rate"
      data-testid="rate-us"
      onClick={() => {
        close();
        onRateUs();
      }}
      sx={ROW}
    >
      <ListItemIcon sx={ICON}>
        <EntIcon name="star" size={24} />
      </ListItemIcon>
      <ListItemText>{t('guestReview.more.rateUs')}</ListItemText>
    </MenuItem>
  ) : null;

  const rows: React.ReactNode[] = [];
  if (ordering) {
    if (waiter.available) {
      rows.push(
        <MenuItem
          key="waiter"
          data-testid="call-waiter"
          data-state={waiter.waiting ? 'waiting' : 'idle'}
          disabled={waiter.waiting || waiter.sending}
          onClick={() => {
            close();
            void waiter.call();
          }}
          sx={ROW}
        >
          <ListItemIcon sx={ICON}>
            <EntIcon name={waiter.waiting ? 'notifications_active' : 'notifications'} size={24} />
          </ListItemIcon>
          <ListItemText>{waiter.waiting ? `${t('waiter.notified')} · ${mmss(waiter.remaining)}` : t('waiter.call')}</ListItemText>
        </MenuItem>,
      );
    }
    rows.push(
      <MenuItem key="orders" component={Link} href={`/r/${restaurant.slug}/orders`} data-testid="my-orders-link" onClick={close} sx={{ ...ROW, textDecoration: 'none', '&:hover': { textDecoration: 'none' } }}>
        <ListItemIcon sx={ICON}>
          <EntIcon name="receipt_long" size={24} />
        </ListItemIcon>
        <ListItemText>{t('menu.myOrders')}</ListItemText>
      </MenuItem>,
    );
  }
  if (rateRow) rows.push(rateRow);
  if (rows.length > 0) rows.push(<Divider key="d-actions" sx={{ marginBlock: 2 }} />);
  if (languages.length > 1) {
    rows.push(
      infoRow('h-language', 'translate', t('common.language')),
      ...languages.map((l) => radioRow(`lang:${l}`, l === locale, <span style={{ fontFamily: LANGUAGE_NAME_FONT }}>{LOCALE_META[l].autonym}</span>, () => setLocale(l))),
      <Divider key="d-language" sx={{ marginBlock: 2 }} />,
    );
  }
  rows.push(
    infoRow('h-theme', 'contrast', t('guestMenuV2.themeTitle')),
    ...APPEARANCES.map(({ value, key }) => radioRow(`theme:${value}`, value === prefs.appearance, t(key), () => setAppearance(value))),
  );

  return (
    <>
      <button
        type="button"
        data-testid="more-menu"
        aria-label={t('guestMenuV2.moreLabel')}
        title={t('guestMenuV2.moreLabel')}
        aria-haspopup="menu"
        aria-expanded={anchor !== null}
        aria-controls={anchor ? menuId : undefined}
        onClick={(e) => setAnchor(e.currentTarget)}
        className={ICON_BUTTON}
      >
        <ThinIcon name="more_vert" size={24} />
      </button>
      <Menu
        id={menuId}
        open={anchor !== null}
        anchorEl={anchor}
        onClose={close}
        slotProps={{ list: { 'aria-label': t('guestMenuV2.moreLabel') }, paper: { sx: { maxWidth: 'calc(100vw - 16px)' } } }}
        data-testid="more-menu-list"
      >
        {rows}
      </Menu>
      <WaiterNotices waiter={waiter} />
    </>
  );
}
