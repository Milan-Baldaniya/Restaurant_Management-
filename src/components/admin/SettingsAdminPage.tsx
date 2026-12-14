'use client';

import * as React from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { EntButton, EntDialog, EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import type { RestaurantSettings } from '@/lib/services/types';
import { APP_DEFAULT_SEED, useAppTheme } from '@/providers/AppThemeProvider';
import { AdminPage } from './AdminPage';
import { BrandThemeCustomizer } from './venue/BrandThemeCustomizer';
import { PageState } from './venue/PageState';
import { AccountSection } from './venue/SettingsAccount';
import { SettingsCard } from './venue/SettingsCard';
import { SettingsNav, SETTINGS_PANEL_ID, settingsTabId, type SettingsTab } from './venue/SettingsNav';
import { BusinessSection, CurrencySection, GeneralSection, LanguagesSection, PlanSection, SecuritySection } from './venue/SettingsSections';
import { sameDraft, sectionsWithErrors, toDraft, toSettings, validate, type SectionId, type SettingsDraft } from './venue/settingsModel';
import { VenueToast } from './venue/VenueToast';
import { useResource, useVenue } from './venue/useVenue';
import { settingsErrorText } from './venue/venueErrors';

const px44 = (theme: any) => theme.spacing(11);

/** The sections, in the order of the side list. The icon names stay literal so the icon font picks them up. */
const SECTIONS: { id: SectionId; icon: string }[] = [
  { id: 'general', icon: 'storefront' },
  { id: 'appearance', icon: 'palette' },
  { id: 'languages', icon: 'translate' },
  { id: 'currency', icon: 'payments' },
  { id: 'business', icon: 'receipt_long' },
  { id: 'security', icon: 'qr_code_2' },
  { id: 'account', icon: 'account_circle' },
  { id: 'plan', icon: 'workspace_premium' },
];

const isSection = (value: string | null): value is SectionId => SECTIONS.some((s) => s.id === value);

/**
 * The restaurant's settings, one section at a time. A list of sections (a left panel on a wide screen, a row of chips on a phone)
 * picks what is shown; the form is held here, so what was typed in one section is still there after a visit to another, and one
 * sticky bar saves or discards all of it. The address carries the section (`?section=appearance`), so a section can be linked to.
 *
 * The brand colour is stored on the restaurant (the database), not in this browser: Save writes it there, the admin's own screens take
 * it on at once, and every other screen (guests, the kitchen) reads it from the restaurant the next time it loads.
 */
export function SettingsAdminPage() {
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
  const { t, setAllowedLocales, setCurrencyCode } = useLocale();
  const { setSeed } = useAppTheme();
  const { session, restaurant, admin } = useVenue();
  const pathname = usePathname();
  const search = useSearchParams();
  const { data, failed, reload, set } = useResource<RestaurantSettings>(() => admin.settings.get(restaurant), { live: false });

  const [draft, setDraft] = React.useState<SettingsDraft | null>(null);
  const [saving, setSaving] = React.useState(false);
  // What went wrong, and for which version of the form: change anything and the old complaint no longer applies.
  const [saveError, setSaveError] = React.useState<{ text: string; for: string } | null>(null);
  const [toast, setToast] = React.useState<string | null>(null);
  const [resetting, setResetting] = React.useState(false);
  const closeToast = React.useCallback(() => setToast(null), []);
  const headingRef = React.useRef<HTMLDivElement>(null);
  const shownOnce = React.useRef(false);

  const asked = search.get('section');
  const current: SectionId = isSection(asked) ? asked : 'general';

  // Whatever the service last returned becomes the form: on first load, after a save and after a reset.
  React.useEffect(() => {
    if (data) setDraft(toDraft(data));
  }, [data]);

  // Moving to another section starts it at its top, under the sticky chip row on a phone.
  React.useEffect(() => {
    if (!shownOnce.current) {
      shownOnce.current = true;
      return;
    }
    headingRef.current?.scrollIntoView({ block: 'start' });
  }, [current]);

  const saved = React.useMemo(() => (data ? toDraft(data) : null), [data]);

  if (!data || !draft || !saved) {
    return (
      <AdminPage>
        <PageState failed={failed} onRetry={reload} />
      </AdminPage>
    );
  }

  const errors = validate(draft);
  const withErrors = sectionsWithErrors(errors);
  const valid = withErrors.size === 0;
  const dirty = !sameDraft(draft, saved);
  const failure = saveError && saveError.for === JSON.stringify(draft) ? saveError : null;

  const patch = (change: Partial<SettingsDraft>) => setDraft((d) => (d ? { ...d, ...change } : d));

  const select = (id: SectionId) => {
    const params = new URLSearchParams(search.toString());
    if (id === 'general') params.delete('section');
    else params.set('section', id);
    const query = params.toString();
    // Null state: Next.js sees the call and tells useSearchParams about the new address.
    window.history.replaceState(null, '', query ? `${pathname}?${query}` : pathname);
  };

  // The admin's own screens take on the saved colour and languages straight away, the way a reload would.
  const applyToApp = (next: RestaurantSettings) => {
    setSeed(next.brandSeed ?? APP_DEFAULT_SEED);
    setAllowedLocales(next.enabledLocales);
    setCurrencyCode(next.currency);
  };

  const save = async () => {
    if (!valid || !dirty || saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      const result = await admin.settings.save(restaurant, toSettings(draft, data));
      set(result);
      applyToApp(result);
      setToast(t('adminVenue.settings.saved'));
    } catch (error) {
      setSaveError({ text: settingsErrorText(t, error), for: JSON.stringify(draft) });
    } finally {
      setSaving(false);
    }
  };

  const discard = () => {
    setDraft(saved);
    setSaveError(null);
  };

  const confirmReset = async () => {
    setResetting(false);
    // Only the demo has a database to reset; its code (and seed data) is loaded here, on the press, not with the page.
    (await import('@/lib/services/mock/db')).resetDb();
    const fresh = await admin.settings.get(restaurant);
    set(fresh);
    applyToApp(fresh);
    setToast(t('adminVenue.settings.resetDone'));
  };

  // The Account section is this screen's own addition: it has no entry in the restaurant strings, and it has no form to save.
  const sectionName = (id: SectionId) => (id === 'account' ? t('account.nav.account') : t(`adminVenue.settings.nav.${id}`));
  const sectionIntro = (id: SectionId) => (id === 'account' ? t('account.intro.account') : t(`adminVenue.settings.intro.${id}`));
  const tabs: SettingsTab<SectionId>[] = SECTIONS.map(({ id, icon }) => ({ id, icon, label: sectionName(id), problem: withErrors.has(id) }));
  const sharedProps = { draft, patch, errors };

  let status: { icon: string; text: string; alert?: boolean };
  if (!valid) status = { icon: 'error', text: t('adminVenue.settings.fixIn', { sections: tabs.filter((tab) => tab.problem).map((tab) => tab.label).join(', ') }) };
  else if (failure) status = { icon: 'error', text: failure.text, alert: true };
  else if (dirty) status = { icon: 'edit', text: t('adminVenue.settings.unsaved') };
  else status = { icon: 'check_circle', text: t('adminVenue.settings.allSaved') };

  return (
    <AdminPage description={t('adminVenue.settings.description')}>
      <div className="grid grid-cols-1 gap-4 m3-expanded:grid-cols-[15rem_minmax(0,1fr)] m3-expanded:items-start m3-expanded:gap-6">
        <SettingsNav tabs={tabs} current={current} onSelect={select} label={t('adminVenue.settings.nav.label')} problemText={t('adminVenue.settings.nav.needsFix')} />

        <div id={SETTINGS_PANEL_ID} role="tabpanel" aria-labelledby={settingsTabId(current)} data-testid={`settings-panel-${current}`} className="flex min-w-0 flex-col gap-4">
          <div ref={headingRef} className="flex scroll-mt-20 flex-col gap-1 m3-expanded:scroll-mt-6">
            <h2 className="m-0 text-m3-headline-small">{sectionName(current)}</h2>
            <p className="m-0 max-w-prose text-m3-body-medium text-on-surface-variant">{sectionIntro(current)}</p>
          </div>

          {current === 'general' ? (
            <GeneralSection {...sharedProps} slug={data.slug} onToast={setToast}>
              {session.isDemo ? (
                <SettingsCard id="settings-reset" title={t('adminVenue.settings.resetTitle')} body={t('adminVenue.settings.resetBody')}>
                  <div>
                    <EntButton variant="outlined" icon="restart_alt" onClick={() => setResetting(true)} sx={{ minHeight: px44, color: 'error.main', borderColor: 'error.main' }} data-testid="reset-demo">
                      {t('adminVenue.settings.reset')}
                    </EntButton>
                  </div>
                </SettingsCard>
              ) : null}
            </GeneralSection>
          ) : null}
          {current === 'appearance' ? <BrandThemeCustomizer value={draft.brand} onChange={(brand) => patch({ brand })} name={draft.name.trim() || data.name} logoUrl={draft.logoUrl} /> : null}
          {current === 'languages' ? <LanguagesSection {...sharedProps} /> : null}
          {current === 'currency' ? <CurrencySection {...sharedProps} /> : null}
          {current === 'business' ? <BusinessSection {...sharedProps} plan={restaurant.plan} /> : null}
          {current === 'security' ? <SecuritySection {...sharedProps} savedZone={data.timezone} /> : null}
          {current === 'account' ? <AccountSection email={session.email} roleLabel={session.role ? t(`adminVenue.staff.roles.${session.role}`) : ''} isDemo={session.isDemo} /> : null}
          {current === 'plan' ? <PlanSection plan={restaurant.plan} /> : null}
        </div>
      </div>

      {current === 'account' ? null : (
        <div className="sticky bottom-4 z-sticky flex flex-wrap items-center justify-between gap-3 rounded-m3-lg border border-outline-variant bg-surface-container-high p-3 ps-4" data-testid="save-bar">
          <p role={status.alert ? 'alert' : 'status'} className="m-0 flex min-w-0 items-center gap-2 text-m3-body-medium text-on-surface-variant" data-testid="save-status">
            {dirty && valid && !failure ? <span aria-hidden="true" data-testid="unsaved-dot" className="h-2 w-2 shrink-0 rounded-m3-full bg-primary" /> : null}
            <EntIcon name={status.icon} size={20} className="shrink-0" />
            <span className="min-w-0 break-words">{status.text}</span>
          </p>
          <div className="flex items-center gap-2">
            <EntButton variant="text" icon="undo" onClick={discard} disabled={!dirty || saving} sx={{ minHeight: px44 }} data-testid="discard-settings">
              {t('adminVenue.settings.discard')}
            </EntButton>
            <EntButton icon="save" onClick={() => void save()} disabled={!valid || !dirty} loading={saving} sx={{ minHeight: px44 }} data-testid="save-settings">
              {t('adminVenue.settings.save')}
            </EntButton>
          </div>
        </div>
      )}

      <EntDialog
        open={resetting}
        destructive
        icon="restart_alt"
        title={t('adminVenue.settings.resetConfirmTitle')}
        onClose={() => setResetting(false)}
        actions={
          <>
            <EntButton variant="text" onClick={() => setResetting(false)} sx={{ minHeight: px44 }}>
              {t('adminVenue.shared.cancel')}
            </EntButton>
            <EntButton variant="text" onClick={() => void confirmReset()} sx={{ minHeight: px44 }} data-testid="reset-confirm">
              {t('adminVenue.settings.resetConfirm')}
            </EntButton>
          </>
        }
      >
        {t('adminVenue.settings.resetConfirmBody')}
      </EntDialog>

      <VenueToast message={toast} onClose={closeToast} />
    </AdminPage>
  );
}
