// PURE and alias-free (relative `.ts` imports), so the unit tests and `cart-lines.ts` use it under node's type stripping.
import { resolveLocalizedText, type Locale } from '../../i18n/types.ts';
import type { OrderLineOption } from '../services/types';

/** A combo part's name followed by its count when the count is above one ("Roti x2"); every other name is left as it is. */
export const partLabel = (name: string, qty: number | undefined): string => (name && qty !== undefined && qty > 1 ? `${name} x${qty}` : name);

/** The chosen sizes, extras and combo parts of an order line as plain text in one language: "Large, Extra butter", "Aloo burger, Chips, Roti x2". Empty when nothing was chosen. */
export function optionsText(options: readonly OrderLineOption[] | undefined, locale: Locale, separator = ', '): string {
  if (!options?.length) return '';
  return options.map((option) => partLabel(resolveLocalizedText(option.choiceName, locale), option.qty)).filter(Boolean).join(separator);
}
