// The rule fields of an offer (kind, buy and get counts, what it counts, whether it applies by itself), checked and settled in one place so the demo adapter and
// the live adapter save exactly the same thing. They follow the database's own checks (supabase/migrations/20261210120000_offers_auto_buy_get.sql): `kind` is
// `percent` or `buy_get`; a buy-get offer has buy and get counts of 1 to 20; a category scope names a category; a dishes scope lists 1 to 50 dishes. PURE: only
// `import type`, so tests/unit/offer-fields.test.mjs runs it with node's type stripping.
//
// A field the caller leaves out (`undefined`) keeps what the offer had, like a database column the update does not mention; `null` and every other value is
// taken as said. A refusal is a short stable code, which the editor turns into a sentence in the person's language (`saveErrorKey` in catalog-utils.ts):
// `offer-kind-invalid`, `offer-buy-get-invalid`, `offer-scope-invalid`.
import type { Offer, OfferScope } from './types';

export const BUY_GET_MIN = 1;
export const BUY_GET_MAX = 20;
export const SCOPE_ITEMS_MAX = 50;

export interface OfferRuleFields {
  kind: 'percent' | 'buy_get';
  /** Null for a percent offer. */
  buyQty: number | null;
  getQty: number | null;
  /** The whole basket for a percent offer (a scope means nothing to it). */
  scope: OfferScope;
  autoApply: boolean;
}

const ALL: OfferScope = { type: 'all' };

const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value >= BUY_GET_MIN && value <= BUY_GET_MAX;
const isId = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';

/** The scope as it will be stored (dish ids without repeats), or the refusal. */
export function checkedScope(scope: OfferScope | null | undefined): OfferScope {
  if (scope === undefined || scope === null || scope.type === 'all') return ALL;
  if (scope.type === 'category') {
    if (!isId(scope.categoryId)) throw new Error('offer-scope-invalid');
    return { type: 'category', categoryId: scope.categoryId };
  }
  if (scope.type === 'items') {
    const ids = Array.isArray(scope.itemIds) ? [...new Set(scope.itemIds)] : [];
    if (ids.length < 1 || ids.length > SCOPE_ITEMS_MAX || !ids.every(isId)) throw new Error('offer-scope-invalid');
    return { type: 'items', itemIds: ids };
  }
  throw new Error('offer-scope-invalid');
}

/** What the offer's rule fields are once `offer` is saved over `before` (the offer being edited, if any). Throws one of the three codes above. */
export function offerRuleFields(offer: Pick<Offer, 'kind' | 'buyQty' | 'getQty' | 'scope' | 'autoApply'>, before?: Pick<Offer, 'kind' | 'buyQty' | 'getQty' | 'scope' | 'autoApply'> | null): OfferRuleFields {
  const kind = offer.kind !== undefined ? offer.kind : (before?.kind ?? 'percent');
  if (kind !== 'percent' && kind !== 'buy_get') throw new Error('offer-kind-invalid');
  const autoApply = offer.autoApply !== undefined ? offer.autoApply === true : before?.autoApply === true;
  if (kind === 'percent') return { kind, buyQty: null, getQty: null, scope: ALL, autoApply };

  const buyQty = offer.buyQty !== undefined ? offer.buyQty : (before?.buyQty ?? null);
  const getQty = offer.getQty !== undefined ? offer.getQty : (before?.getQty ?? null);
  if (!isCount(buyQty) || !isCount(getQty)) throw new Error('offer-buy-get-invalid');
  const scope = checkedScope(offer.scope !== undefined ? offer.scope : (before?.scope ?? ALL));
  return { kind, buyQty, getQty, scope, autoApply };
}

/** The database columns for these fields (`scope_kind`, `scope_category_id`, `scope_item_ids`, ...). */
export function ruleColumns(fields: OfferRuleFields) {
  return {
    kind: fields.kind,
    buy_qty: fields.buyQty,
    get_qty: fields.getQty,
    scope_kind: fields.scope.type,
    scope_category_id: fields.scope.type === 'category' ? fields.scope.categoryId : null,
    scope_item_ids: fields.scope.type === 'items' ? fields.scope.itemIds : [],
    auto_apply: fields.autoApply,
  };
}

/** The rule fields of a database row (`offers`), the other way round. A row from before the columns existed reads as a percent offer for the whole menu. */
export function offerRuleFieldsOfRow(row: Record<string, unknown>): OfferRuleFields {
  const buyGet = row.kind === 'buy_get';
  const scopeKind = row.scope_kind;
  const items = Array.isArray(row.scope_item_ids) ? row.scope_item_ids.filter((id): id is string => typeof id === 'string') : [];
  const scope: OfferScope =
    buyGet && scopeKind === 'category' && typeof row.scope_category_id === 'string'
      ? { type: 'category', categoryId: row.scope_category_id }
      : buyGet && scopeKind === 'items'
        ? { type: 'items', itemIds: items }
        : ALL;
  const count = (value: unknown) => (value === null || value === undefined || value === '' || !Number.isFinite(Number(value)) ? null : Number(value));
  return { kind: buyGet ? 'buy_get' : 'percent', buyQty: buyGet ? count(row.buy_qty) : null, getQty: buyGet ? count(row.get_qty) : null, scope, autoApply: row.auto_apply === true };
}
