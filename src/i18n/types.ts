// Locales the product ships (docs/02 §3). Restaurants enable a subset; `en` is always available as the fallback.
export const LOCALES = ['en', 'hi', 'gu'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

export const isLocale = (v: unknown): v is Locale => typeof v === 'string' && (LOCALES as readonly string[]).includes(v);

/** Names are shown in their own script so a guest can find their language even when the UI is in another one. */
export const LOCALE_META: Record<Locale, { autonym: string; short: string }> = {
  en: { autonym: 'English', short: 'EN' },
  hi: { autonym: 'हिन्दी', short: 'हिं' },
  gu: { autonym: 'ગુજરાતી', short: 'ગુ' },
};

/** Content authored per language (dish names, descriptions, categories). Any key may be missing. */
export type LocalizedText = Partial<Record<Locale, string>>;

/** Picks the guest's language, then English, then any translation that exists, then the fallback. */
export function resolveLocalizedText(text: LocalizedText | null | undefined, locale: Locale, fallback = ''): string {
  if (!text) return fallback;
  return text[locale]?.trim() || text.en?.trim() || Object.values(text).find((v) => v?.trim())?.trim() || fallback;
}
