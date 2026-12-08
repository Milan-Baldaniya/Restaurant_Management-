# Menu upgrade: progress (single source of truth)

Last updated: 2026-12-08, after the contract freeze and the first independent evidence. A new session or a context compaction resumes from THIS file, not from memory: read `ORIGINAL-REQUEST.md`, `TASK-PROMPT.md`, this file, then `CONTRACT.md` and `offer-rules-spec.md`, check `git log -1` against the stamp below, and continue with the first open row of the board.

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
| 1.4 | Dish list rebalanced against Swiggy 2025 (`image-library-dishes.md`) | agent | see section 6 |
| 2.1 | Types frozen (`types.ts`), `src/lib/menu/options.ts`, `options-text.ts`, `src/lib/ordering/price-basket.ts`, `LineOptions.tsx`, shared messages (en/hi/gu) | lead | done; `price-basket` equals the oracle on 5,000 random cases (`tests/unit/price-basket.test.mjs`) |
| 2.2 | `CONTRACT.md` (lane contract) | lead | done |
| 3.1 | L1 DB: migration `20261209120000_menu_options_badges.sql`, `tests/db/menu-options.test.mjs`, widened integrity fuzz | lead | next |
| 3.2 | L2 data layer | agent | open |
| 3.3 | L3 owner editor | agent | open |
| 3.4 | L4 guest cart and option sheet | agent | open |
| 3.5 | L5 kitchen/orders/invoice display | agent | open |
| 3.6 | Integration: tsc, eslint, build, targeted e2e, DB tests | lead | open |
| 4 | Phase C offers (migration `20261210120000_offers_auto_buy_get.sql`, engine, editor, guest chips) | lead + lanes | open |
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

## 5. Modified files (kept current)

Docs: `docs/menu/{ORIGINAL-REQUEST,TASK-PROMPT,RESTART-PROMPT,PROGRESS,CONTRACT,offer-rules-spec,image-prompt-pack,image-library-dishes}.md`. Scripts: `scripts/db-snapshot-functions.mjs`. Source: `src/lib/services/types.ts`, `src/lib/menu/{options,options-text}.ts`, `src/lib/ordering/price-basket.ts`, `src/components/restaurant/LineOptions.tsx`, `src/i18n/messages/{en,hi,gu}.ts`. Tests: `tests/oracle/{offer-oracle.mjs,truth-table.json}`, `tests/unit/{oracle-truth,menu-options,price-basket}.test.mjs`. Lane files are added here as the lanes report.

## 6. Issues and fixes

- The first plan file was written to a mistyped path, so the owner's approval dialog showed the old website plan; fixed (backup `website-v2-plan-2026-12-05.md`), and the owner approved the corrected plan on 2026-12-08.
- The blind oracle's ambiguity list found three real gaps in the spec (check order, typed offer assumptions, empty basket); the spec was clarified and the oracle updated.

## 7. Tests and verification results

- `tests/unit/oracle-truth.test.mjs`: 3 of 3 pass (oracle vs the hand-computed table: 15 option rows, 28 order rows).
- `tests/unit/menu-options.test.mjs`: 6 of 6 pass. `tests/unit/price-basket.test.mjs`: 4 of 4 pass (5,000 random dishes and choice sets: TypeScript equals the blind oracle).
- Not yet run: DB tests for the new function, the widened integrity fuzz, e2e, Lighthouse, axe, OpenCV (their steps are open).

## 8. NOT verified so far

No real owner, diner, cook or CA was available; no real printer; no real phone. Nothing in this file counts as verified by a person.
