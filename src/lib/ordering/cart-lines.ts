// The guest's cart as plain functions over a list of order lines: add, merge, change a quantity, read a saved cart, and check the lines again against a
// fresh menu. PURE (only `import type` and relative `.ts` imports, like price-basket.ts, so tests/unit/cart-lines.test.mjs runs it with node's type
// stripping); the React store in src/store/cart.store.tsx is a thin shell around it.
//
// A line's identity is `itemId`: the dish id for a dish without options (so a cart saved before options existed keeps working), and
// `${dishId}:${choice ids}` with options (`lineKey`). Two different choice sets of one dish are two lines; the same set merges.
// A combo is an ordinary dish whose choices link to other dishes of the menu (docs/menu/combo-spec.md): its line key is built the same way (a count is not
// part of it), and the option snapshot of its line carries the link (`itemId`, `qty`) so the cart writes "Roti x2" like the receipt and the kitchen do.
import type { Dietary, ItemOptionChoice, ItemOptionGroup, MenuItem, OrderLine, OrderLineOption } from '../services/types';
import { resolveLocalizedText, type Locale, type LocalizedText } from '../../i18n/types.ts';
import { isCombo, isLinked, isOrderable, qtyOf } from '../menu/links.ts';
import { optionsText, partLabel } from '../menu/options-text.ts';
import { cartLineFor, defaultChoiceIds } from './price-basket.ts';

/** The server accepts 1 to 99 of a line (`order_items_quantity_range`); more would be refused when the order is placed. */
export const MAX_LINE_QUANTITY = 99;

/** The dish a line is for. A cart saved before options existed has no `menuItemId`: there `itemId` was the dish id. */
export const dishIdOf = (line: Pick<OrderLine, 'itemId' | 'menuItemId'>): string => line.menuItemId || line.itemId;

const clampQuantity = (quantity: number): number => Math.min(MAX_LINE_QUANTITY, Math.max(0, Math.floor(quantity)));

const DIETARY: readonly Dietary[] = ['veg', 'non_veg', 'egg'];

function isOption(value: unknown): value is OrderLineOption {
  if (!value || typeof value !== 'object') return false;
  const option = value as Partial<OrderLineOption>;
  return typeof option.groupId === 'string' && typeof option.choiceId === 'string' && !!option.choiceName && typeof option.choiceName === 'object' && typeof option.delta === 'number';
}

function hydrateLine(entry: unknown): OrderLine | null {
  if (!entry || typeof entry !== 'object') return null;
  const stored = entry as Record<string, unknown>;
  if (typeof stored.itemId !== 'string' || stored.itemId === '') return null;
  const quantity = clampQuantity(Number(stored.quantity));
  const price = Number(stored.price);
  if (quantity < 1 || !Number.isFinite(price) || price < 0) return null;
  if (!stored.name || typeof stored.name !== 'object') return null;
  const options = Array.isArray(stored.options) ? stored.options.filter(isOption) : [];
  return {
    itemId: stored.itemId,
    menuItemId: typeof stored.menuItemId === 'string' && stored.menuItemId !== '' ? stored.menuItemId : stored.itemId,
    ...(typeof stored.categoryId === 'string' ? { categoryId: stored.categoryId } : {}),
    name: stored.name as OrderLine['name'],
    price,
    quantity,
    dietary: DIETARY.includes(stored.dietary as Dietary) ? (stored.dietary as Dietary) : null,
    imageUrl: typeof stored.imageUrl === 'string' ? stored.imageUrl : null,
    options,
  };
}

/**
 * The lines of a saved cart. A cart saved before options existed has lines without `options` and `menuItemId`: they load as `options: []` and
 * `menuItemId = itemId`. Anything that is not a usable line (no id, no name, no quantity) is dropped rather than crashing the page.
 */
export function hydrateLines(raw: unknown): OrderLine[] {
  if (!Array.isArray(raw)) return [];
  const lines: OrderLine[] = [];
  for (const entry of raw) {
    const line = hydrateLine(entry);
    if (!line) continue;
    const same = lines.findIndex((l) => l.itemId === line.itemId);
    if (same === -1) lines.push(line);
    else lines[same] = { ...lines[same]!, quantity: clampQuantity(lines[same]!.quantity + line.quantity) };
  }
  return lines;
}

