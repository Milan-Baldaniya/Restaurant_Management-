'use client';

import * as React from 'react';
import { EntButton, EntSegmentedButtons, EntSwitch, EntTextField } from '@/design-system/ent';
import { LOCALES, LOCALE_META, useLocale, type Locale, type MessageKey } from '@/i18n';
import { OfferChips } from '@/components/restaurant/OfferChips';
import type { MenuCategory, Offer } from '@/lib/services';
import { CatalogDialog } from './CatalogDialog';
import { FormAlert } from './FormAlert';
import { LanguageTabs } from './LanguageTabs';
import { OfferBanner } from './OfferBanner';
import { OfferScopeFields } from './OfferScopeFields';
import { SEGMENTS_WRAP, hasAnyText, localizedOf, px44, saveErrorKey, visibleStates, type TabStatus } from './catalog-utils';
import {
  OFFER_FIELD_ID, OFFER_FIELD_ORDER, draftOf, offerFromDraft, offerHeadline, offerRuleSentence, offerSummary, problemsOf, type FreeMode, type OfferDraft, type OfferField, type OfferKind, type OfferProblems,
} from './offer-form';

/** The offer service refuses in sentences (a database rule, or the demo's checks); the ones a person can fix are explained in their language. */
function offerErrorKey(error: unknown): MessageKey {
  const text = error instanceof Error ? error.message : '';
  if (/end after it starts|offers_window/i.test(text)) return 'adminCatalog.offers.endBeforeStart';
  return saveErrorKey(error);
}

/**
 * The offer builder: the code, the kind of offer (a percent off the order, or buy X get Y), the discount, what it counts, whether it applies by itself, the
 * limits and dates, and a title and description per language, with what a guest will see beside (or, on a narrow window, below) the form. The code is forced to
 * upper case as it is typed and must be new.
 *
 * With `autoTranslate` on (the server translates the languages left empty) one language with a title is enough, and the tabs show where each language stands.
 * `menu` is the restaurant's menu, for the category and dish pickers; null while it is loading, or when it could not be loaded (`menuFailed`).
 */
