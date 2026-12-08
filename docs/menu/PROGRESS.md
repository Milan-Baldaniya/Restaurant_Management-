# Menu upgrade: progress (single source of truth)

Last updated: 2026-12-08 (evening), phase B database + lanes L2, L4, L5 done, phase C database done, phase B editor lane (L3) and phase C lanes C2, C4 running. A new session or a context compaction resumes from THIS file, not from memory: read `ORIGINAL-REQUEST.md`, `TASK-PROMPT.md`, this file, then `CONTRACT.md` and `offer-rules-spec.md`, check `git log -1` against the stamp below, and continue with the first open row of the board.

Stamp: last commit when this file was written: see `git log -1` (update after every commit). Plan file (owner-approved): `C:\Users\MILAN\.claude\plans\first-analysisi-the-full-imperative-kettle.md`.

## 1. Requirements (short; the owner's exact words are in ORIGINAL-REQUEST.md)

Deliver exactly four things, in this order of work: **B** owner menu-creation (add-ons, size variants, "choose one" groups, thali template, dish tags next to the Popular flag), **C** offers (buy X get Y and percent, applied AUTOMATICALLY, best discount wins, one offer per order), then **A** the 120-dish image library (picked by name in the dish editor) and the new guest menu in the layout of the owner's Pinterest "Asia" reference, coloured from the restaurant's own brand colour. Stop for the unslop Direction before A's UI. Colour: the restaurant's brand colour (not a fixed navy). The owner could not arrange real people (owners, diners, cook, CA): evidence comes from independent automatic checks and web sources; what no real person verified is listed as NOT verified.

## 2. Plan (steps)

0. Docs + rollback snapshot. 1. Evidence: rules spec, live function snapshot, dish-list rebalance. 2. Contract freeze (types, options module, shared messages). 3. **Phase B** in lanes (L1 DB by the lead, L2 data layer, L3 owner editor, L4 guest cart and option sheet, L5 kitchen/orders/invoice display, L6 blind oracle, tests beside them). 4. **Phase C** (offers) in the same way. 5. **Phase A** (direction, then `?menu=v2` preview, image pipeline). 6. Integration, targeted regression, docs, completion report.

## 3. Board

