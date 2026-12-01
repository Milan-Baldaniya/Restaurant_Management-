'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { EntAdaptiveNavigation, EntBottomSheet, EntButton, EntIcon, useWindowSizeClass } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { LanguageSwitcher } from '@/components/restaurant/LanguageSwitcher';
import { useStaff } from '@/components/staff/StaffProvider';
import { useRestaurantTheming } from '@/components/guest/useRestaurantTheming';
import { AdminNav, navSlotWidth, type NavItem } from './shell/AdminNav';
import { AdminTopBar } from './shell/AdminTopBar';
import { customLabel, MODULE_CATALOG, moduleForPath } from './shell/modules';
import { useAdminModules } from './shell/useAdminModules';

const NAV_KEY = 'rm:v1:admin-nav';
const NAV_ID = 'admin-nav';
const SLOT_MOTION = 'width var(--md-sys-motion-duration-medium2) var(--md-sys-motion-easing-emphasized)';

/**
 * The back-office frame. It fills the window and never scrolls itself: only the content area scrolls, so the sidebar and the top bar stay where
 * they are. The sidebar is built from the restaurant's modules (the database says which screens it has, in what order, under what names).
 * A phone gets a bottom bar (four sections and More); from 600px a sidebar that collapses to an 80px rail and expands to a 256px drawer. From
 * 1200px that choice is remembered on the device; below it the expanded sidebar floats over the page and closes after a choice.
 */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const { t, locale } = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const { session, restaurant, signOut } = useStaff();
  const sizeClass = useWindowSizeClass();
  const { modules } = useAdminModules();
  const [moreOpen, setMoreOpen] = React.useState(false);
  const [wideExpanded, setWideExpanded] = React.useState(true);
  const [floatingOpen, setFloatingOpen] = React.useState(false);
  useRestaurantTheming(restaurant);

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

  const enabled = (modules ?? []).filter((m) => m.isEnabled);
  const labelOf = (key: keyof typeof MODULE_CATALOG) => {
    const own = modules?.find((m) => m.key === key);
    return (own && customLabel(own.label, locale)) || t(`adminShell.nav.${key}`);
  };
  const currentModule = moduleForPath(pathname);
  const items: NavItem[] = enabled.map((m) => ({
    key: m.key,
    label: labelOf(m.key),
    icon: MODULE_CATALOG[m.key].icon,
    href: MODULE_CATALOG[m.key].href,
    active: m.key === currentModule,
  }));

  // A restaurant that has not been given this section is taken to one it has.
  const blocked = modules !== null && currentModule !== null && !enabled.some((m) => m.key === currentModule);
  const fallback = enabled.find((m) => m.key !== 'kitchen') ?? null;
  React.useEffect(() => {
    if (blocked && fallback) router.replace(MODULE_CATALOG[fallback.key].href);
  }, [blocked, fallback, router]);

  // The bottom bar: four sections and More, or all of them when five fit.
  const barItems = items.length > 5 ? items.slice(0, 4) : items;
  const overflow = items.length > 5 ? items.slice(4) : [];
  const moreItem = { value: 'more', label: t('adminShell.nav.more'), icon: 'more_horiz' };
  const barValue = overflow.some((i) => i.active) ? 'more' : (items.find((i) => i.active)?.key ?? '');
  const bar = (
    <EntAdaptiveNavigation
      items={[...barItems.map((i) => ({ value: i.key, label: i.label, icon: i.icon, href: i.href })), ...(overflow.length ? [moreItem] : [])]}
      sections={[{ items: [] }]}
      value={barValue}
      onChange={(next: string) => {
        if (next === 'more') return setMoreOpen(true);
        const target = items.find((i) => i.key === next);
        if (target) router.push(target.href);
      }}
      drawerFrom="large"
      aria-label={t('adminShell.nav.label')}
    />
  );

  const title = currentModule ? labelOf(currentModule) : '';

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-surface text-on-surface" data-testid="admin-shell">
      <a
        href="#admin-main"
        className="absolute left-4 top-2 z-snackbar -translate-y-20 rounded-m3-sm bg-inverse-surface px-4 py-3 text-m3-label-large text-inverse-on-surface focus:translate-y-0"
      >
        {t('common.skipToContent')}
      </a>

      <AdminTopBar
        title={title}
        subtitle={restaurant?.name ?? ''}
        plan={restaurant?.plan ?? null}
        showNavToggle={!compact}
        navExpanded={expanded}
        navId={NAV_ID}
        onToggleNav={toggleNav}
        demo={session.isDemo}
        email={session.email}
        role={session.role}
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
              brandName={restaurant?.name ?? ''}
              logoUrl={restaurant?.logoUrl ?? null}
              label={t('adminShell.nav.label')}
              loading={modules === null}
              onNavigate={() => setFloatingOpen(false)}
            />
          </div>
        )}
        {floating ? <div className="md-scrim" aria-hidden="true" onClick={() => setFloatingOpen(false)} data-testid="nav-scrim" /> : null}

        {/* `relative` makes this the box that clips even absolutely positioned content (visually hidden text, popovers): without it a long
            list can push the whole document taller than the window and the page itself starts to scroll. */}
        <main id="admin-main" className="relative min-w-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain bg-surface-container-lowest">
          {blocked && fallback ? null : blocked ? (
            <section className="mx-auto flex max-w-xl flex-col items-start gap-3 p-6" data-testid="module-off">
              <h2 className="m-0 text-m3-headline-small">{t('adminShell.moduleOffTitle')}</h2>
              <p className="m-0 text-m3-body-large text-on-surface-variant">{t('adminShell.moduleOffBody')}</p>
            </section>
          ) : modules === null ? null : (
            children
          )}
        </main>
      </div>
      {compact && modules !== null ? bar : null}

      <EntBottomSheet open={moreOpen} modal onClose={() => setMoreOpen(false)}>
        <div className="flex flex-col gap-1 p-4 pb-8" data-testid="more-sheet">
          <h2 className="m-0 mb-2 text-m3-title-large">{t('adminShell.moreTitle')}</h2>
          {overflow.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              onClick={() => setMoreOpen(false)}
              className="md-state-layer flex min-h-14 items-center gap-4 rounded-m3-full px-4 text-m3-label-large text-on-surface no-underline hover:text-on-surface hover:no-underline"
            >
              <EntIcon name={item.icon} size={24} />
              {item.label}
            </Link>
          ))}
          <div className="px-2 pt-3">
            <LanguageSwitcher fullWidth />
          </div>
          <button
            type="button"
            onClick={() => void signOut()}
            data-testid="sign-out"
            className="md-state-layer mt-2 flex min-h-14 items-center gap-4 rounded-m3-full px-4 text-start text-m3-label-large text-error"
          >
            <EntIcon name="logout" size={24} />
            {t('adminShell.nav.signOut')}
          </button>
        </div>
      </EntBottomSheet>
    </div>
  );
}

/** Shown instead of a page when the person's restaurant could not be loaded at all. */
export function AdminUnavailable() {
  const { t } = useLocale();
  return (
    <section className="mx-auto flex max-w-xl flex-col items-start gap-4 p-6" data-testid="admin-unavailable">
      <h2 className="m-0 text-m3-headline-small">{t('adminShell.unavailableTitle')}</h2>
      <p className="m-0 text-m3-body-large text-on-surface-variant">{t('adminShell.unavailableBody')}</p>
      <EntButton component={Link} href="/kitchen" icon="skillet" sx={{ minHeight: (theme: any) => theme.spacing(11) }}>{t('adminShell.openKitchen')}</EntButton>
    </section>
  );
}
