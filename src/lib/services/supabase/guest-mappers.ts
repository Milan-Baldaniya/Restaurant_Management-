// What the live database functions hand the guest and kitchen screens, shaped into the app's types, and what the guest's cart becomes on its way to
// `place_order`. PURE, with only type imports, so tests/unit/guest-mappers.test.mjs runs it in node.
//
// The database functions already return the app's own camelCase shape (docs/menu/CONTRACT.md, section 2). These helpers add what a screen must never have to
// check for: a function that has not been upgraded yet (or a record from before options existed) simply has no `options` or `badges`, and that is read as none.
import type { LocalizedText } from '@/i18n/types';
import type { AppliedOffer, Dietary, DishBadge, ItemOptionChoice, ItemOptionGroup, MenuCategory, MenuItem, Offer, OfferScope, Order, OrderLine, OrderLineOption } from '../types';

const list = <T>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : []);
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/** A choice as the database stores it: the flag is called `default` there and `isDefault` in the app. */
type StoredChoice = Omit<ItemOptionChoice, 'isDefault'> & { default?: boolean | null };

const DIETARY: readonly Dietary[] = ['veg', 'non_veg', 'egg'];

/** A combo part's count: a whole number 1 to 10, and 1 for anything else (the database always sends it for a linked choice; a function that does not yet reads as 1). */
const partCount = (value: unknown): number => (typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 10 ? value : 1);

/**
 * A choice that stands for a dish (`itemId`) comes from `guest_menu` resolved: its `name` is the dish's live names, and it carries the dish's `imageUrl` and `dietary`
 * (null when the dish is gone) and its `qty`. Those four are read only for a linked choice (a count means nothing without a dish); a typed choice is exactly as
 * it was sent.
 */
function toChoice(stored: StoredChoice): ItemOptionChoice {
  const { default: isDefault, itemId, qty, imageUrl, dietary, ...choice } = stored;
  const typed: ItemOptionChoice = isDefault ? { ...choice, isDefault: true } : choice;
  if (typeof itemId !== 'string' || itemId === '') return typed;
  return {
    ...typed,
    itemId,
    qty: partCount(qty),
    imageUrl: typeof imageUrl === 'string' ? imageUrl : null,
    dietary: DIETARY.includes(dietary as Dietary) ? (dietary as Dietary) : null,
  };
}

function toGroup(group: Omit<ItemOptionGroup, 'choices'> & { choices?: StoredChoice[] | null }): ItemOptionGroup {
  return { ...group, choices: list<StoredChoice>(group.choices).map(toChoice) };
}

type StoredItem = Omit<MenuItem, 'options' | 'badges'> & { options?: unknown; badges?: unknown };

function toItem(item: StoredItem): MenuItem {
  return { ...item, options: list<Parameters<typeof toGroup>[0]>(item.options).map(toGroup), badges: list<DishBadge>(item.badges) };
}

/**
 * `guest_menu`: every dish gets its `options` (with `default` read as `isDefault`) and its `badges`, `[]` when the database sends none. A category's `icon` (the owner's
 * choice for its tab, migration 20261212120000) is a name or null; the database sends null for "Automatic", a function that does not send it yet leaves it out, and anything
 * that is not text reads as null. Which names are real icons is `categoryIconOf`'s business (src/lib/menu/category-icons.ts): this file stays free of runtime imports.
 */
export function toGuestMenu(raw: unknown): MenuCategory[] {
  return list<Omit<MenuCategory, 'items'> & { items?: StoredItem[] | null }>(raw).map((category) => ({
    ...category,
    ...('icon' in category ? { icon: typeof category.icon === 'string' ? category.icon : null } : {}),
    items: list<StoredItem>(category.items).map(toItem),
  }));
}

/** `guest_offers` sends the scope as `{type: 'all'}`, `{type: 'category', categoryId}` or `{type: 'items', itemIds}`; anything else reads as the whole basket. */
function toScope(raw: unknown): OfferScope {
  if (isObject(raw)) {
    if (raw.type === 'category' && typeof raw.categoryId === 'string') return { type: 'category', categoryId: raw.categoryId };
    if (raw.type === 'items') return { type: 'items', itemIds: list<unknown>(raw.itemIds).filter((id): id is string => typeof id === 'string') };
  }
  return { type: 'all' };
}

const numberOrNull = (value: unknown): number | null => (value === null || value === undefined || value === '' ? null : Number.isFinite(Number(value)) ? Number(value) : null);

