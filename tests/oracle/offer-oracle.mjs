// Blind reference oracle for dish options and offers.
// Written from docs/menu/offer-rules-spec.md alone. Pure functions, no imports,
// integer paise, BigInt for every intermediate product. Public results are plain numbers.

// ---------------------------------------------------------------- helpers

/** Convert a safe integer (or bigint) to BigInt; anything else is a programming error. */
function big(value, what) {
  if (typeof value === 'bigint') return value;
  if (typeof value === 'number' && Number.isSafeInteger(value)) return BigInt(value);
  throw new TypeError(`${what} must be an integer, got ${String(value)}`);
}

/** round_half_up(a / b) = floor((2a + b) / (2b)) for a >= 0, b > 0 (BigInt division floors for non-negatives). */
function roundHalfUp(a, b) {
  if (a < 0n || b <= 0n) throw new RangeError('round_half_up needs a >= 0 and b > 0');
  return (2n * a + b) / (2n * b);
}

const minBig = (a, b) => (a < b ? a : b);

// ---------------------------------------------------------------- Part 1: dish options

/**
 * resolveLine(item, choiceIds)
 *   item = { pricePaise, isAvailable, options: [{ id, kind, min, max, choices: [{ id, deltaPaise, available }] }] }
 *   -> { ok: true, unitPaise, options: [{ groupId, choiceId, deltaPaise }] }
 *    | { ok: false, reason: 'unavailable' | 'rejected' }
 */
export function resolveLine(item, choiceIds) {
  // 1. The dish is missing or sold out.
  if (item === null || item === undefined || !item.isAvailable) {
    return { ok: false, reason: 'unavailable' };
  }

  const groups = Array.isArray(item.options) ? item.options : [];

  // Choice ids are de-duplicated first (a duplicate collapses to one).
  const chosen = new Set(Array.isArray(choiceIds) ? choiceIds : []);

  // Index every choice of the dish by its id (ids are unique across all groups and choices).
  const byId = new Map();
  for (const group of groups) {
    for (const choice of group.choices ?? []) {
      if (!byId.has(choice.id)) byId.set(choice.id, { group, choice });
    }
  }

  // 2. A chosen id is not a choice of this dish: rejected.
  for (const id of chosen) {
    if (!byId.has(id)) return { ok: false, reason: 'rejected' };
  }

  // Per-group counts of chosen choices (every check below runs over ALL groups before the next starts).
  const counts = groups.map((group) => {
    const choices = group.choices ?? [];
    let n = 0;
    for (const choice of choices) if (chosen.has(choice.id)) n += 1;
    return {
      n,
      min: group.min ?? 0,
      max: group.max ?? (group.kind === 'single' ? 1 : choices.length),
    };
  });

  // 3. For ANY group, n > max: rejected.
  if (counts.some((c) => c.n > c.max)) return { ok: false, reason: 'rejected' };

  // 4. ANY chosen choice has available = false: unavailable.
  for (const id of chosen) {
    if (byId.get(id).choice.available === false) return { ok: false, reason: 'unavailable' };
  }

  // 5. For ANY group, n < min: unavailable.
  if (counts.some((c) => c.n < c.min)) return { ok: false, reason: 'unavailable' };

  // 6. ok: unit = price + sum(delta of the chosen choices); groups and choices in the dish's own order.
  let unit = big(item.pricePaise, 'item.pricePaise');
  const options = [];
  for (const group of groups) {
    for (const choice of group.choices ?? []) {
      if (!chosen.has(choice.id)) continue;
      const delta = big(choice.deltaPaise ?? 0, 'choice.deltaPaise');
      unit += delta;
      options.push({ groupId: group.id, choiceId: choice.id, deltaPaise: Number(delta) });
    }
  }
  return { ok: true, unitPaise: Number(unit), options };
}

// ---------------------------------------------------------------- Part 2: offers

/** Normalised view of the lines: BigInt unit and qty, lines with qty <= 0 carry no units. */
function normaliseLines(lines) {
  const out = [];
  for (const line of Array.isArray(lines) ? lines : []) {
    const qty = big(line.qty, 'line.qty');
    if (qty <= 0n) continue;
    out.push({
      itemId: line.itemId,
      categoryId: line.categoryId,
      unit: big(line.unitPaise, 'line.unitPaise'),
      qty,
    });
  }
  return out;
}

function inScope(scope, line) {
  if (scope === null || scope === undefined) return true; // no scope given: the whole basket
  switch (scope.type) {
    case 'all':
      return true;
    case 'category':
      return line.categoryId === scope.categoryId;
    case 'items':
      return Array.isArray(scope.itemIds) && scope.itemIds.includes(line.itemId);
    default:
      return false;
  }
}

