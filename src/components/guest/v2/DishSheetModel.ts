// What the new dish sheet decides, as plain functions (docs/menu/guest-v2-spec.md, section 3 item 8): which groups it draws and in what order, what is still
// stopping the Add pill and in what words, the price it shows while the guest is still choosing, the quantity, and the draft that survives a mistaken close.
// PURE (relative `.ts` imports and type imports only, like cart-lines.ts), so tests/unit/dish-sheet-model.test.mjs runs it with node's type stripping.
// The rules of the options themselves stay in src/lib/menu and src/lib/ordering; nothing here prices a line (`resolveOptions` does, the server agrees).
import type { ItemOptionGroup, MenuItem } from '../../../lib/services/types';
import { groupIsRequired } from '../../../lib/menu/options.ts';
import { blockedBy, canOrder, isIncludedGroup, MAX_LINE_QUANTITY, missingGroups, startingChoices } from '../../../lib/ordering/cart-lines.ts';
import { resolveOptions } from '../../../lib/ordering/price-basket.ts';

/** The quantity pill holds 1 to 99 (a line never holds more: `MAX_LINE_QUANTITY`). */
export const MIN_QUANTITY = 1;
export const MAX_QUANTITY = MAX_LINE_QUANTITY;

/** `quantity` moved by `delta`, kept a whole number from 1 to 99. Anything that is not a number counts as 1. */
export function stepQuantity(quantity: number, delta = 0): number {
  const next = Math.floor(Number(quantity) + delta);
  if (!Number.isFinite(next)) return MIN_QUANTITY;
  return Math.min(MAX_QUANTITY, Math.max(MIN_QUANTITY, next));
}

const paise = (rupees: number) => Math.round(rupees * 100);

/** What `quantity` of a unit price costs, exact to the paisa (a unit price has at most two decimals, so the product is rounded once, not accumulated). */
export const lineTotal = (unit: number, quantity: number): number => (paise(unit) * stepQuantity(quantity)) / 100;

/** The groups the guest chooses in (everything except a combo's "Included" parts, which are lines), the required ones first, each kind in the owner's order. */
export function askedGroups(item: Pick<MenuItem, 'options'>): ItemOptionGroup[] {
  const groups = (item.options ?? []).filter((group) => !isIncludedGroup(group));
  return [...groups.filter(groupIsRequired), ...groups.filter((group) => !groupIsRequired(group))];
}

/** The combo's included parts: lines with a tick, chosen for the guest. */
export const includedGroups = (item: Pick<MenuItem, 'options'>): ItemOptionGroup[] => (item.options ?? []).filter(isIncludedGroup);

export type SheetReason = 'sold-out' | 'blocked' | 'missing';

export interface SheetStatus {
  /** The choices resolve and the dish can be served: the Add pill is on. */
  canAdd: boolean;
  /** Why it is not, in the order of what a guest can act on: the dish is sold out (nothing to do), a part it cannot do without is (nothing to do), or a group still needs a choice. */
  reason: SheetReason | null;
  /** The required groups with too few choices: what the "Still to choose" line names. */
  missing: ItemOptionGroup[];
  /** The names that block the dish (a sold-out part of a combo, a group with nothing on sale): what the "Sold out right now" line names. */
  blocked: ItemOptionGroup['name'][];
  /** The price of ONE unit with these choices, when they are complete. */
  unit: number | null;
}

/** What stops the Add pill for `item` with the choices in `selected` (see `SheetStatus`). */
export function sheetStatus(item: MenuItem, selected: readonly string[]): SheetStatus {
  const resolved = resolveOptions({ price: item.price, isAvailable: item.isAvailable, options: item.options ?? [] }, selected);
  const orderable = canOrder(item);
  const blocked = orderable ? [] : blockedBy(item);
  const missing = missingGroups({ options: item.options ?? [] }, selected);
  const canAdd = resolved.ok && orderable;
  let reason: SheetReason | null = null;
  if (!canAdd) {
    if (!item.isAvailable) reason = 'sold-out';
    else if (blocked.length > 0) reason = 'blocked';
    else if (missing.length > 0) reason = 'missing';
  }
  return { canAdd, reason, missing, blocked, unit: resolved.ok ? resolved.unit : null };
}

/**
 * The price the sheet shows large. With the choices complete it is the price of one unit with them. Before that it is the lowest price still possible, and `from`
 * says so ("from ₹250"): the dish's price, plus what is already chosen, plus the cheapest way to fill each required group that is short. `from` is false when
 * every way of finishing costs the same (a plate whose bread and rice cost nothing extra), so a fixed price never says "from".
 */
export function priceShown(item: Pick<MenuItem, 'price' | 'isAvailable' | 'options'>, selected: readonly string[]): { amount: number; from: boolean } {
  const options = item.options ?? [];
  const resolved = resolveOptions({ price: item.price, isAvailable: item.isAvailable, options }, selected);
  if (resolved.ok) return { amount: resolved.unit, from: false };
  let low = paise(item.price);
  let high = low;
  for (const group of options) {
    const chosen = group.choices.filter((choice) => selected.includes(choice.id));
    const chosenPaise = chosen.reduce((sum, choice) => sum + paise(choice.delta), 0);
    low += chosenPaise;
    high += chosenPaise;
    const need = Math.max(0, group.min - chosen.length);
    if (need === 0) continue;
    const rest = group.choices
      .filter((choice) => choice.available && !selected.includes(choice.id))
      .map((choice) => paise(choice.delta))
      .sort((a, b) => a - b);
    low += rest.slice(0, need).reduce((sum, delta) => sum + delta, 0);
    high += rest.slice(rest.length - Math.min(need, rest.length)).reduce((sum, delta) => sum + delta, 0);
  }
  return { amount: low / 100, from: high !== low };
}

/** What the sheet remembers about one dish when it is closed by mistake. */
export interface SheetDraft {
  choices: string[];
  quantity: number;
}

/**
 * The choices and the quantity a new opening of the sheet starts with: the draft left by a mistaken close (kept only where it still fits the dish: a choice that
 * is gone or sold out since is dropped), else the dish's defaults and one portion. A combo's included parts are always in it.
 */
export function startingDraft(item: Pick<MenuItem, 'options'>, draft: SheetDraft | undefined): SheetDraft {
  return { choices: startingChoices({ options: item.options ?? [] }, draft?.choices), quantity: draft ? stepQuantity(draft.quantity) : MIN_QUANTITY };
}
