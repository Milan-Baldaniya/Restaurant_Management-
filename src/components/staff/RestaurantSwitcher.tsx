'use client';

import * as React from 'react';
import { EntIcon, EntIconButton, EntMenu, useWindowSizeClass, type EntMenuProps } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import type { StaffRole } from '@/lib/services/types';
import { useStaff } from './StaffProvider';

// EntMenu is a MUI Menu when it is given an anchor (the menu-button pattern with focus handling and Escape), but its type lists only the
// unanchored form. These are the props it forwards to MUI.
const AnchoredMenu = EntMenu as unknown as React.ComponentType<
  EntMenuProps & { anchorEl: HTMLElement | null; onClose: () => void; slotProps?: Record<string, unknown>; id?: string }
>;

/**
 * For a person who works for more than one restaurant (a chain owner, a manager who covers two sites): the restaurant they are in, and a
 * menu of the others. Choosing one reloads the staff screens for it, and the choice is remembered on this device. A person with one
 * restaurant, and the demo, see nothing at all.
 *
 * It is a menu button, so the keyboard works as it does everywhere: Enter or Arrow Down opens it, arrows move, Escape closes and
 * returns to the button. On a phone it is a 44px icon, because the app bar has no room for a name; the name is in its accessible label.
 */
export function RestaurantSwitcher() {
  const { t } = useLocale();
  const { session, restaurant, switchRestaurant } = useStaff();
  const wide = ['expanded', 'large', 'xlarge'].includes(useWindowSizeClass());
  const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
  const buttonId = React.useId();
  const menuId = React.useId();

  const memberships = session.memberships ?? [];
  if (session.isDemo || memberships.length < 2) return null;

  const current = memberships.find((m) => m.restaurantId === (restaurant?.id ?? session.restaurantId)) ?? memberships[0];
  const roleName = (role: StaffRole) => t(`adminVenue.staff.roles.${role}`);
  const label = t('adminVenue.switcher.label', { name: current.name, role: roleName(current.role) });
  const open = anchor !== null;
  const close = () => setAnchor(null);

  const items = memberships.map((m) => ({
    value: m.restaurantId,
    label: `${m.name} · ${roleName(m.role)}${m.restaurantId === current.restaurantId ? ` (${t('adminVenue.switcher.current')})` : ''}`,
    // A tick for the one you are in, a shop for the rest: the mark is a shape, not only the menu's selected colour.
    icon: m.restaurantId === current.restaurantId ? 'check' : 'storefront',
  }));

  const choose = (restaurantId: string) => {
    if (restaurantId !== current.restaurantId) switchRestaurant(restaurantId);
  };

  return (
    <>
      {wide ? (
        <button
          type="button"
          id={buttonId}
          aria-label={label}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          data-testid="restaurant-switcher"
          onClick={(e) => setAnchor(e.currentTarget)}
          className="md-state-layer flex min-h-11 max-w-64 items-center gap-2 rounded-m3-full border border-outline-variant bg-surface px-4 text-start text-on-surface focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-secondary"
        >
          <EntIcon name="storefront" size={20} className="shrink-0 text-on-surface-variant" />
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate text-m3-label-large" data-testid="restaurant-switcher-name">
              {current.name}
            </span>
            <span className="truncate text-m3-label-small text-on-surface-variant">{roleName(current.role)}</span>
          </span>
          <EntIcon name="arrow_drop_down" size={24} className="shrink-0 text-on-surface-variant" />
        </button>
      ) : (
        <EntIconButton
          id={buttonId}
          icon="storefront"
          label={label}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          data-testid="restaurant-switcher"
          onClick={(e: React.MouseEvent<HTMLElement>) => setAnchor(e.currentTarget)}
          sx={{ width: (theme: any) => theme.spacing(11), height: (theme: any) => theme.spacing(11) }}
        />
      )}
      <AnchoredMenu
        id={menuId}
        open={open}
        anchorEl={anchor}
        onClose={close}
        items={items}
        value={current.restaurantId}
        onSelect={choose}
        slotProps={{ list: { 'aria-label': t('adminVenue.switcher.menuTitle') }, paper: { sx: { maxWidth: 'calc(100vw - 16px)' } } }}
        data-testid="restaurant-menu"
      />
    </>
  );
}
