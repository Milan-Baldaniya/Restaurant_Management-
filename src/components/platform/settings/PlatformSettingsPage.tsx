'use client';

import * as React from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useLocale } from '@/i18n';
import { AdminPage } from '@/components/admin/AdminPage';
import { PageState } from '@/components/admin/venue/PageState';
import { AccountSection } from '@/components/admin/venue/SettingsAccount';
import { SETTINGS_PANEL_ID, SettingsNav, settingsTabId, type SettingsTab } from '@/components/admin/venue/SettingsNav';
import { usePlatform } from '../PlatformProvider';
import { AppearanceSection } from './AppearanceSection';
import { TeamSection } from './TeamSection';

type SectionId = 'account' | 'appearance' | 'team';

/** The sections in the order of the side list. The icon names stay literal so the icon font picks them up. */
const SECTIONS: { id: SectionId; icon: string }[] = [
  { id: 'account', icon: 'account_circle' },
  { id: 'appearance', icon: 'palette' },
  { id: 'team', icon: 'groups' },
];

const isSection = (value: string | null): value is SectionId => SECTIONS.some((s) => s.id === value);

/**
 * The company portal's settings, built like the restaurant's: a list of sections (a left panel on a wide screen, a row of chips on a
 * phone) picks what is shown, and the address carries the section (`?section=appearance`) so one can be linked to. Nothing here is a
 * form that needs a Save bar: the password card has its own button and the theme applies the moment it is chosen.
 */
export function PlatformSettingsPage() {
  // The screen reads the address, which Next asks to be read inside a Suspense boundary.
  return (
    <React.Suspense
      fallback={
        <AdminPage>
          <PageState failed={false} onRetry={() => undefined} />
        </AdminPage>
      }
    >
      <SettingsScreen />
    </React.Suspense>
  );
}

function SettingsScreen() {
  const { t } = useLocale();
  const { who } = usePlatform();
  const pathname = usePathname();
  const search = useSearchParams();
  const headingRef = React.useRef<HTMLDivElement>(null);
  const shownOnce = React.useRef(false);

  const asked = search.get('section');
  const current: SectionId = isSection(asked) ? asked : 'account';

  // Moving to another section starts it at its top, under the sticky chip row on a phone.
  React.useEffect(() => {
    if (!shownOnce.current) {
      shownOnce.current = true;
      return;
    }
    headingRef.current?.scrollIntoView({ block: 'start' });
  }, [current]);

  const select = (id: SectionId) => {
    const params = new URLSearchParams(search.toString());
    if (id === 'account') params.delete('section');
    else params.set('section', id);
    const query = params.toString();
    // Null state: Next.js sees the call and tells useSearchParams about the new address.
    window.history.replaceState(null, '', query ? `${pathname}?${query}` : pathname);
  };

  const tabs: SettingsTab<SectionId>[] = SECTIONS.map(({ id, icon }) => ({ id, icon, label: t(`account.nav.${id}`), problem: false }));

  return (
    <AdminPage description={t('account.platformSettings.description')}>
      <div className="grid grid-cols-1 gap-4 m3-expanded:grid-cols-[15rem_minmax(0,1fr)] m3-expanded:items-start m3-expanded:gap-6">
        <SettingsNav tabs={tabs} current={current} onSelect={select} label={t('account.nav.settings')} problemText="" />

        <div id={SETTINGS_PANEL_ID} role="tabpanel" aria-labelledby={settingsTabId(current)} data-testid={`settings-panel-${current}`} className="flex min-w-0 flex-col gap-4">
          <div ref={headingRef} className="flex scroll-mt-20 flex-col gap-1 m3-expanded:scroll-mt-6">
            <h2 className="m-0 text-m3-headline-small">{t(`account.nav.${current}`)}</h2>
            <p className="m-0 max-w-prose text-m3-body-medium text-on-surface-variant">{t(`account.intro.${current}`)}</p>
          </div>

          {current === 'account' ? <AccountSection name={who.name} email={who.email} roleLabel={who.role ? t(`platform.team.roles.${who.role}`) : ''} isDemo={false} /> : null}
          {current === 'appearance' ? <AppearanceSection /> : null}
          {current === 'team' ? <TeamSection /> : null}
        </div>
      </div>
    </AdminPage>
  );
}
