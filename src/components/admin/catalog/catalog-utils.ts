import type { MessageKey } from '@/i18n';
import { LOCALES, type Locale, type LocalizedText } from '@/i18n/types';
import type { Offer } from '@/lib/services/types';

/** Every control in the admin keeps the 44px floor; MUI's spacing unit is 4px. */
export const px44 = (theme: any) => theme.spacing(11);

/** A text in every shipped language as the form holds it while it is being typed: empty string for "nothing yet". */
export type Texts = Record<Locale, string>;

export const emptyTexts = (): Texts => ({ en: '', hi: '', gu: '' });

export const textsOf = (text: LocalizedText): Texts => ({ en: text.en ?? '', hi: text.hi ?? '', gu: text.gu ?? '' });

/** Back to the stored shape: only the languages that have text. */
export function localizedOf(texts: Texts): LocalizedText {
  const out: LocalizedText = {};
  for (const locale of LOCALES) {
    const value = texts[locale].trim();
    if (value) out[locale] = value;
  }
  return out;
}

/** Digits with at most two decimals ("249", "249.5", "249.50"). Anything else is not an amount. */
export function parseAmount(raw: string): number | null {
  const text = raw.trim();
  return /^\d{1,7}(\.\d{1,2})?$/.test(text) ? Number(text) : null;
}

/** A whole number as typed, without sign or decimals. */
export function parseWhole(raw: string): number | null {
  const text = raw.trim();
  return /^\d{1,3}$/.test(text) ? Number(text) : null;
}

export const amountText = (value: number | null): string => (value === null ? '' : String(value));

export const OFFER_CODE_PATTERN = /^[A-Z0-9]{4,16}$/;

/** How a language tab stands: `error` blocks saving, `incomplete` is only a warning (guests fall back to English). */
export type TabStatus = 'ok' | 'incomplete' | 'error';

export function languagesNeedingText(status: Record<Locale, TabStatus>): Locale[] {
  return LOCALES.filter((l) => l !== 'en' && status[l] === 'incomplete');
}

/** An integer number of minutes from 1 to 240, as typed. Empty is "not said" and is checked by the caller. */
export function parsePrepMinutes(raw: string): number | null {
  const text = raw.trim();
  if (!/^\d{1,3}$/.test(text)) return null;
  const minutes = Number(text);
  return minutes >= 1 && minutes <= 240 ? minutes : null;
}

/** The largest price the database accepts is just under a million. */
export const MAX_PRICE = 999_999.99;

// ── What a failed save says ─────────────────────────────────────────────────────────────────────────────────────────────
// The live adapter throws short codes ("price-invalid") and, for a rule only the database checks, the name of the constraint that
// failed; the demo throws the same codes. Anything not listed gets the generic message, so a person never sees a raw error.
const SAVE_ERRORS: [RegExp, MessageKey][] = [
  [/image-too-large|payload too large|exceeded the maximum allowed size/i, 'adminCatalog.dish.errPhotoTooLarge'],
  [/image-type/i, 'adminCatalog.dish.errPhotoType'],
  [/price-invalid|menu_items_price_range/i, 'adminCatalog.dish.errPrice'],
  [/name-required|menu_items_name_length/i, 'adminCatalog.dish.nameRequired'],
  [/prep-invalid|menu_items_prep/i, 'adminCatalog.dish.prepInvalid'],
  [/spice-invalid|menu_items_spice/i, 'adminCatalog.dish.errSpice'],
  [/forbidden|row-level security|permission denied/i, 'adminCatalog.shared.errForbidden'],
  [/failed to fetch|network|load failed/i, 'adminCatalog.shared.errNetwork'],
];

/** The words for whatever a service call threw. */
export function saveErrorKey(error: unknown, fallback: MessageKey = 'adminCatalog.shared.saveError'): MessageKey {
  const e = error as { message?: unknown; code?: unknown } | null;
  const text = `${typeof e?.message === 'string' ? e.message : ''} ${typeof e?.code === 'string' ? e.code : ''}`;
  return SAVE_ERRORS.find(([pattern]) => pattern.test(text))?.[1] ?? fallback;
}

// ── Dates in a form ─────────────────────────────────────────────────────────────────────────────────────────────────────
// A `datetime-local` input holds "2026-12-01T18:30" with no zone: the browser's own. These two convert to and from the ISO string
// the service stores, so what the owner types is what they get, in the zone of the screen they are using.

const two = (n: number) => String(n).padStart(2, '0');

export function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}`;
}

/** The ISO time for a `datetime-local` value, or null when it is empty or not a time. */
export function fromLocalInput(value: string): string | null {
  if (!value.trim()) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

// ── Offers ──────────────────────────────────────────────────────────────────────────────────────────────────────────────

export type OfferStatus = 'active' | 'scheduled' | 'expired' | 'paused' | 'used-up';

/** Where an offer stands right now. Paused is what the owner chose, so it wins; then the ways the offer has ended; then not yet started. */
export function offerStatus(offer: Offer, now: number = Date.now()): OfferStatus {
  if (offer.isActive === false) return 'paused';
  if (offer.endsAt && Date.parse(offer.endsAt) <= now) return 'expired';
  if (offer.maxRedemptions != null && (offer.redeemedCount ?? 0) >= offer.maxRedemptions) return 'used-up';
  if (offer.startsAt && Date.parse(offer.startsAt) > now) return 'scheduled';
  return 'active';
}
