// Dish options and badges: the limits, the validator and the cart line key. PURE: only `import type` (the unit tests run this file with node's type stripping).
// The rules are docs/menu/offer-rules-spec.md, Part 1. `validateOptions` mirrors the SQL validator `app.menu_options_valid` (migration 20261209120000) so the
// editor can tell an owner what is wrong before the database does.
import type { LocalizedText } from '../../i18n';
import type { DishBadge, ItemOptionGroup } from '../services/types';

export const OPTION_LIMITS = { groups: 8, choicesPerGroup: 24, nameLength: 60, maxDelta: 10000, bytes: 16 * 1024 } as const;
export const OPTION_ID = /^[a-z0-9]{4,12}$/;
/** A dish id as a link target: a uuid on a live restaurant (the database validator is stricter and accepts only a uuid), a short slug in the demo restaurant. */
export const DISH_ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;
/** How many of a linked dish one choice can include. */
export const LINK_QTY_MAX = 10;

/** The tags an owner can put on a dish, in the order they are offered and the order they win a place on a card (a card shows at most two). */
export const DISH_BADGES: readonly DishBadge[] = ['best_seller', 'chef_special', 'must_try', 'todays_special', 'new', 'combo', 'thali'];
export const MAX_BADGES = 3;

export const groupIsRequired = (group: Pick<ItemOptionGroup, 'min'>): boolean => group.min >= 1;

/** The badges to draw on a card or a sheet: "Popular" first, then the dish's tags by priority, at most `limit`. */
export function badgesToShow(badges: readonly DishBadge[], isPopular: boolean, limit = 2): ('popular' | DishBadge)[] {
  const ordered = DISH_BADGES.filter((badge) => badges.includes(badge));
  return ((isPopular ? ['popular', ...ordered] : ordered) as ('popular' | DishBadge)[]).slice(0, limit);
}

/** The paise of a rupee delta (deltas have at most 2 decimals, so this is exact). */
export const deltaPaise = (delta: number): number => Math.round(delta * 100);

function nameProblem(name: LocalizedText | undefined): boolean {
  if (!name || typeof name !== 'object') return true;
  const english = typeof name.en === 'string' ? name.en.trim() : '';
  if (english.length < 1 || english.length > OPTION_LIMITS.nameLength) return true;
  return Object.values(name).some((value) => typeof value !== 'string' || value.length > OPTION_LIMITS.nameLength);
}

/** What is wrong with a dish's options, as short codes; an empty list means valid. */
export function validateOptions(groups: readonly ItemOptionGroup[]): string[] {
  const problems = new Set<string>();
  if (!Array.isArray(groups)) return ['not-a-list'];
  if (groups.length > OPTION_LIMITS.groups) problems.add('too-many-groups');
  if (JSON.stringify(groups).length >= OPTION_LIMITS.bytes) problems.add('too-big');
  const ids = new Set<string>();
  const seen = (id: unknown) => {
    if (typeof id !== 'string' || !OPTION_ID.test(id)) problems.add('bad-id');
    else if (ids.has(id)) problems.add('duplicate-id');
    else ids.add(id);
  };
  for (const group of groups) {
    seen(group.id);
    if (nameProblem(group.name)) problems.add('group-name');
    if (group.kind !== 'single' && group.kind !== 'multi') problems.add('kind');
    const choices = Array.isArray(group.choices) ? group.choices : [];
    if (choices.length < 1 || choices.length > OPTION_LIMITS.choicesPerGroup) problems.add('choices-count');
    if (!Number.isInteger(group.min) || !Number.isInteger(group.max) || group.min < 0) problems.add('min-max');
    else if (group.kind === 'single' ? group.max !== 1 || group.min > 1 : group.min > group.max || group.max > choices.length) problems.add('min-max');
    for (const choice of choices) {
      seen(choice.id);
      if (nameProblem(choice.name)) problems.add('choice-name');
      const paise = typeof choice.delta === 'number' ? choice.delta * 100 : Number.NaN;
      if (!Number.isFinite(paise) || choice.delta < 0 || choice.delta > OPTION_LIMITS.maxDelta || Math.abs(paise - Math.round(paise)) > 1e-6) problems.add('delta');
      if (typeof choice.available !== 'boolean') problems.add('available');
      // A combo part: the link is a dish id, the count 1 to 10, and a count means nothing without a link (mirrors the SQL validator).
      if (choice.itemId !== undefined && (typeof choice.itemId !== 'string' || !DISH_ID.test(choice.itemId))) problems.add('link-id');
      if (choice.qty !== undefined && (choice.itemId === undefined || !Number.isInteger(choice.qty) || choice.qty < 1 || choice.qty > LINK_QTY_MAX)) problems.add('link-qty');
    }
  }
  return [...problems];
}

/** The identity of a cart line: the dish id alone for a dish without choices, so a cart saved before options existed still loads. */
export function lineKey(menuItemId: string, choiceIds: readonly string[]): string {
  const chosen = [...new Set(choiceIds)].sort();
  return chosen.length ? `${menuItemId}:${chosen.join('.')}` : menuItemId;
}

/** A fresh id for a group or a choice that is not in `taken` (8 characters of a-z0-9). */
export function newOptionId(taken: ReadonlySet<string> = new Set(), random: () => number = Math.random): string {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
  for (;;) {
    let id = '';
    for (let i = 0; i < 8; i += 1) id += alphabet[Math.floor(random() * alphabet.length)];
    if (!taken.has(id)) return id;
  }
}