/**
 * Whether a guest can order the dish at all: it is on sale and every required group still has enough choices on sale (`isOrderable`). A stub or an older
 * response may leave `options` out, which counts as none.
 */
export const canOrder = (item: Pick<MenuItem, 'isAvailable'> & Partial<Pick<MenuItem, 'options'>>): boolean => isOrderable({ isAvailable: item.isAvailable, options: item.options ?? [] });

/**
 * The line with `itemId` and `qty` added to every option that is a linked part of the dish (a combo's chips, its burger): the same two fields the server stores
 * on the order line, so the cart, the slip and the receipt write the count the same way. A typed choice is left as it is. The server needs none of this to
 * price or place the order (it knows the parts); `price-basket.ts` stays the one place that prices.
 */
function withLinks(line: OrderLine, item: Pick<MenuItem, 'options'>): OrderLine {
  const linked = new Map<string, ItemOptionChoice>();
  for (const group of item.options) for (const choice of group.choices) if (isLinked(choice)) linked.set(choice.id, choice);
  if (linked.size === 0) return line;
  return {
    ...line,
    options: line.options.map((option) => {
      const choice = linked.get(option.choiceId);
      return choice ? { ...option, itemId: choice.itemId as string, qty: qtyOf(choice) } : option;
    }),
  };
}

/** The line of `quantity` of `item` with these choices (`cartLineFor`), its linked parts carrying their dish and count; null when the choices do not resolve. */
function lineFor(item: MenuItem, choiceIds: readonly string[], quantity: number): OrderLine | null {
  const line = cartLineFor(item, choiceIds, quantity);
  return line ? withLinks(line, item) : null;
}

/**
 * The lines after adding `quantity` of `item` with these choices (1 when it is left out; a fraction is cut, and the line never holds more than 99): a new line,
 * or the existing line of the same dish and the same choices with its quantity raised. `null` when the choices do not resolve (a required group left empty, a
 * sold-out choice, an unknown id) or when `quantity` is not a number of at least 1: nothing is added.
 */
export function addLine(lines: readonly OrderLine[], item: MenuItem, choiceIds: readonly string[] = [], quantity = 1): OrderLine[] | null {
  const count = clampQuantity(quantity);
  if (!(count >= 1)) return null;
  const fresh = lineFor(item, choiceIds, count);
  if (!fresh) return null;
  const existing = lines.find((l) => l.itemId === fresh.itemId);
  if (!existing) return [...lines, fresh];
  // The fresh line carries the current name and price, which are what the server will charge.
  return lines.map((l) => (l === existing ? { ...fresh, quantity: clampQuantity(l.quantity + fresh.quantity) } : l));
}

/** The lines with one line's quantity set; zero (or less) removes it. An unknown `lineId` changes nothing. */
export function setLineQuantity(lines: readonly OrderLine[], lineId: string, quantity: number): OrderLine[] {
  const next = clampQuantity(quantity);
  if (next < 1) return lines.filter((l) => l.itemId !== lineId);
  return lines.map((l) => (l.itemId === lineId ? { ...l, quantity: next } : l));
}

/** How many of a dish are in the cart, over all its lines (a Half and a Full are two lines of one dish). */
export const quantityOfDish = (lines: readonly OrderLine[], menuItemId: string): number =>
  lines.reduce((sum, l) => (dishIdOf(l) === menuItemId ? sum + l.quantity : sum), 0);

/** The quantity of one line. */
export const lineQuantity = (lines: readonly OrderLine[], lineId: string): number => lines.find((l) => l.itemId === lineId)?.quantity ?? 0;

/** The last line of a dish in the cart (what the "minus" of a dish with several lines takes one from), or undefined. */
export function lastLineOfDish(lines: readonly OrderLine[], menuItemId: string): OrderLine | undefined {
  for (let i = lines.length - 1; i >= 0; i -= 1) if (dishIdOf(lines[i]!) === menuItemId) return lines[i];
  return undefined;
}

