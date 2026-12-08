import { resolveLocalizedText, type Locale } from '@/i18n/types';
import type { OrderLineOption } from '@/lib/services/types';

/** The chosen sizes and extras of an order line as plain text in one language: "Large, Extra butter". Empty when nothing was chosen. */
export function optionsText(options: readonly OrderLineOption[] | undefined, locale: Locale, separator = ', '): string {
  if (!options?.length) return '';
  return options.map((option) => resolveLocalizedText(option.choiceName, locale)).filter(Boolean).join(separator);
}
