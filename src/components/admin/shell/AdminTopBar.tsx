'use client';

import * as React from 'react';
import { EntIconButton, EntMenu, useWindowSizeClass, type EntMenuItem, type EntMenuProps } from '@/design-system/ent';
import { LOCALES, LOCALE_META, isLocale, useLocale } from '@/i18n';
import Link from 'next/link';
import { BrandLogo } from '@/components/brand/BrandLogo';
import type { StaffRole } from '@/lib/services/types';
import { LANGUAGE_NAME_FONT, LanguageSwitcher } from '@/components/restaurant/LanguageSwitcher';
import { ThemeToggle } from '@/components/restaurant/ThemeToggle';
import { RestaurantSwitcher } from '@/components/staff/RestaurantSwitcher';

// EntMenu is a MUI Menu when it is given an anchor, but its type lists only the unanchored form (see RestaurantSwitcher).
const AnchoredMenu = EntMenu as unknown as React.ComponentType<
  EntMenuProps & { anchorEl: HTMLElement | null; onClose: () => void; slotProps?: Record<string, unknown>; id?: string }
>;

const px44 = (theme: any) => theme.spacing(11);

/** "owner@demo.test" -> "O"; "rahul.shah@x.com" -> "RS". */
function initials(email: string): string {
  const words = email.split('@')[0].split(/[._-]+/).filter(Boolean);
  const letters = words.length > 1 ? [words[0][0], words[1][0]] : [(words[0] ?? '?')[0]];
  return letters.join('').toLocaleUpperCase();
}

/**
 * The back office's top bar: the sidebar toggle (when there is a sidebar), the section title with the restaurant under it, and on the right the
 * language, theme, the restaurant switcher for people who work at several, and an account menu with who is signed in and Sign out.
 */
export function AdminTopBar({
  title,
  subtitle,
  plan,
  showNavToggle,
  navExpanded,
  navId,
  onToggleNav,
  demo,
  email,
  role,
  onSignOut,
}: {
  title: string;
  subtitle: string;
  /** The restaurant's plan; a Free restaurant sees a small chip that says so. */
  plan: 'free' | 'pro' | null;
  showNavToggle: boolean;
  navExpanded: boolean;
  navId: string;
  onToggleNav: () => void;
  demo: boolean;
  email: string;
  role: StaffRole | null;
  onSignOut: () => void;
}) {
  const { t, locale, setLocale, allowed } = useLocale();
  const phone = useWindowSizeClass() === 'compact';
  const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
  const menuId = React.useId();
  const close = () => setAnchor(null);

  // On a phone the language switch has no room in the bar (it shows there from a tablet up), so the languages are chosen here, under the profile button.
  const languages = phone ? LOCALES.filter((l) => allowed.includes(l)) : [];

  const items: EntMenuItem[] = [
    // Who is signed in, at which restaurant, and on which plan: shown here, when the profile is opened, and not in the bar itself.
    { label: email, icon: 'account_circle', disabled: true, info: true },
    ...(subtitle ? [{ label: role ? `${t(`adminVenue.staff.roles.${role}`)} · ${subtitle}` : subtitle, icon: 'storefront', disabled: true, info: true }] : []),
    ...(plan ? [{ label: t(`adminShell.plan.${plan}`), icon: plan === 'pro' ? 'workspace_premium' : 'qr_code_2', disabled: true, info: true }] : []),
    ...(languages.length > 1
      ? [
          { divider: true },
          { label: t('common.language'), icon: 'translate', disabled: true, info: true },
          ...languages.map((l) => ({
            value: `lang:${l}`,
            label: <span style={{ fontFamily: LANGUAGE_NAME_FONT }}>{LOCALE_META[l].autonym}</span>,
            icon: l === locale ? 'radio_button_checked' : 'radio_button_unchecked',
            role: 'menuitemradio' as const,
            checked: l === locale,
          })),
        ]
      : []),
    { divider: true },
    { value: 'signout', label: t('adminShell.nav.signOut'), icon: 'logout', destructive: true },
  ];

  return (
    <header className="flex h-16 shrink-0 items-center gap-2 bg-surface px-3 m3-medium:px-4" data-testid="admin-topbar">
      {showNavToggle ? (
        <EntIconButton
          icon={navExpanded ? 'menu_open' : 'menu'}
          label={navExpanded ? t('adminShell.nav.collapse') : t('adminShell.nav.expand')}
          aria-expanded={navExpanded}
          aria-controls={navId}
          onClick={onToggleNav}
          data-testid="nav-toggle"
          sx={{ width: px44, height: px44 }}
        />
      ) : (
        // No sidebar on a phone, so the company's full logo stands at the left, where the sidebar's logo would be (and it links home).
        <Link
          href="/admin"
          className="flex min-h-11 shrink-0 items-center rounded-m3-sm pl-1 no-underline focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-secondary"
        >
          <BrandLogo height={32} priority />
        </Link>
      )}

      {/* On a phone the page name is centred between the logo and the buttons; from a tablet up it starts at the left, beside the sidebar. */}
      <div className="flex min-w-0 flex-1 flex-col items-center justify-center px-1 text-center leading-tight m3-medium:items-start m3-medium:px-2 m3-medium:text-start">
        <h1 className="m-0 max-w-full truncate text-m3-title-medium m3-medium:text-m3-title-large">{title}</h1>
      </div>

      <div className="flex items-center gap-1 m3-medium:gap-2">
        {demo ? (
          <span className="hidden rounded-m3-sm bg-tertiary-container px-2 py-1 text-m3-label-medium text-on-tertiary-container m3-medium:inline" data-testid="demo-badge">
            {t('adminShell.demoData')}
          </span>
        ) : null}
        <RestaurantSwitcher />
        <div className="hidden m3-medium:block">
          <LanguageSwitcher />
        </div>
        <ThemeToggle />
        <button
          type="button"
          aria-label={t('adminShell.account.label', { email })}
          aria-haspopup="menu"
          aria-expanded={anchor !== null}
          aria-controls={anchor ? menuId : undefined}
          data-testid="account-menu"
          onClick={(e) => setAnchor(e.currentTarget)}
          className="md-state-layer ml-1 flex h-11 w-11 items-center justify-center rounded-m3-full bg-primary-container text-m3-label-large font-medium text-on-primary-container focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-secondary"
        >
          {initials(email)}
        </button>
        <AnchoredMenu
          id={menuId}
          open={anchor !== null}
          anchorEl={anchor}
          onClose={close}
          items={items}
          value={languages.length > 1 ? `lang:${locale}` : undefined}
          onSelect={(value) => {
            close();
            if (value === 'signout') onSignOut();
            else if (typeof value === 'string' && value.startsWith('lang:') && isLocale(value.slice(5))) setLocale(value.slice(5) as typeof locale);
          }}
          slotProps={{ list: { 'aria-label': t('adminShell.account.label', { email }) }, paper: { sx: { maxWidth: 'calc(100vw - 16px)' } } }}
          data-testid="account-menu-list"
        />
      </div>
    </header>
  );
}
