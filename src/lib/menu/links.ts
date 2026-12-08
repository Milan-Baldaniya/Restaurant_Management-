// Combos made of the menu's own dishes: reading the links, checking them before the database does, deciding whether a dish can be ordered, and what an order
// line adds to the dish counts. PURE: only `import type` and `./options` (which has none), so the unit tests run this file with node's type stripping.
// The rules are docs/menu/combo-spec.md; the SQL side is migration 20261211120000 (`app.options_with_links`, the `links_guard` trigger, `app.resolve_options`).
import type { LocalizedText } from '../../i18n';
import type { ItemOptionChoice, ItemOptionGroup, MenuItem, OrderLine } from '../services/types';
import { OPTION_LIMITS } from './options.ts';

type WithOptions = Pick<MenuItem, 'options'>;

/** A choice that stands for an existing dish instead of a typed name. */
export const isLinked = (choice: Pick<ItemOptionChoice, 'itemId'>): boolean => typeof choice.itemId === 'string' && choice.itemId !== '';

/** How many of the linked dish the choice includes (1 when it does not say). */
export const qtyOf = (choice: Pick<ItemOptionChoice, 'qty'>): number => choice.qty ?? 1;

export const linkedChoices = (options: readonly ItemOptionGroup[]): ItemOptionChoice[] => options.flatMap((group) => group.choices.filter(isLinked));

/** The dishes a dish's options link to, once each, in the order they appear. */
export const linkedItemIds = (options: readonly ItemOptionGroup[]): string[] => [...new Set(linkedChoices(options).map((choice) => choice.itemId as string))];

/** A combo is a dish with at least one linked choice. */
export const isCombo = (item: WithOptions): boolean => item.options.some((group) => group.choices.some(isLinked));

/** The combos of `menu` that use the dish `dishId` (what the screens name when they refuse to delete it). */
export function combosUsing<T extends Pick<MenuItem, 'id' | 'options'>>(menu: readonly T[], dishId: string): T[] {
  return menu.filter((item) => item.id !== dishId && linkedItemIds(item.options).includes(dishId));
}

/**
 * What is wrong with the links of `item`, against the dishes of the same restaurant (`menu`): a link to itself, to a dish that is not there, to another combo
 * (no nesting), a dish that other combos use turned into a combo, or a count outside 1 to 10. Short codes; an empty list means fine. The database trigger is the
 * authority; this is the same check run early so the editor can say it in words.
 */
export function linkProblems(item: Pick<MenuItem, 'id' | 'options'>, menu: readonly Pick<MenuItem, 'id' | 'options'>[]): string[] {
  const problems = new Set<string>();
  const ids = linkedItemIds(item.options);
  if (ids.length === 0) return [];
  const byId = new Map(menu.map((dish) => [dish.id, dish]));
  for (const id of ids) {
    if (id === item.id) problems.add('link-self');
    else if (!byId.has(id)) problems.add('link-missing');
    else if (isCombo(byId.get(id) as WithOptions)) problems.add('link-nested');
  }
  if (combosUsing(menu as readonly Pick<MenuItem, 'id' | 'options'>[], item.id).length > 0) problems.add('link-used');
  for (const choice of linkedChoices(item.options)) if (!Number.isInteger(qtyOf(choice)) || qtyOf(choice) < 1 || qtyOf(choice) > 10) problems.add('link-qty');
  return [...problems];
}

/**
 * Whether a guest can order the dish at all: it is on sale and every required group still has enough choices on sale (a combo whose only chips are sold out
 * cannot be completed). The server enforces the same through `resolve_options`; this lets the menu say "sold out" instead of letting the guest find out.
 */
export function isOrderable(item: Pick<MenuItem, 'isAvailable' | 'options'>): boolean {
  if (!item.isAvailable) return false;
  return item.options.every((group) => group.choices.filter((choice) => choice.available).length >= group.min);
}

/** The names of a dish copied into a choice's cache: every language cut to the 60 characters a choice name may have. */
export function cachedName(name: LocalizedText): LocalizedText {
  const out: LocalizedText = { en: '' };
  for (const [language, text] of Object.entries(name)) if (typeof text === 'string' && text.trim() !== '') (out as Record<string, string>)[language] = text.trim().slice(0, OPTION_LIMITS.nameLength);
  return out;
}

/** A choice that links `dish` (the editor builds one per dish picked). `id` is a fresh option id (`newOptionId`). */
export function choiceFromDish(dish: Pick<MenuItem, 'id' | 'name'>, id: string, over: { qty?: number; delta?: number; isDefault?: boolean } = {}): ItemOptionChoice {
  return {
    id,
    name: cachedName(dish.name),
    delta: over.delta ?? 0,
    available: true,
    itemId: dish.id,
    ...(over.qty !== undefined && over.qty !== 1 ? { qty: over.qty } : {}),
    ...(over.isDefault ? { isDefault: true } : {}),
  };
}

export interface DishUnits {
  /** The dish; null for a legacy line that carries no dish id (the caller then counts it by name). */
  dishId: string | null;
  name: LocalizedText;
  units: number;
}

/**
 * What one order line adds to the dish counts: the line's own dish, and every linked part of it (line quantity x the part's count), each by dish id. A burger
 * sold alone and a burger inside a combo are the same dish; a combo also counts as itself (docs/menu/combo-spec.md, section 5).
 */
export function dishUnitsOfLine(line: Pick<OrderLine, 'menuItemId' | 'name' | 'quantity' | 'options'>): DishUnits[] {
  const own: DishUnits = { dishId: line.menuItemId ?? null, name: line.name, units: line.quantity };
  const parts = (line.options ?? []).filter((option) => typeof option.itemId === 'string' && option.itemId !== '').map((option) => ({ dishId: option.itemId as string, name: option.choiceName, units: line.quantity * (option.qty ?? 1) }));
  return [own, ...parts];
}

/** What a combo needs to know about a linked dish (the TypeScript twin of the columns `app.options_with_links` reads). */
export type LinkedDish = Pick<MenuItem, 'name' | 'imageUrl' | 'dietary' | 'isAvailable'>;

/**
 * The options with every linked choice resolved against the restaurant's dishes (`dishOf` looks a dish up by id): the dish's live names, picture and dietary
 * mark, the count (1 when absent), and `available` = the stored flag AND the dish exists AND is on sale. A dish that is gone leaves the cached name, no picture and
 * `available: false` (never free). A typed choice is returned as it is. The same rule as the SQL function, so the demo restaurant behaves like a live one.
 */
export function optionsWithLinks(options: readonly ItemOptionGroup[], dishOf: (id: string) => LinkedDish | undefined): ItemOptionGroup[] {
  return options.map((group) => ({
    ...group,
    choices: group.choices.map((choice) => {
      if (!isLinked(choice)) return choice;
      const dish = dishOf(choice.itemId as string);
      return {
        ...choice,
        qty: qtyOf(choice),
        name: dish ? dish.name : choice.name,
        imageUrl: dish ? dish.imageUrl : null,
        dietary: dish ? dish.dietary : null,
        available: choice.available && Boolean(dish && dish.isAvailable),
      };
    }),
  }));
}
