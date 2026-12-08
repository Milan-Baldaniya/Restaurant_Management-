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

## Combos made of the menu's own dishes

A combo is **an ordinary dish whose option choices link existing dishes** of the menu, so nothing about its contents is typed (no "burger" / "barger", no double counts). The rules are `docs/menu/combo-spec.md`; the lane contract is `docs/menu/CONTRACT-D.md`.

- **Data.** A choice may carry `itemId` (a dish of the same restaurant) and `qty` (1 to 10). Its `name` is only a cache; the dish is the truth, so a renamed dish (in all three languages), a sold-out dish and the dish's picture follow into every combo. `menu_items.is_listed` ("Show on the menu") keeps a solo item off the guest menu and not orderable alone while it is still a combo part (the chips that exist only inside combos). Migration `20261211120000_menu_combos.sql` (validator, `app.options_with_links`, the `links_guard` trigger, `resolve_options`, `guest_menu`, a one-condition patch of `place_order`), and `20261211130000_invoice_combo_counts.sql` (an invoice line writes "Roti x2").
- **Rules the database enforces.** A link is a dish of the same restaurant, not the dish itself, not itself a combo (no nesting), and a dish that other combos use cannot become a combo. A dish deleted behind the editor's back leaves its choice unavailable, never free; a required group with no dish on sale makes the combo unavailable. A linked dish's own options (sizes) are ignored: one plain serving.
- **Owner side** (dish editor, section "Combo items"): "Add included dishes" (every guest gets them, with a count), "Add a 'choose one of' group" (burger: Aloo / Veg / Cheese +20; drink: Coke / Sprite), "Add optional dishes"; dishes are picked from a searchable list of the menu; **"Create a new dish"** inside the picker adds a simple solo dish first and picks it at once. The "Show on the menu" switch is in the dish editor. The screens refuse to delete a dish, or a category, that a combo uses, and name the combos.
- **Guest side.** The option sheet draws included dishes as lines ("Included: Chips", "Roti x2"), choose-one groups as radios with the dishes' names, and a sold-out part disabled; a combo whose required part is sold out shows as sold out. The cart, slip, receipt, kitchen ticket, order list, CSV and invoice write the same text (`src/lib/menu/options-text.ts`).
- **Counting.** The kitchen history's top dishes counts by dish **id** (it used to group by the typed English name, which is exactly how a typo split one dish in two): units of a dish = sold alone + inside combos (`line quantity x part count`), a combo also counts as itself, revenue stays on the combo.
- **Prices and offers** are untouched: a combo's bill is its own price plus the deltas of the chosen choices; an offer sees the combo line only, so a buy-1-get-1 on a burger does not count the burger inside a combo.
- **Not built:** stock quantities per dish, a "sum of parts" price or saving claim, nested combos, unlimited/refill tracking (an "unlimited" plate is a dish whose description says so; the staff refill it), a group that depends on another group's answer, an exact "choose exactly N" box (two "Choose one" groups do it).

## Limits (said plainly)

- GST: no restaurant-specific ruling on buy-one-get-one was found. The treatment (tax on the price paid, discount shown on the invoice, `CBIC Circular 92/11/2019`, `CGST s.15(3)(a)`) is **not confirmed by a CA**.
- Hindi and Gujarati wording was written, not reviewed by a native speaker.
- Nothing here was checked by a real owner, diner, cook or CA, on a real printer or a real phone.