export function OfferEditorDialog({
  open,
  offer,
  takenCodes,
  onClose,
  onSave,
  autoTranslate = false,
  menu = null,
  menuFailed = false,
}: {
  open: boolean;
  /** The offer being edited, or null for a new one. */
  offer: Offer | null;
  /** Codes of the other offers: this one may not reuse them. */
  takenCodes: string[];
  onClose: () => void;
  /** Rejects when the service refuses, so the form can say so and keep what was typed. */
  onSave: (offer: Offer, previousCode?: string) => Promise<void>;
  /** Automatic translation is on for this restaurant: one language is enough, and the others are made from it. */
  autoTranslate?: boolean;
  menu?: MenuCategory[] | null;
  menuFailed?: boolean;
}) {
  const { t, currency, number } = useLocale();
  const zone = React.useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, []);
  const [saved] = React.useState(() => draftOf(offer));
  const [draft, setDraft] = React.useState<OfferDraft>(saved);
  const [lang, setLang] = React.useState<Locale>('en');
  const [attempted, setAttempted] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [saveFailed, setSaveFailed] = React.useState<MessageKey | null>(null);
  const [focus, setFocus] = React.useState<{ field: OfferField } | null>(null);

  const problems = problemsOf(draft, takenCodes, autoTranslate, menu);
  const shown: OfferProblems = attempted ? problems : {};
  const set = <K extends keyof OfferDraft>(key: K, value: OfferDraft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const patch = (changes: Partial<OfferDraft>) => setDraft((d) => ({ ...d, ...changes }));
  const setText = (key: 'titles' | 'descriptions', value: string) => setDraft((d) => ({ ...d, [key]: { ...d[key], [lang]: value } }));
  const text = (key: MessageKey | undefined) => (key ? t(key) : undefined);
  const buyGet = draft.kind === 'buy_get';

  React.useEffect(() => {
    if (focus) document.getElementById(OFFER_FIELD_ID[focus.field])?.focus();
  }, [focus]);

  const status = Object.fromEntries(
    LOCALES.map((l): [Locale, TabStatus] => {
      // Automatic translation: nothing is "missing" (the others are made), and a missing title is missing in every language.
      if (autoTranslate) return [l, shown.title ? 'error' : 'ok'];
      if (l === 'en') return [l, shown.title ? 'error' : 'ok'];
      const missing = !draft.titles[l].trim() || (!!draft.descriptions.en.trim() && !draft.descriptions[l].trim());
      return [l, missing ? 'incomplete' : 'ok'];
    }),
  ) as Record<Locale, TabStatus>;
  const states = autoTranslate && offer ? visibleStates(offer.translationState, [draft.titles, draft.descriptions], [saved.titles, saved.descriptions]) : undefined;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setAttempted(true);
    setSaveFailed(null);
    const first = OFFER_FIELD_ORDER.find((f) => problems[f]);
    if (first) {
      if (first === 'title') setLang('en');
      return setFocus({ field: first });
    }
    setSaving(true);
    try {
      await onSave(offerFromDraft(draft, menu), offer?.code);
    } catch (error) {
      setSaveFailed(offerErrorKey(error));
    } finally {
      setSaving(false);
    }
  };

  // What the form describes right now: the guest's chip, the one-line summary and, for buy X get Y, the rule in plain words.
  const preview = offerFromDraft(draft, menu);
  const titles = localizedOf(draft.titles);
  const previewTitle = Object.keys(titles).length > 0 ? titles : { en: t('adminCatalog.offers.previewEmpty') };
  const hasProblems = attempted && Object.keys(problems).length > 0;
  const rule = offerRuleSentence(preview, t);
  const chipReady = offerHeadline(preview, t) !== null;

  return (
    <CatalogDialog
      open={open}
      wide
      title={offer ? t('adminCatalog.offers.editTitle') : t('adminCatalog.offers.addTitle')}
      onClose={onClose}
      data-testid="offer-editor"
      actions={
        <>
          <EntButton variant="text" onClick={onClose} sx={{ minHeight: px44 }} data-testid="offer-cancel">
            {t('adminCatalog.shared.cancel')}
          </EntButton>
          <EntButton type="submit" form="offer-form" loading={saving} sx={{ minHeight: px44 }} data-testid="offer-save">
            {t('adminCatalog.shared.save')}
          </EntButton>
        </>
      }
    >
      <form id="offer-form" noValidate onSubmit={submit} className="grid gap-6 pt-2 text-on-surface m3-large:grid-cols-[minmax(0,1fr)_20rem] m3-large:gap-8">
        <div className="flex min-w-0 flex-col gap-6">
          {hasProblems ? <FormAlert>{t('adminCatalog.shared.formError')}</FormAlert> : null}
          {saveFailed ? <FormAlert>{t(saveFailed)}</FormAlert> : null}

          <EntTextField
            id="offer-code"
            name="code"
            label={t('adminCatalog.offers.code')}
            supportingText={draft.auto ? t('adminCatalog.offers.codeHintAuto') : t('adminCatalog.offers.codeHint')}
            required
            value={draft.code}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => set('code', e.target.value.toUpperCase())}
            error={!!shown.code}
            errorText={shown.code ? t(shown.code, { code: draft.code.trim().toUpperCase() }) : undefined}
            counterMax={16}
            autoFocus={!offer}
            slotProps={{ htmlInput: { autoCapitalize: 'characters', autoComplete: 'off', spellCheck: false, className: 'font-mono' } }}
          />

          <div className="flex flex-col gap-2">
            <p className="m-0 text-m3-title-small">{t('adminCatalog.offers.kindLabel')}</p>
            <EntSegmentedButtons
              label={t('adminCatalog.offers.kindLabel')}
              value={draft.kind}
              onChange={(value: OfferKind) => set('kind', value)}
              segments={[
                { value: 'percent', label: t('adminCatalog.offers.kindPercent') },
                { value: 'buy_get', label: t('adminCatalog.offers.kindBuyGet') },
              ]}
              sx={SEGMENTS_WRAP}
              data-testid="offer-kind"
            />
          </div>

          {buyGet ? (
            <div className="flex flex-col gap-6" data-testid="offer-buyget-fields">
              <div className="grid gap-4 m3-medium:grid-cols-2">
                <EntTextField
                  id="offer-buy"
                  name="buy"
                  label={t('adminCatalog.offers.buy')}
                  supportingText={t('adminCatalog.offers.buyHint')}
                  required
                  value={draft.buy}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => set('buy', e.target.value)}
                  error={!!shown.buy}
                  errorText={text(shown.buy)}
                  slotProps={{ htmlInput: { inputMode: 'numeric', autoComplete: 'off' } }}
                />
                <EntTextField
                  id="offer-get"
                  name="get"
                  label={t('adminCatalog.offers.get')}
                  supportingText={t('adminCatalog.offers.getHint')}
                  required
                  value={draft.get}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => set('get', e.target.value)}
                  error={!!shown.get}
                  errorText={text(shown.get)}
                  slotProps={{ htmlInput: { inputMode: 'numeric', autoComplete: 'off' } }}
                />
              </div>

              <div className="flex flex-col gap-3">
                <p className="m-0 text-m3-title-small">{t('adminCatalog.offers.freeLabel')}</p>
                <EntSegmentedButtons
                  label={t('adminCatalog.offers.freeLabel')}
                  value={draft.freeMode}
                  onChange={(value: FreeMode) => set('freeMode', value)}
                  segments={[
                    { value: 'free', label: t('adminCatalog.offers.freeFree') },
                    { value: 'half', label: t('adminCatalog.offers.freeHalf') },
                    { value: 'other', label: t('adminCatalog.offers.freeOther') },
                  ]}
                  sx={SEGMENTS_WRAP}
                  data-testid="offer-free-mode"
                />
                {draft.freeMode === 'other' ? (
                  <EntTextField
                    id="offer-free-percent"
                    name="freePercent"
                    label={t('adminCatalog.offers.freePercent')}
                    supportingText={t('adminCatalog.offers.freePercentHint')}
                    required
                    value={draft.freePercent}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => set('freePercent', e.target.value)}
                    error={!!shown.freePercent}
                    errorText={text(shown.freePercent)}
                    slotProps={{ htmlInput: { inputMode: 'numeric', autoComplete: 'off' } }}
                  />
                ) : null}
              </div>

              <OfferScopeFields draft={draft} menu={menu} menuFailed={menuFailed} problems={{ category: shown.category, items: shown.items }} onChange={patch} />
            </div>
          ) : null}

          <div className="grid gap-4 m3-medium:grid-cols-2">
            {!buyGet ? (
              <EntTextField
                id="offer-percent"
                name="percent"
                label={t('adminCatalog.offers.percent')}
                supportingText={t('adminCatalog.offers.percentHint')}
                required
                value={draft.percent}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => set('percent', e.target.value)}
                error={!!shown.percent}
                errorText={text(shown.percent)}
                slotProps={{ htmlInput: { inputMode: 'numeric', autoComplete: 'off' } }}
              />
            ) : null}
            <EntTextField
              id="offer-minimum"
              name="minimum"
              label={t('adminCatalog.offers.minimum')}
              supportingText={t('adminCatalog.offers.minimumHint')}
              required
              value={draft.minimum}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => set('minimum', e.target.value)}
              error={!!shown.minimum}
              errorText={text(shown.minimum)}
              slotProps={{ htmlInput: { inputMode: 'decimal', autoComplete: 'off' } }}
            />
            <EntTextField
              id="offer-maximum"
              name="maximum"
              label={t('adminCatalog.offers.maximum')}
              supportingText={t('adminCatalog.offers.maximumHint')}
              value={draft.maximum}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => set('maximum', e.target.value)}
              error={!!shown.maximum}
              errorText={text(shown.maximum)}
              slotProps={{ htmlInput: { inputMode: 'decimal', autoComplete: 'off' } }}
            />
            <EntTextField
              id="offer-limit"
              name="limit"
              label={t('adminCatalog.offers.limit')}
              supportingText={t('adminCatalog.offers.limitHint')}
              value={draft.limit}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => set('limit', e.target.value)}
              error={!!shown.limit}
              errorText={text(shown.limit)}
              slotProps={{ htmlInput: { inputMode: 'numeric', autoComplete: 'off' } }}
            />
          </div>

          {offer ? (
            <p className="m-0 text-m3-body-medium text-on-surface-variant" data-testid="offer-redeemed">
              {offer.maxRedemptions != null
                ? t('adminCatalog.offers.redeemedOf', { count: number(offer.redeemedCount ?? 0), limit: number(offer.maxRedemptions) })
                : (offer.redeemedCount ?? 0) === 1
                  ? t('adminCatalog.offers.redeemedOne')
                  : t('adminCatalog.offers.redeemed', { count: number(offer.redeemedCount ?? 0) })}
            </p>
          ) : null}

          <div className="flex flex-col rounded-m3-lg border border-outline-variant px-4 py-1">
            <EntSwitch
              label={t('adminCatalog.offers.autoLabel')}
              supportingText={t('adminCatalog.offers.autoHint')}
              checked={draft.auto}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => set('auto', e.target.checked)}
              data-testid="offer-auto"
            />
            <div className="border-t border-outline-variant" />
            <EntSwitch
              label={t('adminCatalog.offers.activeLabel')}
              supportingText={t('adminCatalog.offers.activeHint')}
              checked={draft.isActive}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => set('isActive', e.target.checked)}
            />
          </div>

          <fieldset className="m-0 flex min-w-0 flex-col gap-3 border-0 p-0">
            <legend className="mb-3 p-0 text-m3-title-small">{t('adminCatalog.offers.whenTitle')}</legend>
            <div className="grid gap-4 m3-medium:grid-cols-2">
              {(
                [
                  { field: 'startsAt', label: 'startsAt', clear: 'clearStart' },
                  { field: 'endsAt', label: 'endsAt', clear: 'clearEnd' },
                ] as const
              ).map(({ field, label, clear }) => (
                <div key={field} className="flex min-w-0 flex-col items-start gap-1">
                  <EntTextField
                    id={OFFER_FIELD_ID[field]}
                    name={field}
                    type="datetime-local"
                    label={t(`adminCatalog.offers.${label}`)}
                    value={draft[field]}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => set(field, e.target.value)}
                    error={!!shown[field]}
                    errorText={text(shown[field])}
                    sx={{ width: '100%' }}
                    slotProps={{ inputLabel: { shrink: true }, htmlInput: { 'data-testid': OFFER_FIELD_ID[field] } }}
                  />
                  {draft[field] ? (
                    <EntButton variant="text" icon="close" onClick={() => set(field, '')} sx={{ minHeight: px44 }} data-testid={`${OFFER_FIELD_ID[field]}-clear`}>
                      {t(`adminCatalog.offers.${clear}`)}
                    </EntButton>
                  ) : null}
                </div>
              ))}
            </div>
            <p className="m-0 text-m3-body-small text-on-surface-variant">{t('adminCatalog.offers.scheduleHint', { zone })}</p>
          </fieldset>

          <div className="flex flex-col gap-4">
            <LanguageTabs value={lang} onChange={setLang} status={status} auto={autoTranslate} states={states} />
            <div key={lang} role="tabpanel" aria-label={LOCALE_META[lang].autonym} lang={lang} className="flex flex-col gap-4">
              <EntTextField
                id="offer-title"
                name={`title-${lang}`}
                label={t('adminCatalog.offers.title')}
                required={autoTranslate ? !hasAnyText(draft.titles) : lang === 'en'}
                value={draft.titles[lang]}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setText('titles', e.target.value)}
                error={(autoTranslate || lang === 'en') && !!shown.title}
                errorText={autoTranslate || lang === 'en' ? text(shown.title) : undefined}
                slotProps={{ htmlInput: { maxLength: 80, autoComplete: 'off' } }}
              />
              <EntTextField
                id="offer-description"
                name={`description-${lang}`}
                label={t('adminCatalog.offers.descriptionLabel')}
                supportingText={t('adminCatalog.offers.descriptionHint')}
                value={draft.descriptions[lang]}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setText('descriptions', e.target.value)}
                multiline
                rows={3}
                counterMax={200}
                slotProps={{ htmlInput: { maxLength: 200 } }}
              />
            </div>
          </div>
        </div>

        <aside aria-labelledby="offer-preview-title" className="flex flex-col gap-3 self-start rounded-m3-lg bg-surface-container p-4 m3-large:sticky m3-large:top-0" data-testid="offer-preview-panel">
          <h3 id="offer-preview-title" className="m-0 text-m3-title-small">
            {t('adminCatalog.offers.previewTitle')}
          </h3>
          <div className="flex flex-col gap-2" data-testid="offer-chip-preview">
            <p className="m-0 text-m3-label-large text-on-surface-variant">{t('adminCatalog.offers.previewMenu')}</p>
            {chipReady ? (
              <OfferChips offers={[{ ...preview, code: preview.code || '····' }]} categories={menu ?? []} label={t('adminCatalog.offers.previewMenu')} />
            ) : (
              <p className="m-0 text-m3-body-medium">{t('adminCatalog.offers.previewIncomplete')}</p>
            )}
          </div>
          <OfferBanner code={draft.auto ? null : draft.code.trim() || '····'} title={previewTitle} description={localizedOf(draft.descriptions)} locale={lang} />
          <p className="m-0 text-m3-body-small text-on-surface-variant">{t('adminCatalog.offers.previewIn', { language: LOCALE_META[lang].autonym })}</p>
          <p className="m-0 text-m3-body-medium" data-testid="offer-terms">
            {offerSummary(preview, t, currency)}
          </p>
          {rule ? (
            <p className="m-0 text-m3-body-medium" data-testid="offer-rule">
              {rule}
            </p>
          ) : null}
          {draft.auto ? (
            <p className="m-0 text-m3-body-medium text-on-surface-variant" data-testid="offer-how">
              {t('adminCatalog.offers.howAuto')}
            </p>
          ) : null}
        </aside>
      </form>
    </CatalogDialog>
  );
}
