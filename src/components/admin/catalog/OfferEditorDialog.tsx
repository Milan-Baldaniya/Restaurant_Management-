'use client';

import * as React from 'react';
import { EntButton, EntSwitch, EntTextField } from '@/design-system/ent';
import { LOCALES, LOCALE_META, useLocale, type Locale, type MessageKey } from '@/i18n';
import type { Offer } from '@/lib/services';
import { CatalogDialog } from './CatalogDialog';
import { FormAlert } from './FormAlert';
import { LanguageTabs } from './LanguageTabs';
import { OfferBanner } from './OfferBanner';
import { OFFER_CODE_PATTERN, amountText, emptyTexts, fromLocalInput, hasAnyText, localizedOf, parseAmount, parseWhole, px44, saveErrorKey, textsOf, toLocalInput, visibleStates, type TabStatus, type Texts } from './catalog-utils';

interface Draft {
  code: string;
  percent: string;
  minimum: string;
  maximum: string;
  isActive: boolean;
  /** `datetime-local` values: the browser's own time zone, no offset. */
  startsAt: string;
  endsAt: string;
  limit: string;
  titles: Texts;
  descriptions: Texts;
}

type Field = 'code' | 'percent' | 'minimum' | 'maximum' | 'limit' | 'startsAt' | 'endsAt' | 'title';
type Problems = Partial<Record<Field, MessageKey>>;

const FIELD_ORDER: Field[] = ['code', 'percent', 'minimum', 'maximum', 'limit', 'startsAt', 'endsAt', 'title'];
const FIELD_ID: Record<Field, string> = {
  code: 'offer-code',
  percent: 'offer-percent',
  minimum: 'offer-minimum',
  maximum: 'offer-maximum',
  limit: 'offer-limit',
  startsAt: 'offer-starts',
  endsAt: 'offer-ends',
  title: 'offer-title',
};

function draftOf(offer: Offer | null): Draft {
  if (!offer) return { code: '', percent: '', minimum: '0', maximum: '', isActive: true, startsAt: '', endsAt: '', limit: '', titles: emptyTexts(), descriptions: emptyTexts() };
  return {
    code: offer.code,
    percent: String(offer.percentOff),
    minimum: amountText(offer.minSubtotal),
    maximum: amountText(offer.maxDiscount),
    isActive: offer.isActive !== false,
    startsAt: toLocalInput(offer.startsAt),
    endsAt: toLocalInput(offer.endsAt),
    limit: offer.maxRedemptions == null ? '' : String(offer.maxRedemptions),
    titles: textsOf(offer.title),
    descriptions: textsOf(offer.description),
  };
}

function problemsOf(draft: Draft, takenCodes: string[], auto: boolean): Problems {
  const found: Problems = {};
  const code = draft.code.trim().toUpperCase();
  if (!/^[A-Z0-9]*$/.test(code)) found.code = 'adminCatalog.offers.codeInvalid';
  else if (!OFFER_CODE_PATTERN.test(code)) found.code = 'adminCatalog.offers.codeLength';
  else if (takenCodes.includes(code)) found.code = 'adminCatalog.offers.codeTaken';

  const percent = parseWhole(draft.percent);
  if (percent === null || percent < 1 || percent > 100) found.percent = 'adminCatalog.offers.percentInvalid';
  if (parseAmount(draft.minimum) === null) found.minimum = 'adminCatalog.offers.minimumInvalid';
  if (draft.maximum.trim()) {
    const cap = parseAmount(draft.maximum);
    if (cap === null || cap <= 0) found.maximum = 'adminCatalog.offers.maximumInvalid';
  }
  if (draft.limit.trim()) {
    const limit = /^\d{1,7}$/.test(draft.limit.trim()) ? Number(draft.limit.trim()) : 0;
    if (limit < 1) found.limit = 'adminCatalog.offers.limitInvalid';
  }
  const starts = fromLocalInput(draft.startsAt);
  const ends = fromLocalInput(draft.endsAt);
  if (draft.startsAt.trim() && !starts) found.startsAt = 'adminCatalog.offers.timeInvalid';
  if (draft.endsAt.trim() && !ends) found.endsAt = 'adminCatalog.offers.timeInvalid';
  else if (starts && ends && Date.parse(ends) <= Date.parse(starts)) found.endsAt = 'adminCatalog.offers.endBeforeStart';
  // With automatic translation any one language is enough (the others are made from it); without it English is the one that is required.
  if (auto ? !hasAnyText(draft.titles) : !draft.titles.en.trim()) found.title = auto ? 'adminCatalog.offers.titleRequiredAny' : 'adminCatalog.offers.titleRequired';
  return found;
}

/** The offer service refuses in sentences (a database rule, or the demo's checks); the ones a person can fix are explained in their language. */
function offerErrorKey(error: unknown): MessageKey {
  const text = error instanceof Error ? error.message : '';
  if (/end after it starts|offers_window/i.test(text)) return 'adminCatalog.offers.endBeforeStart';
  return saveErrorKey(error);
}

