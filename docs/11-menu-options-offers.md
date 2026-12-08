# Dish options, tags and automatic offers

The owner can sell a dish with **sizes** (Half / Full), **extras** (extra butter), **"choose one"** groups and a **thali** layout, mark a dish with **tags** (Best seller, Chef's special, ...), and run **buy X get Y** and percent offers that apply **by themselves**. The rules of every rupee are written in `docs/menu/offer-rules-spec.md`; this page says where things live and how they fit together.

## The data

| What | Where |
|---|---|
| Options of a dish (groups and choices) | `menu_items.options jsonb`, checked by `app.menu_options_valid()` (at most 8 groups, 24 choices per group, under 16 KB, ids `^[a-z0-9]{4,12}$` unique across the dish, `delta` 0 to 10,000 rupees) |
| Tags of a dish | `menu_items.badges text[]` (`best_seller`, `chef_special`, `must_try`, `todays_special`, `new`, `combo`, `thali`; at most 3). `is_popular` is separate and unchanged |
| What the guest chose, frozen on the order | `order_items.options jsonb` (group and choice names in all languages, the delta); the line `price` is the unit price including the options |
| Offer kind, buy/get quantities, scope, automatic switch | `offers.kind`, `buy_qty`, `get_qty`, `scope_kind` + `scope_category_id` / `scope_item_ids`, `auto_apply`, `created_at` |
| The offer an order used | `orders.offer_snapshot` (title in en/hi/gu, code, kind, auto) |

A **required** group is a group with `min >= 1` (there is no separate flag). A **size** is a required single group; the editor shows absolute prices ("Half 120, Full 220") and stores the dish `price` as the cheapest size plus deltas.

Migrations (all applied to the live project, all backward compatible with old order payloads):
`20261209120000_menu_options_badges.sql` (options, badges, `resolve_options`, `place_order` rewritten once),
`20261210120000_offers_auto_buy_get.sql` and `20261210130000_offers_buy_get_check_fix.sql` (offers). Each one asserts at its end that `place_order` still holds the Free-plan refusal (`plan <> 'pro'` gives `unavailable`) and the offers-module gate, and fails (rolls back) otherwise. The function bodies from before the change are in `supabase/backups/fn-snapshots-2026-12-08-before-menu-options/` (git-ignored, local) as the rollback.

## One pricing rule, three implementations

`docs/menu/offer-rules-spec.md` is the contract. It is implemented in SQL (`place_order`, `app.resolve_options`, `app.offer_discount`), in TypeScript (`src/lib/menu/options.ts`, `src/lib/ordering/{price-basket,offers}.ts`, shared by the cart and the demo restaurant's order placement) and in a blind reference (`tests/oracle/offer-oracle.mjs`, written from the spec alone). Tests make them agree to the paisa (see "Checked").

- The guest's cart sends `{itemId: <dish id>, quantity, options: [choice ids]}` and, if the guest typed one, the offer **code**. It never sends an automatic offer: the server chooses.
- Lines of the same dish with the same chosen set merge; a different set is another line. In the cart a dish without options keeps `itemId = dish id`; with options the line key is `dishId:choiceIds` (`src/lib/ordering/cart-lines.ts`).
- Order of checks for a line: dish gone or sold out; unknown choice id or too many in a group (`rejected`, tampering); a sold-out choice or a required group left empty (`unavailable`, a stale cart). Every `rejected` outranks every `unavailable`.
- **Offers:** one offer per order, no stacking. Candidates are the automatic offers plus the typed code; the largest discount wins; ties go to the typed code, then the older offer, then the smaller code. A typed code that cannot apply makes the order `rejected`; a typed code that merely loses to a better automatic offer is not used. `buy_get` makes the cheapest eligible units free (n = floor(E / (buy + get)) x get), the free unit loses its add-ons too, then the offer's cap, then at most the subtotal. GST is charged on what is left.

## Owner side (`src/components/admin/catalog/`)

- Dish editor sections: **Sizes**, **Extras and choices**, **Tags** (`DishOptionsSection`, `OptionGroupCard`, `DishTagsSection`); about 50 presets in en/hi/gu (`src/lib/menu/presets.ts`), the thali template, **Copy to other dishes** (`CopyOptionsDialog`, one `menu.bulkUpdate` with `options`). Draft/validation rules: `src/lib/menu/option-draft.ts`, `size-variants.ts`.
- Offer editor (`OfferEditorDialog`, `OfferScopeFields`, `offer-form.ts`): kind (percent or buy X get Y), the free units' discount, scope (whole menu / one category / chosen dishes), minimum bill, cap, window, limit, and the **Apply automatically** switch. The offers list shows each offer in words (`OfferBanner`, `OfferTags`).
- Custom option names are shown as typed (no automatic translation of them in this task); presets are in all three languages.
- **Free plan:** tags and read-only option lists show; choosing options and ordering are Pro, as ordering already was.

## Guest side (inside the current menu design; the redesign is phase A)

- `DishOptionsSheet` (bottom sheet, `EntBottomSheet`): required groups first, running price on the Add button, the sold-out choice shown but not selectable. `DishOptionsInfo` and `LineOptions` show what was chosen in the cart, slip, receipt and kitchen.
- `OfferChips` on the menu page and the Free menu-only page, built from the offer's fields ("Buy 1 Get 1 free", "10% off above Rs 500"); in the cart the winning automatic offer is a line in the totals (`data-testid="offer-applied"`), and `OfferNudge` says "Add 1 more X to get 1 free" when it is one or two units away. The typed-code field says so when the code does not apply and blocks placing.

## Kitchen, orders, invoice

The kitchen ticket and the order detail list each line's choices under the dish; the discount row is named with the offer's title for an automatic offer ("Discount (Buy 1 Get 1, automatic)") and with the code for a typed one. The invoice keeps the discount on its own line and `subtotal - discount + tax = total` to the paisa.

## Limits (said plainly)

- GST: no restaurant-specific ruling on buy-one-get-one was found. The treatment (tax on the price paid, discount shown on the invoice, `CBIC Circular 92/11/2019`, `CGST s.15(3)(a)`) is **not confirmed by a CA**.
- Combo as a bundle of other dishes is not built: a thali or combo is one dish with required groups.
- Hindi and Gujarati wording was written, not reviewed by a native speaker.
- Nothing here was checked by a real owner, diner, cook or CA, on a real printer or a real phone.
