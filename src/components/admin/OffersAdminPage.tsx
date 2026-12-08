'use client';

import * as React from 'react';
import { EntButton, EntIcon, EntSwitch } from '@/design-system/ent';
import { resolveLocalizedText, useLocale } from '@/i18n';
import type { MenuCategory, Offer } from '@/lib/services';
import { FoodLoader } from '@/components/ui/FoodLoader';
import { useStaff } from '@/components/staff/StaffProvider';
import { AdminPage } from './AdminPage';
import { ConfirmDialog } from './catalog/ConfirmDialog';
import { OfferEditorDialog } from './catalog/OfferEditorDialog';
import { OfferStatusChip } from './catalog/OfferStatusChip';
import { OfferTags } from './catalog/OfferTags';
import { TranslationHint } from './catalog/LanguageTabs';
import { anyPendingTranslation, offerStatus, px44, saveErrorKey, withFreshOfferWords, worstOpenState } from './catalog/catalog-utils';
import { offerSummary } from './catalog/offer-form';
import { useCatalogSnackbar } from './catalog/useCatalogSnackbar';
import { useDialogTarget } from './catalog/useDialogTarget';
import { useTranslationPolling, useTranslationStatus } from './catalog/useTranslationStatus';

/** Promo codes: the list as guests would read it, with each offer's state, and the builder to add, change and delete them. */
export function OffersAdminPage() {
  const { t, locale, currency, number, date, time } = useLocale();
  const { restaurant, services } = useStaff();
  const admin = services?.admin ?? null;

  const [offers, setOffers] = React.useState<Offer[] | null>(null);
  const [loadFailed, setLoadFailed] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [deleteFailed, setDeleteFailed] = React.useState(false);
  // What "now" is for the status chips. Re-read when the list changes, and every minute, so an offer that expires while the page is open says so.
  const [now, setNow] = React.useState(() => Date.now());
  // The menu, for the editor's category and dish pickers and for naming what each offer counts. Null until it is read (or when it could not be).
  const [menu, setMenu] = React.useState<MenuCategory[] | null>(null);
  const [menuFailed, setMenuFailed] = React.useState(false);
  const editor = useDialogTarget<{ offer: Offer | null }>();
  const removal = useDialogTarget<Offer>();
  const { show, snackbar } = useCatalogSnackbar();

  const load = React.useCallback(async () => {
    if (!admin || !restaurant) return;
    try {
      setOffers(await admin.offers.list(restaurant));
      setNow(Date.now());
      setLoadFailed(false);
    } catch {
      setLoadFailed(true);
    }
  }, [admin, restaurant]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const loadMenu = React.useCallback(async () => {
    if (!admin || !restaurant) return;
    try {
      setMenu(await admin.menu.list(restaurant));
      setMenuFailed(false);
    } catch {
      setMenuFailed(true);
    }
  }, [admin, restaurant]);

  React.useEffect(() => {
    void loadMenu();
  }, [loadMenu]);

  // While a title or description is waiting to be translated the list is read again every few seconds (two minutes at the most). Those
  // reads are silent and take only the words, so they never undo a switch the owner has just flipped.
  const translation = useTranslationStatus();
  const waitingForTranslation = React.useMemo(() => anyPendingTranslation((offers ?? []).map((o) => o.translationState)), [offers]);
  const pollOffers = React.useCallback(async () => {
    if (!admin || !restaurant) return;
    const fresh = await admin.offers.list(restaurant).catch(() => null);
    if (fresh) setOffers((current) => (current ? withFreshOfferWords(current, fresh) : fresh));
  }, [admin, restaurant]);
  useTranslationPolling(waitingForTranslation, pollOffers);

  React.useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  if (!admin || !restaurant) return null;

  const save = async (offer: Offer, previousCode?: string) => {
    setOffers(await admin.offers.save(restaurant, offer, previousCode));
    setNow(Date.now());
    editor.hide();
    show(t('adminCatalog.offers.saved', { code: offer.code }));
  };

  // The switch applies at once: the row changes first, and goes back with a message if the service refuses.
  const setActive = async (offer: Offer, isActive: boolean) => {
    const before = offers;
    setOffers((list) => list && list.map((o) => (o.code === offer.code ? { ...o, isActive } : o)));
    try {
      setOffers(await admin.offers.save(restaurant, { ...offer, isActive }, offer.code));
      show(t(isActive ? 'adminCatalog.offers.activated' : 'adminCatalog.offers.paused', { code: offer.code }));
    } catch (error) {
      setOffers(before);
      show(t(saveErrorKey(error)));
    }
  };

  const remove = async () => {
    const offer = removal.target;
    if (!offer) return;
    setBusy(true);
    setDeleteFailed(false);
    try {
      setOffers(await admin.offers.delete(restaurant, offer.code));
      removal.hide();
      show(t('adminCatalog.offers.deleted', { code: offer.code }));
    } catch {
      setDeleteFailed(true);
    } finally {
      setBusy(false);
    }
  };

  // The offer's kind in one line ("10% off · min ₹300 · up to ₹100", "Buy 1 get 1 free"): offer-form.ts.
  const summary = (o: Offer) => offerSummary(o, t, currency);

  // The editor is opened with the menu as it is now: dishes added since the page loaded are there to pick.
  const openEditor = (offer: Offer | null) => {
    editor.show({ offer });
    void loadMenu();
  };

  const when = (iso: string) => `${date(iso)}, ${time(iso)}`;
  const schedule = (o: Offer) =>
    o.startsAt && o.endsAt
      ? t('adminCatalog.offers.scheduleBetween', { start: when(o.startsAt), end: when(o.endsAt) })
      : o.startsAt
        ? t('adminCatalog.offers.scheduleFrom', { start: when(o.startsAt) })
        : o.endsAt
          ? t('adminCatalog.offers.scheduleUntil', { end: when(o.endsAt) })
          : t('adminCatalog.offers.scheduleAlways');

  const usage = (o: Offer) => {
    const used = o.redeemedCount ?? 0;
    if (o.maxRedemptions != null) return t('adminCatalog.offers.redeemedOf', { count: number(used), limit: number(o.maxRedemptions) });
    return used === 1 ? t('adminCatalog.offers.redeemedOne') : t('adminCatalog.offers.redeemed', { count: number(used) });
  };

  const editing = editor.target?.offer ?? null;

  return (
    <AdminPage
      description={t('adminCatalog.offers.description')}
      actions={
        <EntButton icon="add" onClick={() => openEditor(null)} sx={{ minHeight: px44 }} data-testid="add-offer">
          {t('adminCatalog.offers.add')}
        </EntButton>
      }
    >
      {offers === null && !loadFailed ? <FoodLoader fullScreen={false} text={t('common.loading')} /> : null}

      {loadFailed ? (
        <section className="flex flex-col items-start gap-3 py-4" data-testid="offers-load-error">
          <h2 className="m-0 text-m3-title-large">{t('adminCatalog.menu.loadError')}</h2>
          <EntButton icon="refresh" onClick={() => void load()} sx={{ minHeight: px44 }}>
            {t('common.retry')}
          </EntButton>
        </section>
      ) : null}

      {offers !== null && offers.length === 0 ? (
        <section className="flex flex-col items-start gap-3 py-4" data-testid="offers-empty">
          <h2 className="m-0 text-m3-title-large">{t('adminCatalog.offers.emptyTitle')}</h2>
          <p className="m-0 text-m3-body-large text-on-surface-variant">{t('adminCatalog.offers.emptyBody')}</p>
        </section>
      ) : null}

      {offers !== null && offers.length > 0 ? (
        <ul className="m-0 flex list-none flex-col gap-3 p-0" data-testid="offers-list">
          {offers.map((o) => {
            const status = offerStatus(o, now);
            return (
              <li
                key={o.code}
                data-testid={`offer-${o.code}`}
                data-status={status}
                className="flex flex-col gap-3 rounded-m3-lg border border-outline-variant bg-surface-container-low p-4 m3-medium:flex-row m3-medium:items-start m3-medium:justify-between"
              >
                <div className="flex min-w-0 flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="rounded-m3-sm border border-outline px-2 py-1 font-mono text-m3-title-small" data-testid="offer-code">
                      {o.code}
                    </span>
                    <h2 className="m-0 min-w-0 break-words text-m3-title-medium">{resolveLocalizedText(o.title, locale)}</h2>
                    <OfferStatusChip status={status} />
                  </div>
                  <p className="m-0 text-m3-label-large text-on-surface-variant" data-testid="offer-summary">
                    {summary(o)}
                  </p>
                  <OfferTags offer={o} menu={menu} />
                  <p className="m-0 text-m3-body-medium">{resolveLocalizedText(o.description, locale)}</p>
                  <TranslationHint state={worstOpenState(o.translationState)} testId={`offer-translation-${o.code}`} />
                  <p className="m-0 flex flex-wrap items-center gap-x-4 gap-y-1 text-m3-body-small text-on-surface-variant">
                    <span className="inline-flex items-center gap-1" data-testid="offer-schedule">
                      <EntIcon name="schedule" size={16} />
                      {schedule(o)}
                    </span>
                    <span className="inline-flex items-center gap-1" data-testid="offer-usage">
                      <EntIcon name="sell" size={16} />
                      {usage(o)}
                    </span>
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <EntSwitch checked={o.isActive !== false} aria-label={t('adminCatalog.offers.activeSwitch', { code: o.code })} onChange={(e: React.ChangeEvent<HTMLInputElement>) => void setActive(o, e.target.checked)} />
                  <EntButton variant="tonal" icon="edit" aria-label={t('adminCatalog.offers.editLabel', { code: o.code })} onClick={() => openEditor(o)} sx={{ minHeight: px44 }} data-testid={`edit-offer-${o.code}`}>
                    {t('adminCatalog.offers.edit')}
                  </EntButton>
                  <EntButton
                    variant="text"
                    icon="delete"
                    aria-label={t('adminCatalog.offers.deleteLabel', { code: o.code })}
                    onClick={() => {
                      setDeleteFailed(false);
                      removal.show(o);
                    }}
                    sx={{ minHeight: px44, color: 'error.main' }}
                    data-testid={`delete-offer-${o.code}`}
                  >
                    {t('adminCatalog.offers.delete')}
                  </EntButton>
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}

      {editor.target ? (
        <OfferEditorDialog
          key={editor.version}
          open={editor.open}
          offer={editing}
          takenCodes={(offers ?? []).map((o) => o.code).filter((code) => code !== editing?.code)}
          onClose={editor.hide}
          onSave={save}
          autoTranslate={translation.enabled}
          menu={menu}
          menuFailed={menuFailed}
        />
      ) : null}

      {removal.target ? (
        <ConfirmDialog
          open={removal.open}
          title={t('adminCatalog.offers.deleteTitle', { code: removal.target.code })}
          body={t('adminCatalog.offers.deleteBody')}
          busy={busy}
          error={deleteFailed ? t('adminCatalog.shared.saveError') : null}
          onConfirm={() => void remove()}
          onCancel={removal.hide}
        />
      ) : null}

      {snackbar}
    </AdminPage>
  );
}
