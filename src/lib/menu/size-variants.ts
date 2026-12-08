// Sizes as an owner thinks of them ("Half 120, Full 220") and as they are stored (the dish price is the cheapest size, every size adds a
// delta to it: Half +0, Full +100). The owner never sees a delta for sizes. All maths is on whole paise, so 2 decimals never drift.
// PURE: no imports, so the unit tests run this file under node's type stripping.

const paise = (rupees: number): number => Math.round(rupees * 100);

/** The most a dish can cost: the database accepts a price just under a million. */
export const MAX_DISH_PRICE = 999_999.99;

/** An amount as typed: up to 7 digits and at most 2 decimals ("249", "249.5", "249.50"). Anything else is not an amount. */
export function parseMoney(raw: string): number | null {
  const text = raw.trim();
  return /^\d{1,7}(\.\d{1,2})?$/.test(text) ? Number(text) : null;
}

/**
 * The stored form of a list of absolute size prices: `price` is the cheapest and `deltas[i]` is what size i adds to it, in the same
 * order as `prices`. Null when there is nothing to store (no sizes) or a price is not a positive amount.
 */
export function sizesToDeltas(prices: readonly number[]): { price: number; deltas: number[] } | null {
  if (prices.length === 0 || prices.some((p) => !Number.isFinite(p) || p <= 0)) return null;
  const cents = prices.map(paise);
  const base = Math.min(...cents);
  return { price: base / 100, deltas: cents.map((c) => (c - base) / 100) };
}

/** The inverse: the absolute price of each size, from the dish price and each size's delta. */
export function deltasToSizes(price: number, deltas: readonly number[]): number[] {
  return deltas.map((delta) => (paise(price) + paise(delta)) / 100);
}

/** The cheapest of some absolute prices ("from 120"), or null when there are none. */
export function cheapest(prices: readonly number[]): number | null {
  return prices.length === 0 ? null : Math.min(...prices.map(paise)) / 100;
}