/**
 * The promo code builder: the code itself, the discount, and a title and description per language, with the banner a guest sees
 * beside (or, on a narrow window, below) the form. The code is forced to upper case as it is typed and must be new.
 *
 * With `autoTranslate` on (the server translates the languages left empty) one language with a title is enough, and the tabs show
 * where each language stands.
 */
export function OfferEditorDialog({
  open,
  offer,
  takenCodes,
  onClose,
  onSave,
  autoTranslate = false,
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
}) {
  const { t, currency, number } = useLocale();
  const zone = React.useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, []);
  const [saved] = React.useState(() => draftOf(offer));
  const [draft, setDraft] = React.useState(saved);
  const [lang, setLang] = React.useState<Locale>('en');
  const [attempted, setAttempted] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [saveFailed, setSaveFailed] = React.useState<MessageKey | null>(null);
  const [focus, setFocus] = React.useState<{ field: Field } | null>(null);

  const problems = problemsOf(draft, takenCodes, autoTranslate);
  const shown: Problems = attempted ? problems : {};
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const setText = (key: 'titles' | 'descriptions', value: string) => setDraft((d) => ({ ...d, [key]: { ...d[key], [lang]: value } }));
  const text = (key: MessageKey | undefined) => (key ? t(key) : undefined);

  React.useEffect(() => {
    if (focus) document.getElementById(FIELD_ID[focus.field])?.focus();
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
    const first = FIELD_ORDER.find((f) => problems[f]);
    if (first) {
      if (first === 'title') setLang('en');
      return setFocus({ field: first });
    }
    setSaving(true);
    try {
      await onSave(
        {
          code: draft.code.trim().toUpperCase(),
          title: localizedOf(draft.titles),
          description: localizedOf(draft.descriptions),
          percentOff: parseWhole(draft.percent)!,
          minSubtotal: parseAmount(draft.minimum)!,
          maxDiscount: draft.maximum.trim() ? parseAmount(draft.maximum) : null,
          isActive: draft.isActive,
          // null clears a time, so an offer that had a window can be opened up again.
          startsAt: fromLocalInput(draft.startsAt),
          endsAt: fromLocalInput(draft.endsAt),
          maxRedemptions: draft.limit.trim() ? Number(draft.limit.trim()) : null,
        },
        offer?.code,
      );
    } catch (error) {
      setSaveFailed(offerErrorKey(error));
    } finally {
      setSaving(false);
    }
  };

  const titles = localizedOf(draft.titles);
  const previewTitle = Object.keys(titles).length > 0 ? titles : { en: t('adminCatalog.offers.previewEmpty') };
  const hasProblems = attempted && Object.keys(problems).length > 0;
  const percentValue = parseWhole(draft.percent);
  const amount = (raw: string) => {
    const value = parseAmount(raw);
    return value === null ? raw : currency(value);
  };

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
            supportingText={t('adminCatalog.offers.codeHint')}
            required
            value={draft.code}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => set('code', e.target.value.toUpperCase())}
            error={!!shown.code}
            errorText={shown.code ? t(shown.code, { code: draft.code.trim().toUpperCase() }) : undefined}
            counterMax={16}
            autoFocus={!offer}
            slotProps={{ htmlInput: { autoCapitalize: 'characters', autoComplete: 'off', spellCheck: false, className: 'font-mono' } }}
          />

          <div className="grid gap-4 m3-medium:grid-cols-2">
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
                    id={FIELD_ID[field]}
                    name={field}
                    type="datetime-local"
                    label={t(`adminCatalog.offers.${label}`)}
                    value={draft[field]}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => set(field, e.target.value)}
                    error={!!shown[field]}
                    errorText={text(shown[field])}
                    sx={{ width: '100%' }}
                    slotProps={{ inputLabel: { shrink: true }, htmlInput: { 'data-testid': FIELD_ID[field] } }}
                  />
                  {draft[field] ? (
                    <EntButton variant="text" icon="close" onClick={() => set(field, '')} sx={{ minHeight: px44 }} data-testid={`${FIELD_ID[field]}-clear`}>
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
          <OfferBanner code={draft.code.trim() || '····'} title={previewTitle} description={localizedOf(draft.descriptions)} locale={lang} />
          <p className="m-0 text-m3-body-small text-on-surface-variant">{t('adminCatalog.offers.previewIn', { language: LOCALE_META[lang].autonym })}</p>
          <p className="m-0 text-m3-body-medium" data-testid="offer-terms">
            {[
              percentValue === null ? null : t('adminCatalog.offers.summaryPercent', { percent: percentValue }),
              parseAmount(draft.minimum) ? t('adminCatalog.offers.summaryMin', { amount: amount(draft.minimum) }) : t('adminCatalog.offers.summaryNoMin'),
              draft.maximum.trim() ? t('adminCatalog.offers.summaryCap', { amount: amount(draft.maximum) }) : t('adminCatalog.offers.summaryNoCap'),
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </aside>
      </form>
    </CatalogDialog>
  );
}
