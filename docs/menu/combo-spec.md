# Combos made of the menu's own dishes (rules, written before the code)

The owner's words (2026-12-08, after the first answer put a combo's contents in the description): "description me likhne vali baat galat hai, usme to structure bigad sakta hai. Aisa feature banao ki combo banane me items existing menu me se aaye. Agar existing menu me na ho to pehle simple solo item daale, phir usko dish me use kar sake. Duplicate hone ka chance na rahe. Burger solo me bech raha hu, wahi combo me bechunga: menu me se dynamic choose kar saku, text likhu to burger ka barger likh diya aur dono alag count honge."

So a combo never holds typed names. It holds **links to dishes that already exist on the menu**. Rename a dish and every combo shows the new name (in all three languages); sell the dish out and every combo that needs it says so; count a dish and the units inside combos are counted with the units sold alone.

## 1. What a combo is

A **combo is an ordinary dish** (`menu_items` row, its own fixed price, photo, tags, description) whose option groups contain **linked choices**. A linked choice stands for an existing dish of the same restaurant instead of a typed name.

- `Included` item: a required single group with exactly one linked choice, pre-selected (`default: true`). The guest cannot remove it. `qty` says how many of that dish are included (default 1, 1 to 10).
- `Choose one` item: a required single group with several linked choices (burger: Aloo tikki / Veg; drink: Coke / Sprite / Chaas). Different dishes may carry an extra charge (`delta`, as before).
- Several-of-a-kind (an optional add-on that is also a menu dish, "Add Chips +20"): a multi group with linked choices; allowed.
- The price of a combo is its own `price` plus the deltas of the chosen choices, exactly as for any dish with options (`offer-rules-spec.md`, Part 1). A linked dish's own price plays no part in the bill. There is no "sum of parts" price and no automatic saving claim.
- A combo may also keep ordinary typed choices (Size: Regular / Large) in other groups.
- A linked dish's **own options are ignored**: the part is one plain serving of that dish (a Veg biryani inside a combo has no Half/Full choice). The editor says so when a dish with required options is picked.

## 2. Data