/** Why a line was taken out of the cart: the dish is gone from the menu, it is sold out, or its options changed so the choices no longer fit. */
export type RemovedReason = 'gone' | 'unavailable' | 'changed';
export interface RemovedLine {
  line: OrderLine;
  reason: RemovedReason;
}
export interface Reconciled {
  lines: OrderLine[];
  removed: RemovedLine[];
  /** True when anything differs from the lines that went in (a line removed, or a name or price refreshed). */
  changed: boolean;
}

/** JSON with the keys of every object sorted, so two lines compare equal whatever order their keys were written in. */
const stable = (value: unknown): string =>
  JSON.stringify(value, (_key, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));

/**
 * Checks every line against a fresh menu. A line whose dish is gone or sold out, or whose choices no longer resolve (the owner removed a choice, added
 * a required group, sold a choice out), is taken out and reported. A line that still resolves is rebuilt from the fresh dish, so the cart shows the
 * name, options and price the server will charge. Lines of one dish that end up with the same identity merge.
 */
export function reResolveLines(lines: readonly OrderLine[], menuItems: readonly MenuItem[]): Reconciled {
  const byId = new Map(menuItems.map((item) => [item.id, item]));
  const kept: OrderLine[] = [];
  const removed: RemovedLine[] = [];
  let changed = false;

  for (const line of lines) {
    const item = byId.get(dishIdOf(line));
    if (!item) {
      removed.push({ line, reason: 'gone' });
      continue;
    }
    // Sold out, or a required group left with no choice on sale (a combo whose only chips are gone): nothing the guest chose can still be served.
    if (!canOrder(item)) {
      removed.push({ line, reason: 'unavailable' });
      continue;
    }
    const fresh = lineFor(item, line.options.map((option) => option.choiceId), line.quantity);
    if (!fresh) {
      removed.push({ line, reason: 'changed' });
      continue;
    }
    if (stable(fresh) !== stable(line)) changed = true;
    const same = kept.findIndex((l) => l.itemId === fresh.itemId);
    if (same === -1) kept.push(fresh);
    else {
      kept[same] = { ...kept[same]!, quantity: clampQuantity(kept[same]!.quantity + fresh.quantity) };
      changed = true;
    }
  }
  return { lines: kept, removed, changed: changed || removed.length > 0 };
}

// ── Choosing the options of one dish (the option sheet) ────────────────────────────────────────────────────────────────────────────────────────

const groupOf = (group: ItemOptionGroup, choiceId: string) => group.choices.some((choice) => choice.id === choiceId);

/**
 * `selected` after the guest taps a choice. A `single` group swaps its choice for the new one; a `multi` group toggles it, and a new choice is ignored once
 * the group holds its `max`. A sold-out or unknown choice changes nothing. Choices of other groups are never touched.
 */
export function pickChoice(group: ItemOptionGroup, selected: readonly string[], choiceId: string): string[] {
  const choice = group.choices.find((c) => c.id === choiceId);
  if (!choice || !choice.available) return [...selected];
  const others = selected.filter((id) => !groupOf(group, id));
  const mine = selected.filter((id) => groupOf(group, id));
  if (group.kind === 'single') return [...others, choiceId];
  if (mine.includes(choiceId)) return [...others, ...mine.filter((id) => id !== choiceId)];
  if (mine.length >= group.max) return [...selected];
  return [...others, ...mine, choiceId];
}

/** `selected` without any choice of this group (an optional single group has no way to be un-picked otherwise). */
export const clearGroup = (group: ItemOptionGroup, selected: readonly string[]): string[] => selected.filter((id) => !groupOf(group, id));

/** The groups that still need more choices before the dish can be added (fewer chosen than the group's `min`). */
export function missingGroups(item: Pick<MenuItem, 'options'>, selected: readonly string[]): ItemOptionGroup[] {
  return item.options.filter((group) => selected.filter((id) => groupOf(group, id)).length < group.min);
}

/**
 * The choices to start the sheet with: the draft the guest left when they closed it, kept only where it still fits the dish; else the dish's defaults. The
 * parts a combo includes are always chosen (the guest has no say in them), whether or not the owner marked them as defaults.
 */
