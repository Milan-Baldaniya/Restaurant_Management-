'use client';

import * as React from 'react';
import { resolveLocalizedText, type Locale, type LocalizedText } from '@/i18n';
import en from '@/i18n/messages/en';
import gu from '@/i18n/messages/gu';
import hi from '@/i18n/messages/hi';

const CODE_WORD: Record<Locale, string> = { en: en.menu.offerCode, hi: hi.menu.offerCode, gu: gu.menu.offerCode };

/**
 * The offer as the guest menu shows it: the same surface, the same three parts (title, description, "Code X"), written in the
 * language of the guest, not the language the admin happens to read.
 */
export function OfferBanner({ code, title, description, locale }: { code: string; title: LocalizedText; description: LocalizedText; locale: Locale }) {
  return (
    <div lang={locale} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-m3-md bg-tertiary-container px-4 py-3 text-on-tertiary-container" data-testid="offer-preview">
      <span className="text-m3-title-small font-medium">{resolveLocalizedText(title, locale)}</span>
      <span className="text-m3-body-medium">{resolveLocalizedText(description, locale)}</span>
      <span className="ml-auto rounded-m3-sm border border-current px-2 py-0.5 font-mono text-m3-label-large">{CODE_WORD[locale].replace('{code}', code)}</span>
    </div>
  );
}