| What | Where |
|---|---|
| Link on a choice | `choice.itemId` (uuid of a dish of the same restaurant), optional `choice.qty` (integer 1 to 10, default 1). `choice.name` stays required and is only a **cache** (a copy of the dish's names when the link was made; the editor writes it so old readers and the 60-character validator stay happy). The dish is the truth: wherever a name is shown, the live dish name wins |
| "Show on the menu" | `menu_items.is_listed boolean not null default true`. A dish with `is_listed = false` is not in the guest menu, cannot be ordered on its own, and can still be a combo part. This is how a solo item that exists only to sit in combos (chips) is kept off the menu without being "sold out" |

Write-time rules (a trigger on `menu_items`, before insert or update of `options`): every `itemId` must be a dish of the **same restaurant**, not the dish itself, and **not a combo itself** (no nesting: a linked dish has no linked choices of its own); a dish that is linked from another dish cannot become a combo. `qty` is 1 to 10. A linked choice may repeat a dish only in different groups. Everything else about options (8 groups, 24 choices, ids, deltas, 16 KB) is unchanged.

A **dangling link** (the dish was deleted by some other path) is never "free": its choice is unavailable, and a required group left with no available choice makes the combo unavailable.

## 3. What the guest menu returns (`guest_menu`)

- Unlisted dishes are left out of the categories.
- Every linked choice in `options` is returned resolved: `name` = the dish's names (`{en, hi, gu}` as for any dish, so Hindi and Gujarati come with the dish), `imageUrl`, `dietary`, `qty`, `itemId`, and `available = stored available AND the dish exists AND the dish is_available`. Typed choices are returned as stored.
- A dish whose required group has fewer available choices than its `min` is **unavailable to order** (the menu shows it sold out). This is a read rule for all dishes, linked or typed.

## 4. Ordering (`place_order`, `app.resolve_options`)

Same payload as today: `{itemId: <combo id>, quantity, options: [choice ids]}`. Nothing new is sent for the parts: the server knows them.

- A line whose dish has `is_listed = false` is `unavailable` (step 1 of the line checks).
- `resolve_options` works on the **resolved** options (section 3): a chosen linked choice whose dish is sold out or gone is `unavailable`; the order of checks is unchanged (unknown id and too many in a group are `rejected` before any `unavailable`).
- The snapshot stored on the order line (`order_items.options`) lists each chosen choice as before and adds `itemId` and `qty` for linked ones, with `choiceName` = the dish's names **at order time**. Old orders never change when a dish is renamed later.
- Pricing, offers, GST: unchanged. An offer sees the combo line only (its own dish id and category). The dishes inside a combo are **not** eligible units for a buy-X-get-Y offer on those dishes (no double dipping).

## 5. Counting

- Kitchen, orders, receipt and the CSV show a combo line with its chosen choices under it (`Aloo tikki burger, Chips, Coke`; `Roti x2` when `qty` > 1).
- **Top dishes** (kitchen history) counts by dish **id** (`menuItemId`), no longer by the typed name (legacy lines without an id fall back to the name). Units of a dish = units sold alone + units inside combos (`line quantity x choice qty`), so a burger sold alone and in a combo is one burger. A combo line also counts as itself. The list therefore says how popular each dish is, not how many plates left the kitchen.
- Revenue is not split across the parts: the combo's price stays on the combo.

## 6. Editing and deleting

- The combo editor picks dishes **from the menu** (search, grouped by category). A dish that is not on the menu yet is added with **Create a new dish** (name, price, category, veg / non-veg / egg, "Show on the menu"), saved as an ordinary solo dish, then linked. The owner can switch "Show on the menu" off later or at once.
- Typing a name into a combo group is not possible for linked choices.
- **Deleting a dish that a combo uses is refused by the screens**, which say which combos use it; the rows stay. A deletion that still happens by another route leaves dangling links, handled as above (unavailable, never free).
- Copying a combo's groups to other dishes copies the links (the same dishes).

## 7. Truth table (the tests assert these)

| # | Situation | Result |
|---|---|---|
| 1 | Burger combo 99 = Included Chips + Choose one burger (Aloo tikki, Veg, Cheese +20) + Choose one drink (Coke, Sprite); guest takes Aloo tikki + Coke | unit 99, snapshot has Chips, Aloo tikki, Coke each with `itemId` |
| 2 | Same, Cheese + Sprite | unit 119 |
| 3 | Coke is sold out, Sprite available | Coke shown unavailable; Sprite still orderable; combo available |
| 4 | Chips (the only choice of a required group) is sold out | the combo is unavailable to order; an order for it is `unavailable` |
| 5 | Chips has `is_listed = false` | Chips is not on the menu and cannot be ordered alone (`unavailable`); the combo is unaffected |
| 6 | The linked dish is renamed | the guest menu shows the new name at once; an order placed before keeps the old name |
| 7 | A choice links a dish of another restaurant, the dish itself, or a combo | the write is refused |
| 8 | A dish used in a combo is turned into a combo | refused |
| 9 | Dish deleted behind the editor's back | its choice is unavailable, the combo is unavailable if the group is required, never free |
| 10 | Two burgers in a combo order of quantity 3 (`qty` 2) | top dishes: burger +6, combo +3 |
| 11 | A burger sold alone x2 and in two combos | top dishes: burger 4 (one entry), not 2 + 2 |
| 12 | A buy-1-get-1 offer on the burger dish, basket = one burger combo | no discount (the burger inside the combo is not an eligible unit) |
| 13 | Old orders and old payloads without links | unchanged |

## 8. Out of scope (said plainly)

Stock quantities per dish; sum-of-parts pricing or "you save X" claims; nested combos; unlimited or refill tracking (an "unlimited" plate is a dish with a note, the staff refill it); revenue per part; a dependent group ("if Punjabi thali, these shaak"); an exact "choose exactly N" box in the editor (two "Choose one" groups do it).

## 9. Evidence plan

- DB (live project, e2e-menu tenant, own dishes, cleaned up): link validation and the trigger (7, 8), `guest_menu` resolution and availability (3, 4, 5, 6, 9), `place_order` with a linked combo (1, 2, 5, 13), snapshot fields, the Free plan and offers-module guards still in the function text, the 1,800-basket integrity fuzz and the offers fuzz unchanged (pricing is untouched).
- Unit: validators with links, resolved options, `kds-history` counting by id including parts (10, 11), the mock adapter doing the same as the database.
- Playwright (only touched specs, laptop + mobile + tablet): the combo editor (pick from the menu, create a new dish, qty, extra charge, hide), the guest combo (included lines, choose one, sold-out part), the kitchen ticket and the order detail with a combo.
- Not verifiable by me: real owners building real combos, a real printer, native Hindi and Gujarati reading.