export function startingChoices(item: Pick<MenuItem, 'options'>, draft: readonly string[] | undefined): string[] {
  const included = includedChoiceIds(item);
  if (!draft) return [...new Set([...defaultChoiceIds(item), ...included])];
  const available = new Set(item.options.flatMap((group) => group.choices.filter((choice) => choice.available).map((choice) => choice.id)));
  return [...new Set([...draft.filter((id) => available.has(id)), ...included])];
}

// ── Combos in the guest's menu and sheet ───────────────────────────────────────────────────────────────────────────────────────────────────────

/** The text of a count above one after a part's name: "Roti x2" (the same on the cart, the slip, the receipt and the kitchen). */
export { partLabel };

/**
 * A group the guest has no say in: required, single, with one linked dish ("Included": a combo's chips). The sheet draws it as a line, not as a radio button,
 * and chooses it for the guest. A typed group with a single choice stays a radio button as before.
 */
export const isIncludedGroup = (group: ItemOptionGroup): boolean =>
  group.kind === 'single' && group.min === 1 && group.max === 1 && group.choices.length === 1 && isLinked(group.choices[0]!);

/** The ids of the parts a combo includes, those still on sale (a sold-out one can not be chosen, so the combo can not be ordered: see `canOrder`). */
export const includedChoiceIds = (item: Pick<MenuItem, 'options'>): string[] =>
  item.options.filter(isIncludedGroup).flatMap((group) => group.choices.filter((choice) => choice.available).map((choice) => choice.id));

/**
 * True when a required group has choices on sale that cost different amounts (a size, the burger of a combo with a premium one): only then does what the guest
 * pays depend on what they pick, and the menu says "from ₹120". A required group whose choices all cost the same (a combo's included dishes and its plain
 * choose-one groups) leaves the price fixed.
 */
export const priceDependsOnChoice = (item: Pick<MenuItem, 'options'>): boolean =>
  (item.options ?? []).some((group) => {
    if (group.min < 1) return false;
    const deltas = group.choices.filter((choice) => choice.available).map((choice) => choice.delta);
    return deltas.length > 1 && Math.min(...deltas) !== Math.max(...deltas);
  });

export interface ComboSummary {
  /** The dishes every guest gets: name, count and whether the dish is on sale. */
  included: { choiceId: string; name: LocalizedText; qty: number; available: boolean }[];
  /** The groups the guest chooses in ("Burger", "Drink"): every other required group, with whether enough of its choices are on sale. */
  choose: { name: LocalizedText; available: boolean }[];
}

/** What a combo includes and what a guest chooses in it, for the one quiet line under its name; null for a dish that is not a combo. */
export function comboSummary(item: Pick<MenuItem, 'options'>): ComboSummary | null {
  const options = item.options ?? [];
  if (!isCombo({ options })) return null;
  return {
    included: options.filter(isIncludedGroup).map((group) => {
      const part = group.choices[0]!;
      return { choiceId: part.id, name: part.name, qty: qtyOf(part), available: part.available };
    }),
    choose: options
      .filter((group) => !isIncludedGroup(group) && group.min >= 1)
      .map((group) => ({ name: group.name, available: group.choices.filter((choice) => choice.available).length >= group.min })),
  };
}

/**
 * What stops a dish being ordered, in the guest's words: for every required group with fewer choices on sale than it needs, the sold-out dish of an included
 * part, or the group's name when the guest was to choose one of several. Empty when nothing blocks (`canOrder` is true, or the dish itself is sold out).
 */
export function blockedBy(item: Pick<MenuItem, 'options'>): LocalizedText[] {
  const names: LocalizedText[] = [];
  for (const group of item.options ?? []) {
    if (group.choices.filter((choice) => choice.available).length >= group.min) continue;
    names.push(isIncludedGroup(group) ? group.choices[0]!.name : group.name);
  }
  return names;
}

/**
 * The chosen options of an order line as plain text in one language ("Large, Extra butter"), a linked part with a count above one followed by it ("Aloo burger,
 * Chips, Roti x2"). For the places that write the options into a sentence (a stepper's label, the notice on the cart); `LineOptions` draws the same text.
 */
export const lineOptionsText = optionsText;