function toOffer(raw: Record<string, unknown>): Offer {
  const kind = raw.kind === 'buy_get' ? 'buy_get' : 'percent';
  return {
    code: String(raw.code),
    title: isObject(raw.title) ? (raw.title as LocalizedText) : {},
    description: isObject(raw.description) ? (raw.description as LocalizedText) : {},
    percentOff: numberOrNull(raw.percentOff) ?? 0,
    minSubtotal: numberOrNull(raw.minSubtotal) ?? 0,
    maxDiscount: numberOrNull(raw.maxDiscount),
    kind,
    buyQty: kind === 'buy_get' ? numberOrNull(raw.buyQty) : null,
    getQty: kind === 'buy_get' ? numberOrNull(raw.getQty) : null,
    scope: toScope(raw.scope),
    autoApply: raw.autoApply === true,
    ...(typeof raw.createdAt === 'string' ? { createdAt: raw.createdAt } : {}),
  };
}

/**
 * `guest_offers`: the offers a guest can use right now (the server already left out any that is switched off, outside its window or used up). Every offer
 * has its kind (`percent` when the function does not say), buy and get counts, scope (the whole basket by default), `autoApply` (false by default) and creation
 * time. A reply that is not a list is no offers.
 */
export function toGuestOffers(raw: unknown): Offer[] {
  return list<unknown>(raw)
    .filter((entry): entry is Record<string, unknown> => isObject(entry) && typeof entry.code === 'string')
    .map(toOffer);
}

/** The offer snapshot on an order (`app.order_json`'s `offer`), or null when none applied or the function sends none. */
function toAppliedOffer(raw: unknown): AppliedOffer | null {
  if (!isObject(raw) || typeof raw.code !== 'string') return null;
  return { code: raw.code, title: isObject(raw.title) ? (raw.title as LocalizedText) : {}, kind: raw.kind === 'buy_get' ? 'buy_get' : 'percent', auto: raw.auto === true };
}

/** A chosen option on an order line. A combo part carries the dish it stood for (`itemId`) and how many of it (`qty`, 1 when the function does not say); a typed one has neither. */
function toLineOption(option: OrderLineOption): OrderLineOption {
  if (!isObject(option)) return option;
  const { itemId, qty, ...chosen } = option;
  return typeof itemId === 'string' && itemId !== '' ? { ...chosen, itemId, qty: partCount(qty) } : chosen;
}

/** An order from `guest_orders`, `place_order` or `kitchen_snapshot`: every line has its `options` and its `menuItemId` (null once the dish is deleted), and `offer` is the applied offer or null. */
export function toOrder(order: Order): Order {
  return {
    ...order,
    lines: list<OrderLine>(order.lines).map((line) => ({ ...line, menuItemId: line.menuItemId ?? null, options: list<OrderLineOption>(line.options).map(toLineOption) })),
    offer: toAppliedOffer(order.offer),
  };
}

/**
 * `p_promo`: the code the GUEST TYPED and nothing else, or null. The server chooses the automatic offers itself and ignores any code for them; an order
 * that carries a typed code which is not applicable is refused.
 */
export function toPlaceOrderPromo(offer: Pick<Offer, 'code'> | null | undefined): string | null {
  return offer?.code?.trim() || null;
}

/**
 * The cart as `place_order` wants it: the DISH id (never the cart line key) with its count and, when the guest chose any, the chosen choice ids. The server
 * prices everything itself and ignores every other field. A dish without options is sent exactly as before (no `options` key).
 */
export function toPlaceOrderLines(lines: readonly OrderLine[]): { itemId: string; quantity: number; options?: string[] }[] {
  return lines.map((line) => {
    const itemId = line.menuItemId ?? line.itemId;
    const options = list<OrderLine['options'][number]>(line.options).map((option) => option.choiceId);
    return options.length ? { itemId, quantity: line.quantity, options } : { itemId, quantity: line.quantity };
  });
}

/**
 * The server's order is the truth (its totals, its number, its prices). Where it has no photo or dietary marker for a line, the one the guest saw is kept; the
 * line it belongs to is found by the DISH (`menuItemId`), never by name: two dishes can share a name, and one dish can be on two lines (other choices).
 */
export function keepWhatTheGuestSaw(order: Order, sent: readonly OrderLine[]): Order {
  const seen = new Map<string, OrderLine>();
  for (const line of sent) seen.set(line.menuItemId ?? line.itemId, line);
  const placed = toOrder(order);
  return {
    ...placed,
    lines: placed.lines.map((line) => {
      const before = line.menuItemId ? seen.get(line.menuItemId) : undefined;
      return { ...line, imageUrl: line.imageUrl ?? before?.imageUrl ?? null, dietary: line.dietary ?? before?.dietary ?? null };
    }),
  };
}
