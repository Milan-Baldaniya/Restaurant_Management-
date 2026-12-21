'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { EntAdaptiveNavigation, EntBottomSheet, EntIcon, useWindowSizeClass } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { LanguageSwitcher } from '@/components/restaurant/LanguageSwitcher';
import { AdminNav, navSlotWidth, type NavItem } from '@/components/admin/shell/AdminNav';
import { PlatformTopBar } from './PlatformTopBar';
import { usePlatform } from './PlatformProvider';

const NAV_KEY = 'rm:v1:platform-nav';
const NAV_ID = 'platform-nav';
const SLOT_MOTION = 'width var(--md-sys-motion-duration-medium2) var(--md-sys-motion-easing-emphasized)';

type Section = 'dashboard' | 'customers' | 'qrScans' | 'team' | 'translations' | 'leads' | 'settings';
const SECTIONS: { key: Section; href: string; icon: string }[] = [
  { key: 'dashboard', href: '/platform', icon: 'dashboard' },
  { key: 'customers', href: '/platform/customers', icon: 'storefront' },
  { key: 'qrScans', href: '/platform/qr-scans', icon: 'qr_code_scanner' },
  { key: 'team', href: '/platform/team', icon: 'groups' },
  { key: 'translations', href: '/platform/translations', icon: 'translate' },
  { key: 'leads', href: '/platform/leads', icon: 'support_agent' },
  { key: 'settings', href: '/platform/settings', icon: 'settings' },
];

function sectionFor(pathname: string): Section | null {
  if (pathname === '/platform') return 'dashboard';
  if (pathname.startsWith('/platform/customers')) return 'customers';
  if (pathname.startsWith('/platform/qr-scans')) return 'qrScans';
  if (pathname.startsWith('/platform/team')) return 'team';
  if (pathname.startsWith('/platform/translations')) return 'translations';
  if (pathname.startsWith('/platform/leads')) return 'leads';
  if (pathname.startsWith('/platform/settings')) return 'settings';
  return null;
}

/**
 * The company portal's frame, built like the back office's: it fills the window and never scrolls itself, only the content does. A phone
 * gets a bottom bar; from 600px a sidebar that collapses to an 80px rail and expands to a 256px drawer (remembered on the device from
 * 1200px, floating over the page below it).
 */
