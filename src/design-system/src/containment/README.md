# Containment

M3 Containment. Cards and Carousel built; sheets and dialogs queued.

| Component | Target | Status |
|---|---|---|
| Cards | 27 | **BUILT — 27/27** · `M3Card.jsx` · proof `../../proof/card/` · figma + connect QUEUED |
| **Carousel** | **17** (was 18 — #144) | **BUILT — 17/17** · `M3Carousel.jsx` + `M3CarouselFullScreen.jsx` · proof `../../proof/carousel/` · figma + connect QUEUED |
| Sheets | 12 | queued |
| Dialogs | 6 | queued |

## Carousel — 17 of 17

Verified against the .fig before building. `/Carousel/components/` holds **17** symbols, not the 18
the seed assumed: 6 mobile layouts (including full-screen), **5** tablet layouts, 6 building blocks.
There is no tablet full-screen — **#144**.

| What | Count | Where |
|---|---|---|
| Layout × context | 10 | `M3Carousel` — 5 layouts × mobile/tablet |
| Full-screen composition | 1 | `M3CarouselFullScreen` (#63) |
| Building blocks | 6 | General item + Multi-ratio 16:9 / 4:3 / 1:1 / 3:4 / 9:16 |

**Items are content, not variants.** `items` is an array of any length; the layout supplies a size
rhythm and content fills it. A carousel of thirty photos is one variant.

### Measured vs reconstructed — printed per layout by the proof

| Layout × context | Source | Rhythm |
|---|---|---|
| hero · mobile | **measured** (54490:25276) | 316 dominant + 56 sliver |
| multi-browse · mobile | **measured** (53912:27490) | 3 × 188 |
| uncontained · mobile | **measured** (54577:26035) | 316 each, trailing item clipped |
| multi-browse · tablet | **measured** (53912:27481) | 4 × 184 |
| uncontained · tablet | **measured** | 316 each |
| multi-aspect · both | **computed** (#145) | ratio × 204 |
| hero · tablet | **RECONSTRUCTED** (#61) | 504 dominant + 56 sliver |
| center-aligned hero · mobile | **RECONSTRUCTED** | 56 · 252 · 56 |
| center-aligned hero · tablet | **RECONSTRUCTED** (#61) | 56 · 440 · 56 |
| full-screen · mobile | **composition** (#63) | one item per page |

`CAROUSEL_RHYTHM[key].source` carries this at runtime, so nothing downstream has to trust a comment.

### Why the dominant item is computed, not flexed

`dominantWidth(frame, sliverCount)` = frame − 32 gutters − 8 × gaps − 56 × slivers. On mobile hero
that is **316 — exactly the general item block's own measured width.** The block is 316 wide *because*
that is the hero's dominant slot; the two numbers agreeing is the check that the arithmetic is right.

A free-growing flex item would look identical for two items and then break: items past the fold must
keep the dominant width while sitting off-screen. `repeat` names which slot extra items inherit —
the dominant one, never the trailing sliver, or a five-item hero would fit inside the frame and stop
being a carousel. The proof measures every row's `scrollWidth` and prints **scrolls ✓** per row.

### Rulings applied

- **#61** — the tablet hero and tablet center-aligned symbols are byte-identical to tablet
  multi-browse (600 × 220, 4 × 184). Not recorded as spec; reconstructed from the mobile hero at the
  600 dp breakpoint and tagged. The mobile center-aligned symbol has the same problem in a different
  form — three equal 56 dp slivers filling 216 of a 412 dp frame, no dominant item — so it is
  reconstructed too, and labelled.
- **#62** — one row height; the row is sized by its items.
- **#63** — full-screen is its own composition. It shares none of the row's mechanics (no gutters,
  no rhythm, no partial trailing item) and owns a dismissal affordance and page counter. Keeping it
  out of the `layout` union is what stops `layout="full-screen" context="tablet"` from compiling
  into something the design system does not define.
- **#145** — multi-aspect widths are `ratio × height`, not a transcribed ramp.

### Accessibility

`role="group"` + `aria-roledescription="carousel"` on the row, a real `list`/`listitem` structure so
items are reachable when scrolled, `scroll-snap-type: x mandatory` snapping to item starts, and a
required accessible name per item. Media is a real bitmap from the kit, never a redrawn placeholder.

### List item states — 24 / 24

`M3ListItem` also carries the file's own state set (nodes 59106:13184…13310): **Alignment** (middle /
top) × **State** (enabled · hovered · focused · pressed · dragged · disabled) × **Selected**. Proof:
`../../proof/list/liststate-*.html`.

- `alignment` is a real axis, not a consequence of the condition (#265).
- `selected` paints the **tertiary-container** fill with on-tertiary-container ink, and the state layer
  takes that ink at the state's opacity (#266 / #181). It is not an aria-only claim.
- `interactive` is explicit (#267): a row is operable because the list makes it so, not because it holds
  a checkbox. Omitted, it follows the old derivation so the 651 density rows are unchanged — **a
  composing list should pass it**.
- Dragged is 16% + elevation level 5, and an inset hairline in high contrast where shadows flatten (#88).

## Accordion — 2 / 2

`M3ListAccordion` — `Accordion=Collapsed` (59106:13317) / `Expanded` (13319). Proof:
`../../proof/list/accordion-*.html`.

- **The kit's Expanded contains no region** (#270): both symbols are 52 dp header rows differing only in a
  fill and the chevron swap. The disclosed region here is the library's contract for what
  `aria-expanded` points at — labelled as such, not claimed as measured.
- The expanded fill is the file's baked white bound to **`surface-container-lowest`** (#271), so it
  re-themes.
- The chevron is the kit's `keyboard_arrow_down`/`_up` at 20 dp in a 32 × 40 pill (#272) — not the 48 dp
  icon button; the 48 dp target is the header row.
- The header is a real `<button>`, so Enter and Space work with no extra handling.

**Queued:** `M3List`'s `expandable` type should delegate here rather than keeping its own disclosure
logic — one implementation, with the RC re-capture that follows.

## Swipe — 4 / 4

`M3ListSwipe` — Default (13322) · Initiate reveal (13324) · Swipe Action (13330) · Revealed (13327). Proof:
`../../proof/list/swipe-*.html`. Composes `M3ListItem` + `M3RevealElement`.

- **The row is pushed out of a clipped box, not resized** (#276): 280 + 148 laid out in a 280 dp
  `overflow: hidden` box with `justify-content: flex-end`. Shrinking the row to fit would reflow its content
  and lose the width the file measures.
- **Default has no rail** — that is the file's state, not an omission. When actions must always be reachable,
  use `revealed` (#274).
- Row fill is `surface-container-lowest` (#271); `trailing` / `trailingSupportingText` pass through, which is
  what makes the push legible once the row travels.

## Reveal element — 9 / 9

`M3RevealElement` — Actions (1|2|3) × Type (3), nodes 59106:13387…13410. Proof:
`../../proof/list/reveal-*.html`. Built before Swipe because Swipe composes it (#178).

- **The three types are gesture STAGES** (#273): 8 dp glyphless slivers → the committed action stretched to
  120 → every action at rest.
- **At-rest width follows the ACTION COUNT, not the role** (#275): 52 dp for a single action, 48 dp each once
  there are two or three, so the rail totals the file's measured 52 / 98 / 148. The rail is
  `width: fit-content` so that fixed width holds in a block parent.
- **The keyboard path is the revealed rail** (#274). Slivers have no target, so they are `aria-hidden`
  decoration; a swipable row must expose the rest-state rail to Tab without requiring the gesture.
- Element 01 is `primary`, 02 and 03 `secondary-container`; DOM order 03 → 02 → 01 so the primary action
  sits nearest the row's edge.
- `pinnedFocus` renders a focused body at rest for spec sheets — the rail has no state axis of its own.

## Status

| Step | Status |
|---|---|
| Code — 17 of 17 | **DONE** |
| Render proof — 4 modes | **DONE** — `library/proof/carousel/carousel-<mode>-{1-header,2-mobile,3-tablet,4-blocks}.png` |
| Zero-literal sweep | **DONE** — 44 authored files, 0 literals |
| Figma + Code Connect | **QUEUED** — `../../code-connect/M3Carousel.md` |

## Dialogs · 10 of 10

`M3Dialog.jsx`. **Target verified against the .fig first, and it changed: 10 in TWO sets (#210).**

| Set | Axis | Bodies | Status |
|---|---|---|---|
| Expressive (58108:87559–87588) | `Elevation`(high \| highest) × `Show icon` | **Basic only** — verified, no `ListBaseline` in the set | current |
| legacy (50723 / 52112) | `Icon=True\|False` × basic / list / scrollable | 6 | basic **deprecated**, list + scrollable **current** |

**Deprecation is per TYPE.** The Expressive set supersedes the Basic dialog only, so the legacy Basic
is `@deprecated → set="expressive"` (the #43 pattern). List and scrollable list have no Expressive
successor and are therefore current — blanket-deprecating the set would orphan two live types, #43 run
in reverse. Check A5 asserts exactly this; its canary marks a legacy LIST deprecated.

### Measured, exact

312 wide within 280–560, radius 28. Basic 280 with an icon / **240** without (content 192 / 152,
padding 24, gap 16). List and scrollable 434 over a 176 dp header and a 170 dp body — the scrollable's
list is **683** dp, so the overflow IS the variant. Divider block 17. Actions 88, two 85 dp buttons —
**48 tall legacy, 40 Expressive**.

### #211 — what V1 caught

With an icon the kit centres the **icon and headline** and leaves the **supporting text start-aligned**.
I had centred the whole content block, so the paragraph rendered ragged on both edges. Every property
check passed — G4 asserted the container's alignment, which was correct — and only the kit's own
rendering showed it. First use of the V1 gate (#209), first defect found by it.

### List item states — 24 / 24

`M3ListItem` also carries the file's own state set (nodes 59106:13184…13310): **Alignment** (middle /
top) × **State** (enabled · hovered · focused · pressed · dragged · disabled) × **Selected**. Proof:
`../../proof/list/liststate-*.html`.

- `alignment` is a real axis, not a consequence of the condition (#265).
- `selected` paints the **tertiary-container** fill with on-tertiary-container ink, and the state layer
  takes that ink at the state's opacity (#266 / #181). It is not an aria-only claim.
- `interactive` is explicit (#267): a row is operable because the list makes it so, not because it holds
  a checkbox. Omitted, it follows the old derivation so the 651 density rows are unchanged — **a
  composing list should pass it**.
- Dragged is 16% + elevation level 5, and an inset hairline in high contrast where shadows flatten (#88).

## Accordion — 2 / 2

`M3ListAccordion` — `Accordion=Collapsed` (59106:13317) / `Expanded` (13319). Proof:
`../../proof/list/accordion-*.html`.

- **The kit's Expanded contains no region** (#270): both symbols are 52 dp header rows differing only in a
  fill and the chevron swap. The disclosed region here is the library's contract for what
  `aria-expanded` points at — labelled as such, not claimed as measured.
- The expanded fill is the file's baked white bound to **`surface-container-lowest`** (#271), so it
  re-themes.
- The chevron is the kit's `keyboard_arrow_down`/`_up` at 20 dp in a 32 × 40 pill (#272) — not the 48 dp
  icon button; the 48 dp target is the header row.
- The header is a real `<button>`, so Enter and Space work with no extra handling.

**Queued:** `M3List`'s `expandable` type should delegate here rather than keeping its own disclosure
logic — one implementation, with the RC re-capture that follows.

## Swipe — 4 / 4

`M3ListSwipe` — Default (13322) · Initiate reveal (13324) · Swipe Action (13330) · Revealed (13327). Proof:
`../../proof/list/swipe-*.html`. Composes `M3ListItem` + `M3RevealElement`.

- **The row is pushed out of a clipped box, not resized** (#276): 280 + 148 laid out in a 280 dp
  `overflow: hidden` box with `justify-content: flex-end`. Shrinking the row to fit would reflow its content
  and lose the width the file measures.
- **Default has no rail** — that is the file's state, not an omission. When actions must always be reachable,
  use `revealed` (#274).
- Row fill is `surface-container-lowest` (#271); `trailing` / `trailingSupportingText` pass through, which is
  what makes the push legible once the row travels.

## Reveal element — 9 / 9

`M3RevealElement` — Actions (1|2|3) × Type (3), nodes 59106:13387…13410. Proof:
`../../proof/list/reveal-*.html`. Built before Swipe because Swipe composes it (#178).

- **The three types are gesture STAGES** (#273): 8 dp glyphless slivers → the committed action stretched to
  120 → every action at rest.
- **At-rest width follows the ACTION COUNT, not the role** (#275): 52 dp for a single action, 48 dp each once
  there are two or three, so the rail totals the file's measured 52 / 98 / 148. The rail is
  `width: fit-content` so that fixed width holds in a block parent.
- **The keyboard path is the revealed rail** (#274). Slivers have no target, so they are `aria-hidden`
  decoration; a swipable row must expose the rest-state rail to Tab without requiring the gesture.
- Element 01 is `primary`, 02 and 03 `secondary-container`; DOM order 03 → 02 → 01 so the primary action
  sits nearest the row's edge.
- `pinnedFocus` renders a focused body at rest for spec sheets — the rail has no state axis of its own.

## Status

| Step | Status |
|---|---|
| Code — 10 of 10 | **DONE** |
| Both audits + C1–C12 + I7/I8 + F1/F2 + G6–G9 + V1, four modes | **DONE** — 27/27 live · 12/12 sweeps · I7 27/27 · I8 27/27 |
| Focus trap exercised | **DONE** |
| Render proof | **DONE** — `../../proof/dialog/dialog-{light,dark,lighthc,darkhc}.png` |
| Figma + Code Connect | **QUEUED** — `../../code-connect/M3Dialog.md` |

## Dividers · 7 of 7

`M3Divider.jsx`. Kit nodes 51816:5860–5872 — seven separate SYMBOLS, not one set with axes.

### Measured — from the DRAWN LINE, never the container

| | full | inset | middle-inset | subhead |
|---|---|---|---|---|
| horizontal (frame 320) | **320** | **304** | **288** | **288** + 14 dp label |
| vertical (frame 120) | **120** | **104** | **88** | — |

1 dp on `outline-variant`. Subhead block 25 tall, padding 0 / 16.

### #213 — the padding lies, the line does not

`Horizontal/Inset`'s container is padded 16 on **both** sides, which would make it identical to
Middle-inset. Its drawn line is **304** — 16 off one end — against Middle-inset's 288, and the vertical
trio (120 / 104 / 88) confirms the trim pattern independently. Trusting the padding would have shipped
two variants as one component under two names. Check G2 asserts inset > middle-inset; its canary
shortens Inset to 288, which is exactly that collapse.

### Semantics, declared per variant

`role="separator"` + `aria-orientation` when the divider separates content — the default, and what a
divider is for. `role="presentation"` when it decorates inside a component that already conveys the
grouping (a dialog's rule above its actions); announcing a separator there is noise. The caller says
which via `decorative`. The subhead variant is **never** decorative: its label is the separator's
accessible name, and the visible text is `aria-hidden` so it is not read twice.

**F1 / F2 are N/A and declared so** — a divider is never interactive. G4 measures the rule's real
contrast against the surface in every mode rather than trusting the token (#60 / #147).

### List item states — 24 / 24

`M3ListItem` also carries the file's own state set (nodes 59106:13184…13310): **Alignment** (middle /
top) × **State** (enabled · hovered · focused · pressed · dragged · disabled) × **Selected**. Proof:
`../../proof/list/liststate-*.html`.

- `alignment` is a real axis, not a consequence of the condition (#265).
- `selected` paints the **tertiary-container** fill with on-tertiary-container ink, and the state layer
  takes that ink at the state's opacity (#266 / #181). It is not an aria-only claim.
- `interactive` is explicit (#267): a row is operable because the list makes it so, not because it holds
  a checkbox. Omitted, it follows the old derivation so the 651 density rows are unchanged — **a
  composing list should pass it**.
- Dragged is 16% + elevation level 5, and an inset hairline in high contrast where shadows flatten (#88).

## Accordion — 2 / 2

`M3ListAccordion` — `Accordion=Collapsed` (59106:13317) / `Expanded` (13319). Proof:
`../../proof/list/accordion-*.html`.

- **The kit's Expanded contains no region** (#270): both symbols are 52 dp header rows differing only in a
  fill and the chevron swap. The disclosed region here is the library's contract for what
  `aria-expanded` points at — labelled as such, not claimed as measured.
- The expanded fill is the file's baked white bound to **`surface-container-lowest`** (#271), so it
  re-themes.
- The chevron is the kit's `keyboard_arrow_down`/`_up` at 20 dp in a 32 × 40 pill (#272) — not the 48 dp
  icon button; the 48 dp target is the header row.
- The header is a real `<button>`, so Enter and Space work with no extra handling.

**Queued:** `M3List`'s `expandable` type should delegate here rather than keeping its own disclosure
logic — one implementation, with the RC re-capture that follows.

## Swipe — 4 / 4

`M3ListSwipe` — Default (13322) · Initiate reveal (13324) · Swipe Action (13330) · Revealed (13327). Proof:
`../../proof/list/swipe-*.html`. Composes `M3ListItem` + `M3RevealElement`.

- **The row is pushed out of a clipped box, not resized** (#276): 280 + 148 laid out in a 280 dp
  `overflow: hidden` box with `justify-content: flex-end`. Shrinking the row to fit would reflow its content
  and lose the width the file measures.
- **Default has no rail** — that is the file's state, not an omission. When actions must always be reachable,
  use `revealed` (#274).
- Row fill is `surface-container-lowest` (#271); `trailing` / `trailingSupportingText` pass through, which is
  what makes the push legible once the row travels.

## Reveal element — 9 / 9

`M3RevealElement` — Actions (1|2|3) × Type (3), nodes 59106:13387…13410. Proof:
`../../proof/list/reveal-*.html`. Built before Swipe because Swipe composes it (#178).

- **The three types are gesture STAGES** (#273): 8 dp glyphless slivers → the committed action stretched to
  120 → every action at rest.
- **At-rest width follows the ACTION COUNT, not the role** (#275): 52 dp for a single action, 48 dp each once
  there are two or three, so the rail totals the file's measured 52 / 98 / 148. The rail is
  `width: fit-content` so that fixed width holds in a block parent.
- **The keyboard path is the revealed rail** (#274). Slivers have no target, so they are `aria-hidden`
  decoration; a swipable row must expose the rest-state rail to Tab without requiring the gesture.
- Element 01 is `primary`, 02 and 03 `secondary-container`; DOM order 03 → 02 → 01 so the primary action
  sits nearest the row's edge.
- `pinnedFocus` renders a focused body at rest for spec sheets — the rail has no state axis of its own.

## Status

| Step | Status |
|---|---|
| Code — 7 of 7 | **DONE** |
| Both audits + C1–C12 + I7/I8 + G6–G9 + V1, four modes | **DONE** — 21/21 live · 12/12 sweeps · I7 21/21 · I8 21/21 |
| Render proof | **DONE** — `../../proof/divider/divider-{light,dark,lighthc,darkhc}.png` |
| Figma + Code Connect | **QUEUED** — `../../code-connect/M3Divider.md` |

## Avatars · 3 of 3

`M3Avatar.jsx`. Kit nodes 50731:13713 (Avatar) / 13717 (Monogram) / 13723 (Check).

### #219 — 3 components, 30 assets

`/Avatars` also holds `3D Avatars / 1…30` (52767:23916–23945): thirty SYMBOLs that differ only by which
photograph they contain. Those are sample **content**, copied beside the component as bitmaps and never
redrawn, never counted as variants. A portrait is data.

**`Check` is the SELECTED-STATE affordance, not an icon slot.** A general icon avatar would be an
addition beyond the kit; shipping an invention as the kit's is #178's class.

### Measured, exact

40 × 40, fully round. Monogram on `primary-container` with `on-primary-container` initials at 16 / 24.
Check on the same fill with a **24.208** dp mark in `on-primary` — the file's fraction, not rounded.

### Semantics — #34 made findable

| Style | Contract |
|---|---|
| avatar | a real `<img>` with `alt`. **Alt is content**: the component warns in development when it is missing |
| monogram | `role="img"` labelled with the **full name**, initials `aria-hidden` — "PP" read aloud is not a person |
| check | `aria-hidden` inside a row (the row's `aria-selected` already announces it); `standalone` opts into a real name |

F1 / F2 are **N/A and declared so** — an avatar is not focusable and the kit ships no hover, pressed or
disabled frame, which is also why #218's per-state requirement reduces to one resting frame per style.

### List item states — 24 / 24

`M3ListItem` also carries the file's own state set (nodes 59106:13184…13310): **Alignment** (middle /
top) × **State** (enabled · hovered · focused · pressed · dragged · disabled) × **Selected**. Proof:
`../../proof/list/liststate-*.html`.

- `alignment` is a real axis, not a consequence of the condition (#265).
- `selected` paints the **tertiary-container** fill with on-tertiary-container ink, and the state layer
  takes that ink at the state's opacity (#266 / #181). It is not an aria-only claim.
- `interactive` is explicit (#267): a row is operable because the list makes it so, not because it holds
  a checkbox. Omitted, it follows the old derivation so the 651 density rows are unchanged — **a
  composing list should pass it**.
- Dragged is 16% + elevation level 5, and an inset hairline in high contrast where shadows flatten (#88).

## Accordion — 2 / 2

`M3ListAccordion` — `Accordion=Collapsed` (59106:13317) / `Expanded` (13319). Proof:
`../../proof/list/accordion-*.html`.

- **The kit's Expanded contains no region** (#270): both symbols are 52 dp header rows differing only in a
  fill and the chevron swap. The disclosed region here is the library's contract for what
  `aria-expanded` points at — labelled as such, not claimed as measured.
- The expanded fill is the file's baked white bound to **`surface-container-lowest`** (#271), so it
  re-themes.
- The chevron is the kit's `keyboard_arrow_down`/`_up` at 20 dp in a 32 × 40 pill (#272) — not the 48 dp
  icon button; the 48 dp target is the header row.
- The header is a real `<button>`, so Enter and Space work with no extra handling.

**Queued:** `M3List`'s `expandable` type should delegate here rather than keeping its own disclosure
logic — one implementation, with the RC re-capture that follows.

## Swipe — 4 / 4

`M3ListSwipe` — Default (13322) · Initiate reveal (13324) · Swipe Action (13330) · Revealed (13327). Proof:
`../../proof/list/swipe-*.html`. Composes `M3ListItem` + `M3RevealElement`.

- **The row is pushed out of a clipped box, not resized** (#276): 280 + 148 laid out in a 280 dp
  `overflow: hidden` box with `justify-content: flex-end`. Shrinking the row to fit would reflow its content
  and lose the width the file measures.
- **Default has no rail** — that is the file's state, not an omission. When actions must always be reachable,
  use `revealed` (#274).
- Row fill is `surface-container-lowest` (#271); `trailing` / `trailingSupportingText` pass through, which is
  what makes the push legible once the row travels.

## Reveal element — 9 / 9

`M3RevealElement` — Actions (1|2|3) × Type (3), nodes 59106:13387…13410. Proof:
`../../proof/list/reveal-*.html`. Built before Swipe because Swipe composes it (#178).

- **The three types are gesture STAGES** (#273): 8 dp glyphless slivers → the committed action stretched to
  120 → every action at rest.
- **At-rest width follows the ACTION COUNT, not the role** (#275): 52 dp for a single action, 48 dp each once
  there are two or three, so the rail totals the file's measured 52 / 98 / 148. The rail is
  `width: fit-content` so that fixed width holds in a block parent.
- **The keyboard path is the revealed rail** (#274). Slivers have no target, so they are `aria-hidden`
  decoration; a swipable row must expose the rest-state rail to Tab without requiring the gesture.
- Element 01 is `primary`, 02 and 03 `secondary-container`; DOM order 03 → 02 → 01 so the primary action
  sits nearest the row's edge.
- `pinnedFocus` renders a focused body at rest for spec sheets — the rail has no state axis of its own.

## Status

| Step | Status |
|---|---|
| Code — 3 of 3 | **DONE** |
| Both audits + C1–C12 + I7/I8 + G6–G9 + V1-per-state, four modes | **DONE** — 20/20 live · 12/12 sweeps · I7 20/20 · I8 20/20 |
| Render proof | **DONE** — `../../proof/avatar/avatar-{light,dark,lighthc,darkhc}.png` |
| Figma + Code Connect | **QUEUED** — `../../code-connect/M3Avatar.md` |

## Lists — leaf 1a: list item, density 0 · 85 of 85

`M3ListItem.jsx`, driven by `m3-list-item-variants.js` — the enumeration read out of the .fig, node id
per row. **Never a cross-product (#223):** the seed said 238, the file holds 85, and the axes' full
product is 480. `Leading=None` carries every combination; `Image` and `Video` ship three bodies each,
`Trailing=Check Box` only. Those gaps are the design.

| Ruling | Applied |
|---|---|
| #87 | `minHeight`, never `height` — a hard height clips a wrapped 3-line row. G2 asserts no explicit height; G3 asserts 3-line rows are really taller. |
| #67 | The whole row is the target and owns the selection; the embedded control is a visual affordance. |
| #184 | …and therefore does **not** re-announce the same boolean (A3), nor stay focusable (#226 / A6). |
| #88 | Dragged is 16% AND elevation level 5 — never pressed's body. In high contrast it takes an inset hairline instead (#227), per the standing shadow rule. |
| #223 | E2/E3 map every rendered row to a real .fig node. |

`selectionOwner="control"` inverts #67 for rows holding several independent controls. It is not the
default, because two elements announcing one boolean is #184 wearing an accessibility costume.

**Not yet verified against a .fig frame:** the `image` (56) and `video` (100 × 56) leading slot sizes
follow M3's list ladder rather than a measurement — flagged rather than claimed (#178).

| Step | Status |
|---|---|
| Code — 85 of 85 | **DONE** |
| Both audits + registry, four modes | **DONE** — 27/27 · 12/12 sweeps · I7 27/27 · I8 27/27 |
| Render proof | **DONE** — `../../proof/list/list-{light,dark,lighthc,darkhc}.png` |
| Figma + Code Connect | **QUEUED** |

## Lists — container set · 12 / 12

`M3List.jsx`. .fig band 59106:13029…13164, Type (6) × Multi-line (2), enumerated (#223).
The container COMPOSES the built `M3ListItem` (#178) and owns only what a container owns: grouping,
segmentation, and the three interaction contracts.

| type | what the container adds |
|---|---|
| standard | rows in a column; the divider is the ROW's, drawn inside its box (#261) |
| segmented | gap 2, radius 16, each row filled — separation by gap and fill, not by rule |
| expandable | a disclosure button per row: `aria-expanded` + `aria-controls` over a labelled region |
| draggable | `aria-roledescription="sortable list item"`, a labelled focusable handle, Space to pick up and drop, ↑/↓ to move, Escape to cancel, and focus following the moved row |
| swipable ×2 | the reveal is pointer sugar — the same actions are real focusable buttons in a labelled group |

### The reason the interaction types exist is the reason they need keyboards

Expand, reorder and reveal are the whole point of these three types, and each is reachable without a
pointer. A gesture with no keyboard equivalent is not an interaction; it is a barrier. The proof board
renders that path rather than asserting it.

### Five findings

| # | What |
|---|---|
| #259 | the row pinned the kit's 360 dp frame as a WIDTH — a specimen read as a constraint, so every draggable row overflowed by exactly its 48 dp handle. Third instance after #58 and #54. Caught by G3. |
| #260 | `-webkit-line-clamp: 2` with `overflow: visible` — truncation and overflow at once, text crossing into the row below at any width narrower than the specimen. Found by looking; now check G4. |
| #261 | the container re-drew a divider the row already owns, adding 1 dp per row (56 → 57). #222 reintroduced one level up. |
| #262 | F2 resolved `#FEF7FF` as `[8, 4]` and fell back to black, which against white measures 21:1 — so the check passed hardest where it could see least. **Unmeasurable is not passing.** |
| #263 | the board's stub ignored the `bg` option the shared F2 canary supplies. Third board with this gap, so the stub contract is now written down. |

Three of the five were defects in my own work that the registry caught; two were found by looking at
the render, and both became checks.

### M3FocusRing, composed rather than remembered

`RingControl` wraps every affordance in this file, so no control here can be authored without a focus
ring — #224's structural fix applied at the point of use rather than left as a rule to recall.

### List item states — 24 / 24

`M3ListItem` also carries the file's own state set (nodes 59106:13184…13310): **Alignment** (middle /
top) × **State** (enabled · hovered · focused · pressed · dragged · disabled) × **Selected**. Proof:
`../../proof/list/liststate-*.html`.

- `alignment` is a real axis, not a consequence of the condition (#265).
- `selected` paints the **tertiary-container** fill with on-tertiary-container ink, and the state layer
  takes that ink at the state's opacity (#266 / #181). It is not an aria-only claim.
- `interactive` is explicit (#267): a row is operable because the list makes it so, not because it holds
  a checkbox. Omitted, it follows the old derivation so the 651 density rows are unchanged — **a
  composing list should pass it**.
- Dragged is 16% + elevation level 5, and an inset hairline in high contrast where shadows flatten (#88).

## Accordion — 2 / 2

`M3ListAccordion` — `Accordion=Collapsed` (59106:13317) / `Expanded` (13319). Proof:
`../../proof/list/accordion-*.html`.

- **The kit's Expanded contains no region** (#270): both symbols are 52 dp header rows differing only in a
  fill and the chevron swap. The disclosed region here is the library's contract for what
  `aria-expanded` points at — labelled as such, not claimed as measured.
- The expanded fill is the file's baked white bound to **`surface-container-lowest`** (#271), so it
  re-themes.
- The chevron is the kit's `keyboard_arrow_down`/`_up` at 20 dp in a 32 × 40 pill (#272) — not the 48 dp
  icon button; the 48 dp target is the header row.
- The header is a real `<button>`, so Enter and Space work with no extra handling.

**Queued:** `M3List`'s `expandable` type should delegate here rather than keeping its own disclosure
logic — one implementation, with the RC re-capture that follows.

## Swipe — 4 / 4

`M3ListSwipe` — Default (13322) · Initiate reveal (13324) · Swipe Action (13330) · Revealed (13327). Proof:
`../../proof/list/swipe-*.html`. Composes `M3ListItem` + `M3RevealElement`.

- **The row is pushed out of a clipped box, not resized** (#276): 280 + 148 laid out in a 280 dp
  `overflow: hidden` box with `justify-content: flex-end`. Shrinking the row to fit would reflow its content
  and lose the width the file measures.
- **Default has no rail** — that is the file's state, not an omission. When actions must always be reachable,
  use `revealed` (#274).
- Row fill is `surface-container-lowest` (#271); `trailing` / `trailingSupportingText` pass through, which is
  what makes the push legible once the row travels.

## Reveal element — 9 / 9

`M3RevealElement` — Actions (1|2|3) × Type (3), nodes 59106:13387…13410. Proof:
`../../proof/list/reveal-*.html`. Built before Swipe because Swipe composes it (#178).

- **The three types are gesture STAGES** (#273): 8 dp glyphless slivers → the committed action stretched to
  120 → every action at rest.
- **At-rest width follows the ACTION COUNT, not the role** (#275): 52 dp for a single action, 48 dp each once
  there are two or three, so the rail totals the file's measured 52 / 98 / 148. The rail is
  `width: fit-content` so that fixed width holds in a block parent.
- **The keyboard path is the revealed rail** (#274). Slivers have no target, so they are `aria-hidden`
  decoration; a swipable row must expose the rest-state rail to Tab without requiring the gesture.
- Element 01 is `primary`, 02 and 03 `secondary-container`; DOM order 03 → 02 → 01 so the primary action
  sits nearest the row's edge.
- `pinnedFocus` renders a focused body at rest for spec sheets — the rail has no state axis of its own.

## Status

| Step | Status |
|---|---|
| Code — 12 of 12 | **DONE** |
| Both audits + C1–C12 + I7/I8 + F1/F2 + G8, four modes | **DONE** — 26 checks, 26/26 discriminating, audit PASS ×4 |
| Real pixel captures | **DONE** — `proof/list/list-{light,dark,lighthc,darkhc}.png` |
| Zero-literal | **DONE** |
| Figma + Code Connect | **QUEUED** — `../../code-connect/M3List.md` |

## M3SideSheet + M3BottomSheet — PROVEN 2026-08-16 (Sheets family CLOSED)

Side sheets: Type Modal (r16, surface-container-low) / Standard (r0, surface, edge divider) ×
Show back; header 76 with back/close, headline 22/28; Save/Cancel actions row over a divider.
Bottom sheets: Modal (consumer scrim) / Standard (the file's level-3 shadow); 412 r28, 32×4
outline drag handle; LIVE drag + snap physics on the motion tokens (snapPoints as fractions of
expandedHeight, reduced-motion instant). Content = the kit's Layout Slot/Empty blocks via the
\`layout\` prop. Proof: \`../../proof/sheets/sheets-*.html\` + PNGs.

## M3SideSheet — STANDARD DRAWER extension, ruling #309 — PROVEN 2026-08-18

The kit ships the side sheet as static specimens. The drawer BEHAVIOUR is ours (labelled so, kept in
`SIDE_DRAWER_MEASURED` / `SIDE_DRAWER_BEHAVIOUR` so the kit's measured record stays pristine):
`presentation="inline"` (default) is byte-for-byte the kit specimen; `presentation="overlay"` is the
right-anchored drawer — modal (scrim, focus trap, Escape, focus restoration, `role="dialog"` +
`aria-modal`, host-granted background inertness via `inertTarget`) or standard/docked
(`role="complementary"`, no scrim, no trap). Anchor is LOGICAL (inline-end/start) so RTL mirrors,
per side-sheets.md. Header grows a subtitle + avatar slot; a tabs slot sits under it; `actions`
replaces the Save/Cancel pair. Every part is a composed library component — M3IconButton, M3Button,
M3Divider, M3Avatar, M3Tabs, M3TextField — none redrawn.

Proof: `../../proof/drawer/drawer-{light,dark,lighthc,darkhc}.html` + PNGs — 29/29 live checks
(E1/E2 · L1/L2/L3 · G1/G2 · A1/A2 · B1–B5 · M1), I7 29/29, I8 29/29, AUDIT PASS in all four modes.
B1–B5 are measured from real events (a real click opens it, a real Escape closes it) and published as
a receipt on the board, not asserted in prose.

## Menus (merged from menus/ — final IA run 2026-08-17; M3 files menus under Containment)

| component | kit set | variants | proof |
|---|---|---|---|
| `M3Menu` | 58966:3976…4078 | **6** (Theme × Groups 1/2/3) | `library/proof/menu/menu-{light,dark,lighthc,darkhc}.png` — 19/19 live · I7+I8 19/19, incl. live roving-focus keyboard proof |
| `M3MenuListItem` + `M3MenuList` | 54061:36964…37095 (+58729 focused) | **18** (item 5 states × 3 densities + 3 containers) — the OLDER density generation | `library/proof/menu/menulist-{light,dark,lighthc,darkhc}.png` — 20/20 live · I7+I8 20/20 |
| `M3MenuItem` | 58966:4101…4236 | **22** (Theme=Standard/Vibrant × State × Selected + Active) | `library/proof/menu/menuitem-{light,dark,lighthc,darkhc}.png` — 25/25 live · I7+I8 25/25, incl. the registry's first live pointer-physics proof |

Theme axis = surface roles (read from the file): standard → surface-container-low menu, on-surface
state layers; vibrant → tertiary-container menu, on-tertiary-container layers, selected fills
tertiary with on-tertiary content. Click/hover/press state layers ANIMATE on short2/standard easing
with a short1 press scale; reduced motion drops transitions, never states.

FAMILY CLOSED (2026-08-15): both generations proven — 46 primary symbols. The old slot blocks are the item’s prop vocabulary (enumerated, rendered on the boards; Phase C re-checks them individually).

