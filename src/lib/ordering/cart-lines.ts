// The guest's cart as plain functions over a list of order lines: add, merge, change a quantity, read a saved cart, and check the lines again against a
// fresh menu. PURE (only `import type` and relative `.ts` imports, like price-basket.ts, so tests/unit/cart-lines.test.mjs runs it with node's type
// stripping); the React store in src/store/cart.store.tsx is a thin shell around it.
//
// A line's identity is `itemId`: the dish id for a dish without options (so a cart saved before options existed keeps working), and
// `${dishId}:${choice ids}` with options (`lineKey`). Two different choice sets of one dish are two lines; the same set merges.
import type { Dietary, ItemOptionGroup, MenuItem, OrderLine, OrderLineOption } from '../services/types';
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
 * The lines after adding `quantity` of `item` with these choices: a new line, or the existing line of the same dish and the same choices with its
 * quantity raised. `null` when the choices do not resolve (a required group left empty, a sold-out choice, an unknown id): nothing is added.
 */
export function addLine(lines: readonly OrderLine[], item: MenuItem, choiceIds: readonly string[] = [], quantity = 1): OrderLine[] | null {
  const fresh = cartLineFor(item, choiceIds, clampQuantity(quantity) || 1);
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
    if (!item.isAvailable) {
      removed.push({ line, reason: 'unavailable' });
      continue;
    }
    const fresh = cartLineFor(item, line.options.map((option) => option.choiceId), line.quantity);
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

/** The choices to start the sheet with: the draft the guest left when they closed it, kept only where it still fits the dish; else the dish's defaults. */
export function startingChoices(item: Pick<MenuItem, 'options'>, draft: readonly string[] | undefined): string[] {
  if (!draft) return defaultChoiceIds(item);
  const available = new Set(item.options.flatMap((group) => group.choices.filter((choice) => choice.available).map((choice) => choice.id)));
  return draft.filter((id) => available.has(id));
}
