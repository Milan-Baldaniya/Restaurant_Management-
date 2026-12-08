import type { MessageKey } from '@/i18n';
import { LOCALES, type Locale, type LocalizedText } from '@/i18n/types';
import type { MenuCategory, Offer, TranslationStates } from '@/lib/services/types';

export { BADGE_KEY } from '@/lib/menu/badge-keys';

/** Every control in the admin keeps the 44px floor; MUI's spacing unit is 4px. */
export const px44 = (theme: any) => theme.spacing(11);

/** A button that wraps its words instead of running past the edge of the screen (Hindi and Gujarati run 30 to 100% longer than English). */
export const WRAP_BUTTON = { minHeight: px44, height: 'auto', whiteSpace: 'normal', textAlign: 'start', lineHeight: 1.4, py: 1 };

/** Segmented buttons that fill the row, wrap their words (hi and gu run 30 to 100% longer) and keep the 44px floor. */
export const SEGMENTS_WRAP = { width: '100%', height: 'auto', '& .MuiToggleButton-root.MuiToggleButton-root': { flex: '1 1 auto', height: 'auto', minHeight: px44, minWidth: 0, whiteSpace: 'normal', lineHeight: 1.5 } };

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

/** "a, b and c" in the person's language (plain commas when the browser cannot say it). */
export function joinNames(names: readonly string[], locale: Locale): string {
  try {
    return new Intl.ListFormat(locale, { style: 'long', type: 'conjunction' }).format(names);
  } catch {
    return names.join(', ');
  }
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

// ── Automatic translation ───────────────────────────────────────────────────────────────────────────────────────────────
// When the server translates what the owner leaves empty, one language with text is enough and the tabs say where each language
// stands. With it off (the demo restaurant) none of this applies and English stays the required one.

/** True when at least one language has text: with automatic translation on, that is all a name or title needs. */
export const hasAnyText = (texts: Texts): boolean => LOCALES.some((l) => texts[l].trim() !== '');

/**
 * What each language should say about itself. The saved state is shown only while it is still true of what is on screen: text the
 * owner has since changed is theirs now (the server records it as written by hand on save), and a machine translation they have
 * cleared is about to be made again, so neither keeps its "auto-translated" note. `now` and `before` list the fields of the form
 * (name, description) as typed now and as loaded.
 */
export function visibleStates(saved: TranslationStates | undefined, now: Texts[], before: Texts[]): TranslationStates {
  const out: TranslationStates = {};
  for (const locale of LOCALES) {
    const state = saved?.[locale];
    if (!state || state === 'manual') continue;
    const current = now.map((texts) => texts[locale].trim());
    const loaded = before.map((texts) => texts[locale].trim());
    if (current.some((value, i) => value !== loaded[i])) continue;
    if (state === 'auto' && current.every((value) => !value)) continue;
    out[locale] = state;
  }
  return out;
}

/** True when any of these dishes, categories or offers has a language still waiting to be translated. */
export const anyPendingTranslation = (states: Array<TranslationStates | undefined>): boolean => states.some((s) => !!s && Object.values(s).includes('pending'));

/** The one thing worth saying about all of an item's languages together: that one failed, else that one is being made. */
export function worstOpenState(states: TranslationStates | undefined): 'failed' | 'pending' | undefined {
  const all = Object.values(states ?? {});
  return all.includes('failed') ? 'failed' : all.includes('pending') ? 'pending' : undefined;
}

const sameWords = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Takes only the words (and where each language stands) from a fresh read of the menu and leaves everything else as the screen has
 * it. A read taken while the screen waits for translations must not undo a price or switch the owner has just changed and not yet
 * saved. Anything that did not change keeps its object, so rows that did not change are not redrawn.
 */
export function withFreshWords(current: MenuCategory[], fresh: MenuCategory[]): MenuCategory[] {
  const categories = new Map(fresh.map((c) => [c.id, c] as const));
  const dishes = new Map(fresh.flatMap((c) => c.items).map((i) => [i.id, i] as const));
  let changed = false;
  const next = current.map((category) => {
    const newer = categories.get(category.id);
    const items = category.items.map((item) => {
      const f = dishes.get(item.id);
      if (!f || (sameWords(item.name, f.name) && sameWords(item.description, f.description) && sameWords(item.translationState, f.translationState))) return item;
      changed = true;
      return { ...item, name: f.name, description: f.description, translationState: f.translationState };
    });
    const wordsChanged = !!newer && !(sameWords(category.name, newer.name) && sameWords(category.translationState, newer.translationState));
    if (!wordsChanged && items.every((item, i) => item === category.items[i])) return category;
    changed = true;
    return { ...category, items, ...(wordsChanged ? { name: newer.name, translationState: newer.translationState } : {}) };
  });
  return changed ? next : current;
}

/** The same for offers: their titles, descriptions and where each language stands. */
export function withFreshOfferWords(current: Offer[], fresh: Offer[]): Offer[] {
  const byCode = new Map(fresh.map((o) => [o.code, o] as const));
  let changed = false;
  const next = current.map((offer) => {
    const f = byCode.get(offer.code);
    if (!f || (sameWords(offer.title, f.title) && sameWords(offer.description, f.description) && sameWords(offer.translationState, f.translationState))) return offer;
    changed = true;
    return { ...offer, title: f.title, description: f.description, translationState: f.translationState };
  });
  return changed ? next : current;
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
  // A combo's links (migration 20261211120000): the trigger's text starts with these names, and the demo throws the same names. They come before the generic
  // options check so a refused link is explained as a link, and a bad count of a part (a check violation) falls to the options sentence below.
  [/menu-link-self/i, 'adminCatalog.combo.errSelf'],
  [/menu-link-missing/i, 'adminCatalog.combo.errMissing'],
  [/menu-link-nested/i, 'adminCatalog.combo.errNested'],
  [/menu-link-used/i, 'adminCatalog.combo.errUsed'],
  [/options-invalid|menu_items_options_valid/i, 'adminCatalog.dish.errOptions'],
  [/badges-invalid|menu_items_badges_valid/i, 'adminCatalog.dish.errBadges'],
  // Offers: the demo throws the codes, the live database names the check that failed (migration 20261210120000).
  [/offer-kind-invalid|offers_kind/i, 'adminCatalog.offers.errKind'],
  [/offer-buy-get-invalid|offers_buy_get_qty/i, 'adminCatalog.offers.errBuyGet'],
  [/offer-scope-invalid|offers_scope/i, 'adminCatalog.offers.errScope'],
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
