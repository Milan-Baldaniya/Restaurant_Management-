// What one dish costs with the sizes and extras a guest chose, and the cart line that results. PURE (the unit tests run this file with node's type
// stripping; the browser cart, the demo restaurant's order placement and tests/unit/price-basket.test.mjs all share it). The rules are
// docs/menu/offer-rules-spec.md, Part 1; the live database applies the same rules in `app.resolve_options` (migration 20261209120000) and
// tests/db/menu-options.test.mjs proves the two agree.
import type { ItemOptionGroup, MenuItem, OrderLine, OrderLineOption } from '../services/types';
import { lineKey } from '../menu/options.ts';

export type ResolvedLine = { ok: true; unit: number; options: OrderLineOption[] } | { ok: false; reason: 'unavailable' | 'rejected' };

const paise = (rupees: number) => Math.round(rupees * 100);

/**
 * Validates `choiceIds` against the dish's option groups and prices ONE unit. Every `rejected` condition (an unknown id, too many choices in a group:
 * tampered input) outranks every `unavailable` one (a sold-out choice, a required group left empty: a stale cart). Duplicated ids collapse to one.
 */
export function resolveOptions(item: Pick<MenuItem, 'price' | 'isAvailable' | 'options'>, choiceIds: readonly string[]): ResolvedLine {
  if (!item.isAvailable) return { ok: false, reason: 'unavailable' };
  const chosen = new Set(choiceIds);
  const owner = new Map<string, ItemOptionGroup>();
  for (const group of item.options) for (const choice of group.choices) owner.set(choice.id, group);

  for (const id of chosen) if (!owner.has(id)) return { ok: false, reason: 'rejected' };
  const counts = new Map<string, number>();
  for (const id of chosen) {
    const group = owner.get(id)!;
    counts.set(group.id, (counts.get(group.id) ?? 0) + 1);
  }
  for (const group of item.options) if ((counts.get(group.id) ?? 0) > group.max) return { ok: false, reason: 'rejected' };

  for (const group of item.options) for (const choice of group.choices) if (chosen.has(choice.id) && !choice.available) return { ok: false, reason: 'unavailable' };
  for (const group of item.options) if ((counts.get(group.id) ?? 0) < group.min) return { ok: false, reason: 'unavailable' };

  let unit = paise(item.price);
  const options: OrderLineOption[] = [];
  for (const group of item.options) {
    for (const choice of group.choices) {
      if (!chosen.has(choice.id)) continue;
      unit += paise(choice.delta);
      options.push({ groupId: group.id, groupName: group.name, choiceId: choice.id, choiceName: choice.name, delta: choice.delta });
    }
  }
  return { ok: true, unit: unit / 100, options };
}

/** The cart line for `quantity` of a dish with these choices, or null when the choices do not resolve (see `resolveOptions`). */
export function cartLineFor(item: MenuItem, choiceIds: readonly string[], quantity: number): OrderLine | null {
  const resolved = resolveOptions(item, choiceIds);
  if (!resolved.ok) return null;
  return {
    itemId: lineKey(item.id, resolved.options.map((option) => option.choiceId)),
    menuItemId: item.id,
    categoryId: item.categoryId,
    name: item.name,
    price: resolved.unit,
    quantity,
    dietary: item.dietary,
    imageUrl: item.imageUrl,
    options: resolved.options,
  };
}

/** The choices a dish pre-selects when its sheet opens: every available choice marked as a default, within each group's maximum. */
export function defaultChoiceIds(item: Pick<MenuItem, 'options'>): string[] {
  const ids: string[] = [];
  for (const group of item.options) {
    const defaults = group.choices.filter((choice) => choice.isDefault && choice.available).slice(0, group.max);
    ids.push(...defaults.map((choice) => choice.id));
  }
  return ids;
}

/** The lowest unit price a dish can be ordered at ("from ₹120"): its price plus the cheapest choice(s) of every required group. */
export function fromPrice(item: Pick<MenuItem, 'price' | 'options'>): number {
  let unit = paise(item.price);
  for (const group of item.options) {
    if (group.min < 1) continue;
    const cheapest = group.choices.filter((choice) => choice.available).map((choice) => paise(choice.delta)).sort((a, b) => a - b);
    unit += cheapest.slice(0, group.min).reduce((sum, delta) => sum + delta, 0);
  }
  return unit / 100;
}
