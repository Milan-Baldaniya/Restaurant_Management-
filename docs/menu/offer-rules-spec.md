# Menu rules spec: dish options and offers

This is the contract for how a dish with options is priced and how an offer takes money off. It is written BEFORE the code. Three implementations must agree with it to the paisa: the SQL (`place_order` and its helpers), the TypeScript (`src/lib/pricing.ts`, `src/lib/ordering/price-basket.ts`) and a blind reference oracle (`tests/oracle/offer-oracle.mjs`, written from this file alone).

All money below is in **integer paise** (1 rupee = 100 paise). `round_half_up(a / b)` for a >= 0 and b > 0 is `floor((2a + b) / (2b))`.

Sources the rules were checked against (published behaviour of shipped products, not our own habit): Oracle Commerce discounts apply to the lowest-priced items first and the better deal wins; Shopify, Lightspeed, Kentico and WooCommerce give the cheapest qualifying unit free; a reported Square bug discounted a $5 item instead of the $4 one in "Buy 2 Get 1" (that case is a row below). Tax: CBIC Circular 92/11/2019 treats buy-one-get-one as two supplies for one price with tax on the price paid, and CGST s.15(3)(a) lets a discount recorded in the invoice reduce the taxable value; no restaurant-specific ruling was found, so a CA has NOT confirmed this treatment.

## Part 1. Dish options

### Data shape (`menu_items.options`, a JSON array of groups)

```
group:  { id, name: {en, hi?, gu?}, kind: 'single' | 'multi', min, max, choices: [choice, ...] }
choice: { id, name: {en, hi?, gu?}, delta, available, default? }
```

- `id`: 4 to 12 characters of `a-z0-9`, unique across ALL groups and choices of the dish (so a choice id alone names a choice).
- `name.en` is required, at most 60 characters; other languages optional (at most 60 characters each).
- `kind: 'single'`: `max = 1` and `min` is 0 or 1. `kind: 'multi'`: `0 <= min <= max <= number of choices`.
- A group is **required** exactly when `min >= 1` (there is no separate flag).
- `delta`: rupees, `0 <= delta <= 10000`, at most 2 decimals (in paise: an integer 0 to 1,000,000). The price of a dish is its `price` (the cheapest variant) plus the deltas of the chosen choices. A size variant is a required single group; the editor shows absolute prices ("Half 120, Full 220") and stores `price = 120` and deltas 0 and 100.
- `available`: false means that choice is sold out (it is shown, not selectable).
- At most 8 groups, 1 to 24 choices per group, the whole array under 16 KB.

### Pricing and validation of one order line `(item, chosen choice ids, qty)`

Choice ids are de-duplicated first (a duplicate collapses to one). Then, in this order:

1. The dish is missing, belongs to another restaurant, or is sold out: `unavailable` (existing behaviour).
2. ANY chosen id is not a choice of this dish: `rejected`.
3. For ANY group, let n = the number of chosen choices in it; if `n > max`: `rejected`.
4. ANY chosen choice has `available = false`: `unavailable`.
5. For ANY group, if `n < min`: `unavailable` (a required group is missing, which in practice is a stale cart after the owner edited the dish).
6. Otherwise the line is `ok` with `unit = price + sum(delta of the chosen choices)`.

Every check runs over ALL ids and ALL groups before the next check starts (never "first failing group wins"): every `rejected` condition (steps 2 and 3, tampered input) outranks every `unavailable` condition (steps 4 and 5, stale input). Inputs to the oracle are always complete (every group has `min`, `max`, `kind`; every choice has `deltaPaise` and `available`).

The snapshot stored on the order line lists the chosen choices as `{groupId, groupName, choiceId, choiceName, delta}`, groups in the dish's group order, choices in the dish's choice order.

Lines of the same dish with the same chosen set merge (quantities add); the same dish with a different chosen set is a different line. The quantity of a merged line is 1 to 99 (else `rejected`, existing behaviour).

## Part 2. Offers

### Offer fields that matter