| # | Item | Owner | Status |
|---|---|---|---|
| 0.1 | `ORIGINAL-REQUEST.md`, `TASK-PROMPT.md`, `RESTART-PROMPT.md`, this file | lead | done |
| 0.2 | Live function snapshot (rollback) `supabase/backups/fn-snapshots-2026-12-08-before-menu-options/` (git-ignored) via `scripts/db-snapshot-functions.mjs` | lead | done |
| 1.1 | `offer-rules-spec.md` (options + offers, truth-table cases) | lead | done (clarified after the oracle's ambiguity list) |
| 1.2 | `tests/oracle/truth-table.json` (15 option rows + 28 order rows, hand-computed) | lead | done |
| 1.3 | Blind oracle `tests/oracle/offer-oracle.mjs` | agent (spec only) | done: agrees with all 43 truth rows (`tests/unit/oracle-truth.test.mjs`) |
| 1.4 | Dish list rebalanced against Swiggy 2025 (`image-library-dishes.md`: 8 added, 8 removed; most removals rest on "no data found", stated in the file) | agent | done |
| 2.1 | Types frozen (`types.ts`), `src/lib/menu/options.ts`, `options-text.ts`, `src/lib/ordering/price-basket.ts`, `LineOptions.tsx`, shared messages (en/hi/gu) | lead | done; `price-basket` equals the oracle on 5,000 random cases (`tests/unit/price-basket.test.mjs`) |
| 2.2 | `CONTRACT.md` (lane contract) | lead | done |
| 3.1 | L1 DB: migration `20261209120000_menu_options_badges.sql` (applied), `tests/db/menu-options.test.mjs` (13 of 13, incl. SQL = oracle on 300 random choice sets) | lead | done |
| 3.2 | L2 data layer (mock + live guest adapter, demo showcase) | agent | done (tsc, eslint, 36 new unit tests; nothing run in a browser) |
| 3.3 | L3 owner editor | agent | running |
| 3.4 | L4 guest cart and option sheet | agent | done (tsc, eslint, 16 unit tests; e2e written, NOT run) |
| 3.5 | L5 kitchen/orders/invoice display | agent | done (tsc, eslint, 7 unit tests; e2e written, NOT run) |
| 3.6 | Integration: tsc, eslint, build, targeted e2e, DB tests | lead | open |
| 4.1 | C DB: migrations `20261210120000_offers_auto_buy_get.sql` + `20261210130000_offers_buy_get_check_fix.sql` (applied), `tests/db/offers-auto.test.mjs` (28 truth rows through the real place_order, 1,800 random baskets = blind oracle, concurrency, module off) | lead | done |
| 4.2 | C engine `src/lib/ordering/offers.ts` + `tests/unit/offers.test.mjs` (28 truth rows, 6,000 random = oracle, metamorphic) | lead | done |
| 4.3 | C2 offers data layer; C4 guest offers UI (`CONTRACT-C.md`) | agents | running |
| 4.4 | C3 owner offer editor (after L3), applied offer in the back office | agent / lead | open |
| 5 | Phase A: Direction (wait for the owner), `?menu=v2`, library pipeline | lead + lanes | open |
| 6 | Docs (`docs/08`, `docs/11-menu-options-offers.md`, `docs/12-food-image-library.md`), completion report | lead | open |

## 4. Decisions

- **M-1** A group is required exactly when `min >= 1`; there is no separate `required` flag (fewer impossible states). Deviation from the first plan sketch.
- **M-2** An option's `delta` is 0 to 10000 rupees (no negative deltas): a price can never drop below the dish price, so no negative total is possible. Size variants: the dish `price` is the cheapest size, the editor shows absolute prices.
- **M-3** `OrderLine.itemId` stays the line identity (it already is the `order_items` row id on the live server); added `menuItemId`, `categoryId`, `options` instead of a new `lineId`. In a cart, a dish without options keeps `itemId = dish id`, so old stored carts and existing test ids keep working; with options `itemId = dishId:choiceIds` (`lineKey`).
- **M-4** `badges text[]` (best_seller, chef_special, must_try, todays_special, new, combo, thali; at most 3) next to the existing `is_popular`; no `kind` column: thali/combo are badges, what a thali includes is the description (line breaks), "choose one" comes from required single groups.
- **M-5** Options are a JSON column on `menu_items` (not tables): RLS, audit, bulk update, reorder and the kitchen (which reads the immutable order snapshot) already cover `menu_items`. Names are `{en, hi, gu}`; presets give all three languages; custom names are shown as typed (no auto-translation in this task).
- **M-6** Check order in `resolveOptions`: every `rejected` condition (unknown id, too many in a group) outranks every `unavailable` one (sold-out choice, required group empty). Found necessary by the blind oracle's ambiguity list.
- **M-7** The order payload carries the DISH id and the chosen choice ids (`{itemId, quantity, options}`); the server prices everything. Old payloads still work.
- **M-8** Offers (phase C): a typed code that is not an applicable candidate rejects the order; a typed code that loses to a better automatic offer is simply not used. Ties: typed code, older offer, smaller code. One offer per order, no stacking. A free unit loses its add-ons too.
- **M-9** `place_order` is rewritten once in phase B (signature unchanged) and keeps BOTH live patches: `r.plan <> 'pro'` -> `unavailable`, and the offers-module gate in the promo branch; the migration asserts both strings and the new keys at its end (it fails and rolls back otherwise).
- **M-10** Lanes share one working tree with disjoint file sets; agents never build, run Playwright, apply migrations or commit; the lead does. (Worktree isolation was rejected: each worktree would need its own node_modules and .env.)
- **M-11** Free plan: badges, library pictures and read-only option lists show; choosing options and ordering are Pro (as ordering already is).
- **M-12** Image library files are copied into the restaurant's own storage folder when an owner picks one (no shared bucket, no new storage policy).
- **M-13** (phase C) `offers` gain `kind`, `buy_qty`, `get_qty`, `scope_kind` + `scope_category_id` / `scope_item_ids` (a dangling id matches nothing: the offer is worth 0, never "everything"), `auto_apply`; `orders.offer_snapshot` keeps the applied offer for receipts; an automatic offer has a code like any other offer (an internal name; the guest never sees or types it). The client sends only the code the guest TYPED; the server chooses among typed and automatic offers.
- **M-14** The client engine (`offers.ts`) is handed only offers that are live (`guest_offers` already filters inactive, out-of-window, used-up offers and the module switch); redemptions are the server's business.
- **M-15** A property I first assumed ("adding any dish never lowers a buy-get discount") is false by the spec itself (the cheapest units are the free ones: a cheaper added unit becomes the free one, as in Shopify and Oracle Commerce); the metamorphic tests say what really holds (out-of-scope items change nothing, a dearer eligible unit never lowers it, line order and quantity splitting change nothing).

## 5. Modified files (kept current)

Docs: `docs/menu/{ORIGINAL-REQUEST,TASK-PROMPT,RESTART-PROMPT,PROGRESS,CONTRACT,offer-rules-spec,image-prompt-pack,image-library-dishes}.md`. Scripts: `scripts/db-snapshot-functions.mjs`. Source: `src/lib/services/types.ts`, `src/lib/menu/{options,options-text}.ts`, `src/lib/ordering/price-basket.ts`, `src/components/restaurant/LineOptions.tsx`, `src/i18n/messages/{en,hi,gu}.ts`. Tests: `tests/oracle/{offer-oracle.mjs,truth-table.json}`, `tests/unit/{oracle-truth,menu-options,price-basket}.test.mjs`. Lane files are added here as the lanes report.

## 6. Issues and fixes

- The first plan file was written to a mistyped path, so the owner's approval dialog showed the old website plan; fixed (backup `website-v2-plan-2026-12-05.md`), and the owner approved the corrected plan on 2026-12-08.
- The blind oracle's ambiguity list found three real gaps in the spec (check order, typed offer assumptions, empty basket); the spec was clarified and the oracle updated.
- `tests/db/offers-auto.test.mjs` found a real bug in my own migration: a CHECK passes when its condition is NULL, so a buy_get offer without `buy_qty` / `get_qty` was accepted. Fixed in `20261210130000_offers_buy_get_check_fix.sql` (and in the first file, for fresh databases).
- My first DB test polluted the shared e2e tenants (a category in the empty cafe, orders in the bistro) and made two unrelated tenancy tests fail when the files ran in parallel; the options test now uses its own tenant (e2e-menu) and the offers test another (e2e-orders), neither used by any other DB test.
- The live API drops connections under heavy parallel test load (`fetch failed`, RPC data null): runs 1 and 3 of the full DB suite showed that in the integrity and leads tests; run 2 (and the serial run) passed. The new DB tests retry a dropped connection with the SAME idempotency key (a retry can never make a second order).
- L2 (phase B) wrote the word `upgrade` in backticks in a comment: the icon scanner treats quoted lowercase words as icon names; reworded.

## 7. Tests and verification results

- Unit (node): `oracle-truth` 3/3 (oracle = hand-computed table: 15 option rows, 28 order rows), `menu-options` 6/6, `price-basket` 4/4 (5,000 random dishes: TypeScript = oracle), `offers` 4/4 (28 truth rows, 6,000 random baskets with random offers = oracle, metamorphic); lane tests: `cart-lines` 16, `mock-orders`/`mock-demo-menu`/`guest-mappers` 36, `kds-orders-options` 7; whole `tests/unit` was 207/207 after L5.
- DB (live project): `menu-options` 13/13 (validators, guest_menu, pricing, merging, refusal reasons, old payload, malformed payload, both old guards in the function text, SQL = oracle on 300 random choice sets); `offers-auto` 7/7 (28 truth rows through the real place_order, 1,800 random baskets = oracle, a limited automatic offer redeemed exactly 3 times of 10 simultaneous orders, snapshot, guest_offers, module off, constraints). Full suite after phase B: 133/133 (run 2). The existing 1,800-basket integrity fuzz passed against the phase B functions.
- Not yet run: the integrity fuzz after phase C (it may need the typed-zero-discount rule: see section 6 when done), the full suite after phase C, tsc/eslint/build of the whole tree (L3 and C lanes still editing), every Playwright spec, Lighthouse, axe, OpenCV.

## 8. NOT verified so far

No real owner, diner, cook or CA was available; no real printer; no real phone. Nothing in this file counts as verified by a person.