export function PlatformShell({ children }: { children: React.ReactNode }) {
  const { t } = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const { who, signOut } = usePlatform();
  const sizeClass = useWindowSizeClass();
  const [moreOpen, setMoreOpen] = React.useState(false);
  const [wideExpanded, setWideExpanded] = React.useState(true);
  const [floatingOpen, setFloatingOpen] = React.useState(false);

  const compact = sizeClass === 'compact';
  const wide = sizeClass === 'large' || sizeClass === 'xlarge';
  const expanded = wide ? wideExpanded : floatingOpen;
  const floating = !wide && floatingOpen;

  React.useEffect(() => {
    try {
      setWideExpanded(window.localStorage.getItem(NAV_KEY) !== 'collapsed');
    } catch {
      /* blocked storage: the sidebar simply starts expanded */
    }
  }, []);

  const toggleNav = () => {
    if (!wide) return setFloatingOpen((open) => !open);
    setWideExpanded((open) => {
      try {
        window.localStorage.setItem(NAV_KEY, open ? 'collapsed' : 'expanded');
      } catch {
        /* the choice just won't persist */
      }
      return !open;
    });
  };

  // A floating sidebar closes after a choice, on Escape, and when the window grows wide enough to hold it beside the page.
  React.useEffect(() => setFloatingOpen(false), [pathname, wide]);
  React.useEffect(() => {
    if (!floatingOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setFloatingOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [floatingOpen]);

  const current = sectionFor(pathname);
  // "Settings" belongs to the account strings; the older three belong to the portal's own.
  const navLabel = (key: Section) => (key === 'settings' ? t('account.nav.settings') : t(`platform.nav.${key}`));
  const items: NavItem[] = SECTIONS.map((s) => ({ key: s.key, label: navLabel(s.key), icon: s.icon, href: s.href, active: s.key === current }));

  // The bottom bar takes at most five destinations: four sections and More. Any section beyond the fourth is listed in the More sheet.
  const barItems = items.slice(0, 4);
  const overflow = items.slice(4);
  const moreItem = { value: 'more', label: t('platform.shell.more'), icon: 'more_horiz' };
  const bar = (
    <EntAdaptiveNavigation
      items={[...barItems.map((i) => ({ value: i.key, label: i.label, icon: i.icon, href: i.href })), moreItem]}
      sections={[{ items: [] }]}
      value={overflow.some((i) => i.active) ? 'more' : (items.find((i) => i.active)?.key ?? '')}
      onChange={(next: string) => {
        if (next === 'more') return setMoreOpen(true);
        const target = items.find((i) => i.key === next);
        if (target) router.push(target.href);
      }}
      drawerFrom="large"
      aria-label={t('platform.shell.navLabel')}
    />
  );

  const title = pathname === '/platform/customers/new' ? t('platform.new.title') : current ? navLabel(current) : '';

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-surface text-on-surface" data-testid="platform-shell" data-mobile-shell="">
      <a
        href="#platform-main"
        className="absolute left-4 top-2 z-snackbar -translate-y-20 rounded-m3-sm bg-inverse-surface px-4 py-3 text-m3-label-large text-inverse-on-surface focus:translate-y-0"
      >
        {t('common.skipToContent')}
      </a>

      <PlatformTopBar
        title={title}
        showNavToggle={!compact}
        navExpanded={expanded}
        navId={NAV_ID}
        onToggleNav={toggleNav}
        name={who.name}
        email={who.email}
        role={who.role}
        onSignOut={() => void signOut()}
      />

      <div className="flex min-h-0 flex-1">
        {compact ? null : (
          <div className="relative shrink-0" style={{ width: navSlotWidth(expanded, floating), transition: SLOT_MOTION }}>
            <AdminNav
              id={NAV_ID}
              items={items}
              expanded={expanded}
              floating={floating}
              brandName={t('platform.shell.brand')}
              label={t('platform.shell.navLabel')}
              loading={false}
              onNavigate={() => setFloatingOpen(false)}
            />
          </div>
        )}
        {floating ? <div className="md-scrim" aria-hidden="true" onClick={() => setFloatingOpen(false)} data-testid="nav-scrim" /> : null}

        <main id="platform-main" data-mobile-main="" data-mobile-scroll-root="" className="relative min-w-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain bg-surface-container-lowest">
          {children}
        </main>
      </div>
      {compact ? bar : null}

      <EntBottomSheet open={moreOpen} modal onClose={() => setMoreOpen(false)}>
        <div className="flex flex-col gap-1 p-4 pb-8" data-testid="more-sheet">
          <h2 className="m-0 mb-2 text-m3-title-large">{t('platform.shell.more')}</h2>
          <p className="m-0 px-2 pb-2 text-m3-body-medium text-on-surface-variant">{who.email}</p>
          {overflow.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              onClick={() => setMoreOpen(false)}
              aria-current={item.active ? 'page' : undefined}
              data-testid={`more-${item.key}`}
              className="md-state-layer flex min-h-14 items-center gap-4 rounded-m3-full px-4 text-m3-label-large text-on-surface no-underline hover:text-on-surface hover:no-underline"
            >
              <EntIcon name={item.icon} size={24} />
              {item.label}
            </Link>
          ))}
          <div className="px-2 pt-1">
            <LanguageSwitcher fullWidth />
          </div>
          <button
            type="button"
            onClick={() => void signOut()}
            data-testid="sign-out"
            className="md-state-layer mt-2 flex min-h-14 items-center gap-4 rounded-m3-full px-4 text-start text-m3-label-large text-error"
          >
            <EntIcon name="logout" size={24} />
            {t('platform.shell.signOut')}
          </button>
        </div>
      </EntBottomSheet>
    </div>
  );
}