/** The discount `d` (BigInt paise) one offer gives on the basket. 0n means not eligible / not applicable. */
function discountOf(offer, lines, subtotal) {
  // 1. S < min_subtotal: the offer gives nothing.
  const minSubtotal = offer.minSubtotalPaise === null || offer.minSubtotalPaise === undefined
    ? 0n
    : big(offer.minSubtotalPaise, 'offer.minSubtotalPaise');
  if (subtotal < minSubtotal) return 0n;

  const bps = big(offer.percentOffBps, 'offer.percentOffBps');
  let d;

  if (offer.kind === 'percent') {
    // 2. d = round_half_up(S * bps / 10000)
    d = roundHalfUp(subtotal * bps, 10000n);
  } else if (offer.kind === 'buy_get') {
    // 3. eligible units are the units of the lines in scope.
    const buyQty = big(offer.buyQty, 'offer.buyQty');
    const getQty = big(offer.getQty, 'offer.getQty');
    const eligible = lines.filter((line) => inScope(offer.scope, line));
    let count = 0n;
    for (const line of eligible) count += line.qty;
    const group = buyQty + getQty;
    if (group <= 0n) return 0n;
    let remaining = (count / group) * getQty; // n free units
    // The n cheapest eligible units are free (tie order is irrelevant: only the sum counts).
    const sorted = [...eligible].sort((a, b) => (a.unit < b.unit ? -1 : a.unit > b.unit ? 1 : 0));
    let free = 0n;
    for (const line of sorted) {
      if (remaining <= 0n) break;
      const take = minBig(line.qty, remaining);
      free += take * line.unit;
      remaining -= take;
    }
    d = roundHalfUp(free * bps, 10000n);
  } else {
    return 0n; // unknown kind: gives nothing
  }

  // 4. max_discount cap (nullable).
  if (offer.maxDiscountPaise !== null && offer.maxDiscountPaise !== undefined) {
    d = minBig(d, big(offer.maxDiscountPaise, 'offer.maxDiscountPaise'));
  }
  // 5. never more than the basket.
  d = minBig(d, subtotal);
  if (d < 0n) d = 0n;
  // 6. d = 0 is handled by the caller (not applicable).
  return d;
}

/** Candidate rule: redemptions_left is null (unlimited) or above 0. */
function redeemable(offer) {
  const left = offer.redemptionsLeft;
  if (left === null || left === undefined) return true;
  return left > 0;
}

function compareCreatedAt(a, b) {
  const ta = Date.parse(a);
  const tb = Date.parse(b);
  if (Number.isFinite(ta) && Number.isFinite(tb)) return ta < tb ? -1 : ta > tb ? 1 : 0;
  const sa = String(a ?? '');
  const sb = String(b ?? '');
  return sa < sb ? -1 : sa > sb ? 1 : 0;
}

/** true when candidate x beats candidate y: larger d, then typed, then older createdAt, then smaller code. */
function beats(x, y) {
  if (x.d !== y.d) return x.d > y.d;
  if (x.typed !== y.typed) return x.typed;
  const byDate = compareCreatedAt(x.offer.createdAt, y.offer.createdAt);
  if (byDate !== 0) return byDate < 0;
  const cx = String(x.offer.code ?? '');
  const cy = String(y.offer.code ?? '');
  return cx < cy;
}

/**
 * priceOrder({ lines, taxBps, typedOffer, autoOffers })
 *   -> { ok: true, subtotalPaise, discountPaise, taxPaise, totalPaise, offerId }
 *    | { ok: false, reason: 'rejected' }
 */
export function priceOrder({ lines, taxBps, typedOffer = null, autoOffers = [] } = {}) {
  const basket = normaliseLines(lines);
  let subtotal = 0n;
  for (const line of basket) subtotal += line.unit * line.qty;

  const hasTyped = typedOffer !== null && typedOffer !== undefined;

  // Candidates: the typed offer (if any) plus every auto-apply offer; the typed offer is not counted twice.
  const raw = [];
  if (hasTyped) raw.push({ offer: typedOffer, typed: true });
  for (const offer of Array.isArray(autoOffers) ? autoOffers : []) {
    if (hasTyped && (offer === typedOffer || (offer.id !== undefined && offer.id === typedOffer.id))) continue;
    raw.push({ offer, typed: false });
  }

  // Only offers with redemptions left are candidates; only those with d > 0 are applicable.
  let winner = null;
  let typedApplicable = false;
  for (const candidate of raw) {
    if (!redeemable(candidate.offer)) continue;
    const d = discountOf(candidate.offer, basket, subtotal);
    if (d <= 0n) continue;
    const entry = { offer: candidate.offer, typed: candidate.typed, d };
    if (entry.typed) typedApplicable = true;
    if (winner === null || beats(entry, winner)) winner = entry;
  }

  // A typed code that is not an applicable candidate rejects the whole order.
  if (hasTyped && !typedApplicable) return { ok: false, reason: 'rejected' };

  const discount = winner === null ? 0n : winner.d;
  const taxable = subtotal - discount;
  const tax = roundHalfUp(taxable * big(taxBps ?? 0, 'taxBps'), 10000n);
  const total = taxable + tax;

  return {
    ok: true,
    subtotalPaise: Number(subtotal),
    discountPaise: Number(discount),
    taxPaise: Number(tax),
    totalPaise: Number(total),
    offerId: winner === null ? null : winner.offer.id,
  };
}
