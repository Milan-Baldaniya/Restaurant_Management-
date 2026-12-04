'use client';

import * as React from 'react';
import { EntIconButton, EntMenu, type EntMenuProps } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import Link from 'next/link';
import { BrandLogo } from '@/components/brand/BrandLogo';
import type { CompanyRole } from '@/lib/platform/types';
import { LanguageSwitcher } from '@/components/restaurant/LanguageSwitcher';
import { ThemeToggle } from '@/components/restaurant/ThemeToggle';
import { px44 } from './ui';

// EntMenu is a MUI Menu when it is given an anchor, but its type lists only the unanchored form (see the back office's top bar).
const AnchoredMenu = EntMenu as unknown as React.ComponentType<
  EntMenuProps & { anchorEl: HTMLElement | null; onClose: () => void; slotProps?: Record<string, unknown>; id?: string }
>;

/** "ops@company.com" -> "O"; "rahul.shah@company.com" -> "RS". */
function initials(email: string): string {
  const words = email.split('@')[0].split(/[._-]+/).filter(Boolean);
  const letters = words.length > 1 ? [words[0][0], words[1][0]] : [(words[0] ?? '?')[0]];
  return letters.join('').toLocaleUpperCase();
}

/**
 * The portal's top bar: the sidebar toggle, the section title, and on the right the language, the theme and an account menu with who is
 * signed in and Sign out. It follows the back office's bar, with no restaurant switcher and no demo badge: this is the company's own place.
 */
export function PlatformTopBar({
  title,
  showNavToggle,
  navExpanded,
  navId,
  onToggleNav,
  name,
  email,
  role,
  onSignOut,
}: {
  title: string;
  showNavToggle: boolean;
  navExpanded: boolean;
  navId: string;
  onToggleNav: () => void;
  name: string;
  email: string;
  role: CompanyRole | null;
  onSignOut: () => void;
}) {
  const { t } = useLocale();
  const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
  const menuId = React.useId();
  const close = () => setAnchor(null);

  const items = [
    { label: name && name !== email.split('@')[0] ? `${name} · ${email}` : email, icon: 'account_circle', disabled: true },
    ...(role ? [{ label: t(`platform.team.roles.${role}`), icon: 'badge', disabled: true }] : []),
    { divider: true },
    { value: 'signout', label: t('platform.shell.signOut'), icon: 'logout', destructive: true },
  ];

  return (
    <header className="flex h-16 shrink-0 items-center gap-2 bg-surface px-3 m3-medium:px-4" data-testid="platform-topbar">
      {showNavToggle ? (
        <EntIconButton
          icon={navExpanded ? 'menu_open' : 'menu'}
          label={navExpanded ? t('platform.shell.collapse') : t('platform.shell.expand')}
          aria-expanded={navExpanded}
          aria-controls={navId}
          onClick={onToggleNav}
          data-testid="nav-toggle"
          sx={{ width: px44, height: px44 }}
        />
      ) : (
        // No sidebar on a phone, so the company's full logo stands at the left, where the sidebar's logo would be (and it links home).
        <Link
          href="/platform"
          className="flex min-h-11 shrink-0 items-center rounded-m3-sm pl-1 no-underline focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-secondary"
        >
          <BrandLogo height={32} priority />
        </Link>
      )}

      {/* On a phone the page name is centred between the logo and the buttons (the logo already says whose portal this is); from a tablet up it starts at the left. */}
      <div className="flex min-w-0 flex-1 flex-col items-center justify-center px-1 text-center leading-tight m3-medium:items-start m3-medium:px-2 m3-medium:text-start">
        <h1 className="m-0 max-w-full truncate text-m3-title-medium m3-medium:text-m3-title-large" data-testid="platform-title">
          {title}
        </h1>
        <p className="m-0 hidden truncate text-m3-label-medium text-on-surface-variant m3-medium:block">{t('platform.shell.subtitle')}</p>
      </div>

      <div className="flex items-center gap-1 m3-medium:gap-2">
        <div className="hidden m3-medium:block">
          <LanguageSwitcher />
        </div>
        <ThemeToggle />
        <button
          type="button"
          aria-label={t('platform.shell.account', { email })}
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
          onSelect={(value) => {
            close();
            if (value === 'signout') onSignOut();
          }}
          slotProps={{ list: { 'aria-label': t('platform.shell.account', { email }) }, paper: { sx: { maxWidth: 'calc(100vw - 16px)' } } }}
          data-testid="account-menu-list"
        />
      </div>
    </header>
  );
}