`kind`: `percent` or `buy_get`. `percent_off` (0 to 100, 2 decimals; as basis points `bps = percent * 100`, 1 to 10000). For `buy_get`: `buy_qty >= 1`, `get_qty >= 1`, `percent_off` is the discount on the free units (100 = free). `scope`: `all` (the whole basket), `category` (one category id) or `items` (a list of dish ids). `min_subtotal`, `max_discount` (nullable), `auto_apply`, an active window, `redemptions_left` (null = unlimited).

### The discount of one offer on a basket

A basket is a list of lines `(itemId, categoryId, unit, qty)`, `unit` already including options. `S` = the sum of `unit * qty` over all lines.

1. If `S < min_subtotal`, the offer gives nothing (it is not eligible).
2. `percent`: `d = round_half_up(S * bps / 10000)`.
3. `buy_get`: the eligible units are the units of the lines in scope. `E` = their count. `n = floor(E / (buy_qty + get_qty)) * get_qty`. The `n` cheapest eligible units are the free ones (when prices tie, which of them does not matter: only the sum counts). `free` = the sum of those `n` unit prices. `d = round_half_up(free * bps / 10000)`.
4. If the offer has `max_discount`, `d = min(d, max_discount)`.
5. `d = min(d, S)`.
6. An offer whose `d` is 0 is not applicable.

A free unit loses its whole price, add-ons included. The same dish split across two lines counts as the same units (splitting a quantity never changes the discount).

### Tax and totals

`tax = round_half_up((S - d) * taxBps / 10000)`; `total = S - d + tax`. GST is charged on what is left after the discount. The discount is recorded once, for the whole order (never per line).

### Which offer applies (one offer per order, no stacking)

Candidates are the active offers inside their window with `redemptions_left` null or above 0: every offer with `auto_apply`, plus the offer the guest typed (by code) if any.

- If a code was typed and it is not an applicable candidate (unknown, inactive, outside its window, no redemptions left, below `min_subtotal`, or `d = 0`), the whole order is `rejected`.
- Among the applicable candidates the offer with the **largest `d`** wins. Ties: the typed code first, then the older offer (earlier `createdAt`), then the smaller `code` (plain string comparison).
- The typed offer, when given, is assumed active and inside its window (an unknown, inactive or out-of-window code is rejected before pricing, by the caller). Its `redemptionsLeft` and `min_subtotal` ARE checked here. If the typed offer also appears in `autoOffers` it is counted once, as the typed one (match by `id`).
- `min_subtotal` is compared with the whole basket subtotal `S`, not with the in-scope subtotal. `max_discount` is `null` for "no cap"; a number (the database never stores 0) is a cap, and 0 would be a cap of zero. Every line has `qty` 1 to 99 (the caller validates that first). An empty basket has `S = 0`: with no typed code it is `ok` with all zeros and no offer, with a typed code it is `rejected` (nothing for the code to apply to).
- With no applicable candidate, `d = 0` and no offer is recorded.
- Only the winner's redemption counter goes up, inside the same transaction as the order. If the winner has no redemptions left at that moment, the next-best candidate is used (a typed code that can no longer be redeemed makes the order `rejected`).

## Oracle interface (the contract of `tests/oracle/offer-oracle.mjs`)

An ES module exporting two pure functions, with no imports from this repository. All money is integer paise.

```
resolveLine(item, choiceIds)
  item = { pricePaise, isAvailable, options: [{ id, kind, min, max, choices: [{ id, deltaPaise, available }] }] }
  -> { ok: true, unitPaise, options: [{ groupId, choiceId, deltaPaise }] }
   | { ok: false, reason: 'unavailable' | 'rejected' }

priceOrder({ lines, taxBps, typedOffer, autoOffers })
  lines = [{ itemId, categoryId, unitPaise, qty }]
  offer = { id, code, kind: 'percent' | 'buy_get', percentOffBps, buyQty, getQty,
            scope: { type: 'all' } | { type: 'category', categoryId } | { type: 'items', itemIds },
            minSubtotalPaise, maxDiscountPaise (number or null), createdAt (ISO string), redemptionsLeft (number or null) }
  typedOffer: an offer or null; autoOffers: an array of offers (already active and inside their window)
  -> { ok: true, subtotalPaise, discountPaise, taxPaise, totalPaise, offerId (string or null) }
   | { ok: false, reason: 'rejected' }
```

`buyQty`, `getQty` and `scope` are ignored for `percent` offers.
