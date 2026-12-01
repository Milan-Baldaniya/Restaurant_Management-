# Enterprise M3 Design System

**A strict Google Material Design 3 (M3) UI library, centralised as the single source of truth for every
enterprise application we ship.** Stack: React 18 · TypeScript · **`@mui/material`** · `@emotion/react` ·
`@emotion/styled` · `@mui/icons-material` (Material Symbols). Every component in this system is a thin
wrapper over a real MUI component — no re-implementations, no second UI library, no bespoke forks. Spec baseline: M3 including M3 Expressive (2025),
seeded at the M3 **baseline purple** scheme — no brand seed has been applied yet.

The system is a *constraint* library, not a style library. Its job is to make it impossible to ship an
interface that drifts from M3: one theme, one set of tokens, one wrapper per component family, and an
exception register for anything that must deviate.

**Which tree to consume:** `library/src` (`M3<Name>` components) + `library/theme`, indexed by
`design-system.json` — that is the library. The root `components/`, `mui/`, `ui_kits/`, `showcase/`
trees are the host's own card/bundle surface (Ent* wrappers + materialized kit extraction): reference,
never the consumption target. Governance, contribution lifecycle, and versioning policy:
`design-system/docs/5-governance/governance.md`.

---

## Component coverage — 580 built of the kit's 813 families

The Figma kit models **813 component families**. This system builds **580** and deliberately does not build the other **233**. That is a policy, not a backlog, and this section is the standing answer to the automated coverage check.

**Census last run 2026-08-17 (580); Phase B CLOSED 2026-08-17 — every family of the documented IA is now built and proven in the token-strict `library/src/` (81 components, indexed in `design-system.json`).** The built number rises as `library/` grows — Phase B adds token-strict components that each collapse many kit permutation sets into one prop-driven component (250 button variants landed as **one** component, 200 toggle variants as one), so the *capability* grows faster than the *count*.

**Every distinct component family is built** — all 24 families of the documented IA, including the four Phase 0 first recorded as missing or unexported (Divider, Radio button, Tooltip, Avatar; each existed in the file under a different name). Nothing a designer or engineer would name when asked *"what components does M3 have?"* is absent.

**The 233 unbuilt families are per-variant permutation sets** — the kit models each *size × emphasis × selection × state* combination as its own Figma component set:

- `.Building Blocks/Icon button - togglable/{XSmall…XLarge}/{Standard,Outline,Tonal,Primary}/{Selected,Unselected}` — **80 sets**
- `.Building Blocks/Label Buttons - Togglable/{5 sizes}/{4 emphases}/{Selected,Unselected}` — **40 sets**
- `.Building Blocks/App bar/Content/{Avatar,Text Small,Text Medium,Text Large}` — **4 sets**
- `.Building Blocks/Button group/elements - {S,M,L,XL}` — **4 sets**

These are the *variant axes of components already built*: `IconButtonTogglable` already renders all 80 of those permutations. Registering each as its own file would add ~500 files and several megabytes for zero capability, in a tree where `TextField.jsx` is already 645 KB — and would make the component list unreadable for the humans who choose from it. A design system's component list should answer "what can I use?", not enumerate a cross-product.

**Consequence, stated plainly:** the automated coverage number will never reach 813 under this policy, and that is the intended outcome. If the goal changes to matching the count rather than the capability, the work is mechanical — materialize the full family list in batches — and `design-system/SKIPPED-FAMILIES.md` is the standing record of why it was not done, along with the two known fidelity gaps (18 3D-avatar bitmaps over the asset budget; kit extractions bake geometry as literals and so don't re-theme with the shape scale).

**The token-strict `library/src/` rebuild is COMPLETE (2026-08-17)** — including `M3NavigationRail` and `M3NavigationRailExpanded` with `M3RailItem` / `M3RailItemHorizontal` — nothing of the documented IA remains unbuilt there; what follows is the historical note. Families still to build there — Loading & progress (indicator done; the progress indicators next), Menus, Navigation, Search, Sheets, Sliders, Snackbar, Tabs, Text fields, Toolbars, Tooltips — are tracked with counts and run order in `library/LEDGER.md`, and they are *rebuilds of families the kit-materialized `components/m3/` tree already covers*, not gaps in what a consumer can use today. Their variant depth follows `library/VARIANT-POLICY.md` (VS): enumerate the whole set from the file, support every variant in code, render a covering slice — except loading, animation, motion, graphics and physics, which are never sliced.

---

### `components/m3-blocks/` (37)

The kit's reusable sub-parts, in three groups: the **button permutation sets** (115 leaf families requested → 16 components; the extractor resolves each leaf to its parent set and exposes size/emphasis/selection as props — `BuildingBlocksIconButtonTogglable` alone covers all 40 togglable icon-button leaves), the **building blocks the page-by-page walk found missing** (clock faces, progress-indicator parts, thumbnails, monogram, menu labels, slider stops), and the **list blocks** (state-layer 3–5, accordion, reveal element). Shared icons and glyphs import from `../m3/` rather than being duplicated here.

`BuildingBlocksClockFace12` · `BuildingBlocksClockFace24` · `BuildingBlocksHeadline` · `BuildingBlocksIconButtonLarge` · `BuildingBlocksIconButtonMedium` · `BuildingBlocksIconButtonSmall` · `BuildingBlocksIconButtonTogglable` · `BuildingBlocksIconButtonXLarge` · `BuildingBlocksIconButtonXSmall` · `BuildingBlocksImageThumbnail` · `BuildingBlocksInactiveTrackLeft` · `BuildingBlocksLabelBasic` · `BuildingBlocksLabelButtonsLarge` · `BuildingBlocksLabelButtonsMedium` · `BuildingBlocksLabelButtonsSmall` · `BuildingBlocksLabelButtonsTogglable` · `BuildingBlocksLabelButtonsXLarge` · `BuildingBlocksLabelButtonsXSmall` · `BuildingBlocksLabelVibrant` · `BuildingBlocksLargeOutline` · `BuildingBlocksLargeTonal` · `BuildingBlocksMediumOutline` · `BuildingBlocksMediumTonal` · `BuildingBlocksMonogram` · `BuildingBlocksProgressIndicatorWidth` · `BuildingBlocksProgressIndicatorWidth4` · `BuildingBlocksRevealElement` · `BuildingBlocksStateLayer3` · `BuildingBlocksStateLayer4` · `BuildingBlocksStateLayer5` · `BuildingBlocksStops` · `BuildingBlocksTrackDot` · `BuildingBlocksTrackStop` · `BuildingBlocksVideoThumbnail` · `Header` · `ListItemAccordion` · `SchematicGroup` · `TonalPalettes`

---

## Sources this system was built from

| Source | What it gave us | Access note |
|---|---|---|
| `Design System Guide/` (attached local codebase) | `DESIGN.md` v1.1.0 — the 2,815-line source-of-truth spec: foundations, styles, and all 25 component families with specs / guidelines / a11y / MUI mapping tables | Copied verbatim into `reference/` |
| `Design System Guide/m3-tokens.css`, `color.json`, `typography.json`, `shape.json`, `state.json`, `tokens.ts` | Live variable extraction from the Figma kit: 49 colour roles × 4 modes, 15 type styles, 10 corner radii, 6 state opacities | Copied into `tokens/` and `reference/` |
| `Design System Guide/COMPONENT-INVENTORY.md` | The kit's component inventory — 12 of 24 component pages, with variant counts and axes per set | Copied into `reference/` |
| `Design System Guide/DESIGN-MD-CORRECTIONS.md` | Measured corrections where the kit and the doc disagreed (the kit wins) | Copied into `reference/` |
| Figma: **Material 3 Design Kit (Community) — Copy**, file key `E40qIqldNMSzgBiIV8uSvF`<br>`https://www.figma.com/design/E40qIqldNMSzgBiIV8uSvF/Material-3-Design-Kit--Community---Copy-?node-id=11-1833` | The kit itself: 32 modes on the M3 variable collection, 727 paint styles, 24 component pages | **Not read directly in this build** — no Figma connector was available in the session. Every value here comes from the extraction files above, which were themselves generated from this exact file. See "Open gaps". |

**No brand assets were provided** — no logo, no wordmark, no imagery, no icon set of our own. Per the
rules of this project nothing was invented: wherever a mark would go, the system renders the words
**Enterprise M3** in the plain face (see `thumbnail.html`). Supply a logo and it will replace that.

---

## CONTENT FUNDAMENTALS

**Voice** (constant): competent, calm, precise. *"We are the tool a professional relies on, not a
personality they have to manage."* **Tone** (variable): neutral for routine tasks, direct and specific
for errors, brief and factual for confirmations, encouraging only in onboarding and empty states.

Three tests before any string ships: **True** (does it describe what the system actually does?),
**Useful** (does it help the person take the next action?), **Terse** (can a word be removed without
losing meaning? Remove it).

### Casing, person, punctuation

- **Sentence case for everything** — buttons, headings, labels, menu items, dialog titles, table headers.
  No ALL CAPS for meaning; `text-transform: uppercase` is removed from the theme.
- **Second person for instructions**, first person plural only in system-authored explanations.
  Active voice. Never "You entered…" in an error — no blame.
- Full sentences take periods; labels, buttons, headings and single-sentence tooltips do not; helper text
  and error text do.
- Serial comma: yes (`red, green, and blue`). Em dash unspaced for asides; en dash for ranges (`3–5 days`).
  Ellipsis is the `…` character, used for truncation and for menu items that open further input (`Export…`).
- **Exclamation marks: never.** No "&" in prose. No "and/or". Numerals always (`3 items`), except to begin a sentence.
- Ranges read `1–10 of 240`. Times, dates, numbers and currency are locale-formatted via `Intl`, never hand-formatted.

### Copy patterns, with the system's own examples

| Element | Rule | Example |
|---|---|---|
| Button | A verb matching the outcome. Never `OK`, `Yes/No`, `Submit` | `Save changes` · `Delete invoice` · `Send` |
| Destructive confirmation | Front-load the meaning and the count | `Delete 3 invoices` — not "Are you sure you want to proceed?" |
| Error | State the problem, then the fix | `Enter an email address that includes an @.` No "Oops", no apology |
| Empty state | Say what belongs here, then the action | `No invoices yet. Create your first invoice.` |
| Snackbar | Name the object and what happened | `Invoice 4821 archived` — never "Success!" |
| Label | A noun | `Email address` · `Due date` |
| Placeholder | An example, never a label, never the only format hint | `PO-0000` |
| Loading | Only label a wait longer than ~1 s, and say what is loading | `Importing invoices` |

**Character budgets:** button ≤ 20 · snackbar ≤ 60 · tooltip ≤ 60 · dialog title ≤ 40 · helper text ≤ 90.

### Reserved words (fixed meanings across all products)

**Archive** hidden but recoverable · **Delete** permanent · **Remove** unlink, the object survives ·
**Disable** exists but inactive · **Draft** not visible to others · **Publish** visible to others.

Preferred: Select (not click/tap/press) · Save (not Submit) · Sign in / Sign out (not Login as a verb) ·
Settings (not Preferences/config) · Add (not Create, which is reserved for producing a new entity) ·
Try again (not Retry request) · Can't (not cannot).

Banned in enterprise copy: "simply", "just", "easy", "obviously" — they blame the reader when things go
wrong. "Please" only for interruptions we caused. Use the customer's vocabulary: **Workspace**, not
"tenant"; **Team member**, not "principal".

### Emoji and internationalisation

**Emoji are never used.** No idioms, sports metaphors, or culture-dependent humour — every string is
written to be translated and to be read by someone whose first language is not English. Full sentences
only (fragments don't survive translation); ICU MessageFormat plurals, never s-appending; allow +30–50%
width expansion for German/Finnish/Russian and +100% for short labels; never embed text in an image.

**The vibe:** a calm, dense, competent instrument. Users spend six-plus hours a day in these tools, so
efficiency *is* accessibility — keyboard-first operation, stable focus order, low-fatigue contrast.
Nothing decorative earns its place.

---

## VISUAL FOUNDATIONS

### Colour

Role-based, never hue-based: components reference `primary`, `surface-container-high`,
`on-surface-variant` — never a hex. Roles map to tones; tones are generated from five key colours
derived from one seed in HCT space. Scheme variant: **`tonalSpot`** for product UI, `content` only for
user-generated theming surfaces.

Current seed is the M3 baseline: `primary #6750A4` (P40) with `on-primary #FFFFFF`,
`primary-container #EADDFF`, `on-primary-container #4F378A` (**tone 30, not 10** — the 2024 scheme
revision, measured in the kit). Surfaces run `#FEF7FF` (surface) through the five-step container ladder
`#FFFFFF → #F7F2FA → #F3EDF7 → #ECE6F0 → #E6E0E9`. Dark inverts to `primary #D0BCFF` on
`surface #141218`. Four schemes ship: light, light-high-contrast, dark, dark-high-contrast.

Emphasis ladder when choosing a colour for a new element:
`primary` (one per screen region) → `primary-container` / `secondary` → `surface-container-high` /
`secondary-container` → `surface-container-low` / `outline` → `outline-variant` / `on-surface-variant`.

Deprecated and never imported: `background` / `on-background` (identical to `surface`) and
`surface-tint` (identical to `primary`, an M2-era elevation overlay).

**Extended roles are ours, not M3's:** `success`, `warning`, `info` (+ `on-` and `container` pairs) and
a fixed `chart-1…8` categorical ramp at 3:1 adjacent contrast. Status is **always icon + text + colour**,
never colour alone.

### Type

Five roles × three sizes = 15 styles, and **no size exists outside the scale**. Display 57/45/36 ·
headline 32/28/24 · title 22/16/14 · body 16/14/12 · label 14/12/11 px. Weight 400 except title/label
at 500. Tracking is real and specified (`display-large −0.25px`, `body-large 0.5px`, `label-medium 0.5px`).
Emphasized variants raise weight one step — 400 → 500, 500 → **600** (the kit's "Bold" token resolves to
SemiBold, not 700).

Faces: **Roboto Flex** (variable) for all UI text · **Roboto Serif** for display/headline where editorial
emphasis is required · **Roboto Mono** for code, IDs and monospace data columns. All sizes authored in
`rem`; `tabular-nums` in every table, currency and metric; `font-synthesis: none`; max line length 72ch;
no letter-spacing overrides; **11 px is the absolute floor**.

### Spacing and layout

Base grid **4 dp**; every dimension is a multiple of 4, and spacing between related elements is a multiple
of 8 where possible (4 and 12 are reserved for tight intra-component spacing). Scale:
4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48 · 56 · 64 · 80 · 96.

Columns 4 / 8 / 12 by window size class. Margins and gutters 16 dp compact, 24 dp medium and above.
Fixed pane 360 dp, pane spacing 24 dp, max reading width 1440 dp centred (full-bleed permitted for data
tables and canvases). No negative margins, no magic numbers, no `<br>` for spacing; vertical spacing
between sections is owned by the container, never the last child.

**Fixed layout elements:** the top app bar is sticky and never scrolls away in expanded windows; the body
region owns scrolling and chrome does not; exactly one primary navigation surface per size class
(bar → rail → drawer); at most one FAB per screen, bottom-end, 16 dp from the edges.

### Backgrounds and imagery

**No background images, no full-bleed photography, no repeating patterns or textures, no illustrations,
and no decorative gradients.** Surfaces are flat colour from the surface-container ladder — that ladder
*is* the background system, and grouping is done with container colour rather than borders or shadows.
Gradients are permitted only as decorative overlays carrying no information and only where they pass
contrast against the text above them. Product imagery, where it exists at all, is user content inside a
card's media slot (full-bleed to the card edges, top corners inheriting the radius, 16:9 default) — the
system supplies no imagery of its own, so it has no imagery colour temperature to describe.

### Elevation, shadows and borders

Six levels, and **container colour is the primary signal, shadow the secondary** — dark mode relies on
colour because shadows are nearly invisible there. Level 1 `0 1px 2px 0 rgb(0 0 0/.30), 0 1px 3px 1px
rgb(0 0 0/.15)` through level 5. Rules: elevation is for **transient** surfaces (menus, dialogs, sheets,
dragged items); persistent layout regions are separated by colour; never above level 3 unless something
is being dragged; only one elevated overlay layer at a time; **never a shadow and a border on the same
edge**; in high-contrast mode shadows are replaced by a 1 dp `outline` border. There is no inner-shadow
system. The z-index ladder is fixed and centrally owned (sticky 10 → app bar 100 → FAB 300 → scrim 1000
→ dialog 1200 → menu 1300 → snackbar 1400 → tooltip 1500).

Borders: 1 dp only. `outline` for control boundaries and text-field outlines that must be seen at 3:1;
`outline-variant` for decorative dividers at ≥1.5:1 — never to convey a boundary that matters.

### Corner radii and cards

Ten steps: 0 · 4 · 8 · 12 · 16 · 20 · 28 · 32 · 48 · full (**1000 dp** in the kit, not 9999). Larger
surfaces take larger radii so corner weight stays constant; nested corners are concentric
(inner radius = outer − padding). Full-round means "actionable and self-contained" — buttons, chips,
FABs, switches, sliders, nav indicators, badges.

**Cards** are corner-medium (12 dp) with 16 dp padding and a 280 dp minimum grid width, in three
variants by separation method: **elevated** (`surface-container-low` + level 1), **filled**
(`surface-container-highest`, no shadow), **outlined** (`surface` + 1 dp `outline-variant`). Outlined is
the default in dense grids. Never nest cards, never mix variants in one grid, never rely on hover
elevation as the only clickability affordance.

### Interaction: hover, focus, press, drag, disabled

State layers are a translucent overlay of the component's **own content colour**, clipped to its shape,
composited at runtime with `currentColor` so it survives theme changes:

| State | Treatment |
|---|---|
| Hover | 8% state layer; elevated components +1 elevation |
| Focus | 10% state layer **plus** a 3 dp `secondary` outline at 2 dp offset — `outline`, never `box-shadow` alone |
| Pressed | 10% state layer + ripple from the pointer (centre for keyboard); elevation returns to resting |
| Dragged | 16% state layer + elevation level 4 |
| Disabled | content 38%, container fill 12%, no state layer, no elevation change, not focusable |
| Selected | container colour change per component **plus** a check indicator and/or shape morph |

Layers never stack additively — precedence is `disabled > pressed > focused > hovered > enabled`. Press
never shrinks the element; expressive buttons may momentarily *reduce corner radius* instead. Selection
is never colour alone: container fill + shape + a check indicator, or the icon fill axis 0 → 1.

### Motion

Duration ladder 50 → 1000 ms in named steps (`short1–4`, `medium1–4`, `long1–4`, `extra-long1–4`).
Easing: `standard cubic-bezier(0.2, 0, 0, 1)` for in-screen movement, `standard-accelerate` for exits,
`standard-decelerate` for enters, and the **emphasized** family
(`emphasized-decelerate cubic-bezier(0.05, 0.7, 0.1, 1)`, `emphasized-accelerate cubic-bezier(0.3, 0, 0.8, 0.15)`)
for large attention-carrying transitions. M3 Expressive springs are adopted for state transitions and
container transforms (spatial: damping 0.9, stiffness 1400/700/300; effects: damping 1.0, never overshoot).

Rules: enters decelerate and run longer; exits accelerate at ~70% of the enter duration; distance drives
duration; **animate only `transform` and `opacity`** — never width/height/top/left; fade in over the last
50% of a movement and out over the first 50%; nothing blocking interaction exceeds 600 ms. Four transition
patterns only: container transform (500 ms emphasized), shared axis (400 ms standard), fade through, fade.
No bounces. Stagger at most 8 list items, 20 ms apart, never in virtualized lists. Under
`prefers-reduced-motion` all movement collapses to a 1 ms cross-fade, but **state-layer opacity changes
stay** — they carry information.

### Transparency and blur

Used sparingly and only where M3 defines it: state layers (8–16%), the modal **scrim** (`scrim` at 32%),
disabled content (38% / 12%), the bottom-sheet drag handle (`on-surface-variant` at 40%). **No backdrop
blur, no frosted glass, no translucent chrome** — opacity on a colour role is explicitly forbidden as a
way of making a "lighter" version; use the container role or a different tone instead.

### Protection

Text over imagery always gets a scrim, never a drop shadow, never outlined text. Truncation is CSS
`text-overflow` at the *end* of the string (middles only for paths and IDs), with the full value available
in a tooltip on hover **and** focus and in the accessible name. A two-line clamp is preferred over a
single-line ellipsis for descriptive text. Never truncate: error messages, form labels, legal text,
currency amounts, dates, or a row's primary identifier.

---

## ICONOGRAPHY

**Family: Material Symbols (variable font), Rounded style, system-wide — one style, no exceptions.**
Legacy Material Icons are not used. Default axes: weight 400, grade 0, optical size 24, fill 0.

- **Delivery.** The attached sources contain **no icon binaries, sprites or SVGs** — the extraction notes
  say Material Symbols "is better sourced from Google Fonts directly than from the kit". So the icon font
  is loaded from the Google Fonts CDN in `tokens/fonts.css` (variable axes `FILL`, `wght`, `GRAD`, `opsz`),
  exposed as the `.material-symbols-rounded` class and wrapped by the `EntIcon` component. In production
  it is `@mui/icons-material` (the `*Rounded` exports). **This is the kit's own family, not a substitution**
  — but it is a CDN link rather than self-hosted binaries; see "Open gaps".
- **Sizes:** 20 dp dense/inline · **24 dp default** · 40 dp feature · 48 dp empty states. The optical-size
  axis always matches the rendered size. Touch target is 48×48 dp regardless of icon size.
- **The fill axis carries selection.** Unselected `FILL 0`, selected/active `FILL 1`. This is the mandatory
  non-colour cue on navigation items, tabs and toggle icon buttons.
- **Colour:** `on-surface-variant` inactive · `on-surface` active · `primary` accent · `error` errors ·
  the paired `on-` role inside filled components. Icons meet 3:1 non-text contrast against their container.
- **No SVGs are hand-drawn in this system.** Custom icons are authored only where Material Symbols has no
  equivalent, and then to the family's own construction: 24×24 grid with a 20×20 live area, 2 dp stroke,
  2 dp exterior / 1 dp interior radius, rounded caps, flat single colour, exported as
  `viewBox="0 -960 960 960"` with `fill="currentColor"`, named `snake_case` after the object not the action
  (`calendar_month`, not `pick_date`). Each is registered with keywords, a `flipInRtl` flag and a review date.
- **Emoji: never.** **Unicode characters as icons: never** — except the `…` ellipsis in text and `⌘`-style
  key glyphs in menu shortcut slots, which are typography, not iconography.
- One meaning per icon system-wide; an icon never means two things in two products. Icons are never
  icon-only for a primary or destructive action outside universally understood controls (close, back, more,
  search), always carry `aria-label` + a tooltip with the same words, pair with text at an 8 dp gap
  (icon first, mirrored in RTL), and are never the only carrier of status. Animation is limited to
  chevron rotation (180°, `short4`), the loading spinner, and fill-axis transitions on selection.

Glyphs this system leans on: `home receipt_long payments group settings search filter_list more_vert
notifications delete download add close check arrow_back chevron_left chevron_right arrow_drop_down
error history event edit content_copy keyboard archive help sort check_box draft drive_file_move`.

---

## Index

### Root

| File | What it is |
|---|---|
| `readme.md` | This file — context, content fundamentals, visual foundations, iconography, index |
| `SKILL.md` | Agent Skills front-matter so this folder works as a Claude Code skill |
| `styles.css` | The only stylesheet consumers link. `@import` lines only |
| `thumbnail.html` | Homepage tile — the wordmark, since no logo was supplied |

### `tokens/` — everything `styles.css` imports

`fonts.css` (Roboto Flex / Serif / Mono + Material Symbols Rounded) · `colors.css` (49 roles × 4 schemes,
plus our extended semantics and chart ramp) · `typography.css` (15 styles + `.md-*` utility classes) ·
`shape.css` · `spacing.css` (spacing, breakpoints, layout) · `elevation.css` (6 levels + z-index ladder) ·
`motion.css` (easings, durations, springs, reduced-motion) · `state.css` (opacities + the `.md-state-layer`
mechanism) · `base.css` (reset, link colours, truncation and tabular helpers).

### `mui/` — the component runtime

`mui-m3-theme.js` builds the canonical M3 theme with MUI's own `experimental_extendTheme` and exposes
`window.EntM3Theme` (light + dark) and `window.EntM3ThemeHighContrast` (the generated HC pair — MUI v5's
`extendTheme` accepts only `light`/`dark` scheme keys, so the pair ships as a second theme object).
This is Layer 1: the only browser file where a hex value appears.

Page load order is fixed: React → ReactDOM → `@mui/material` UMD → `mui/mui-m3-theme.js` → `_ds_bundle.js`.

### `templates/npm-package/` — the production npm package

What `npm install @mui/material @emotion/react @emotion/styled @mui/icons-material react react-dom`
produces: real TypeScript, real MUI imports, `src/theme/theme.ts` (the same theme), `src/theme/types.ts`
(it lives under `templates/` because that is the one tree this project's in-browser compiler does not
compile — its real `@mui/material` imports and its `Ent*` names would otherwise collide with the browser
twins)
(module augmentation for the M3 typescale variants, the `tertiary`/`success`/`warning`/`info` palette
roles, the `m3` surface roles and the M3 window size classes) and `src/components/<Name>/`. See its README.

### `components/` — 46 exports across 9 groups

Every component is a thin wrapper over a real `@mui/material` component — MUI is the only component
runtime (R2). Wrappers that MUI attaches a ref to (`EntIcon`, `EntButton`, `EntIconButton`, `EntFab`,
`EntExtendedFab`, `EntChip`, `EntCard`, `EntDivider`) forward that ref to their MUI root, per
Appendix E — so they work as `Tooltip` children, `ButtonGroup` members and `Badge` anchors. Each directory holds `<Name>.jsx`, `<Name>.d.ts` (which names its MUI base),
`<Name>.prompt.md` and one `@dsCard` HTML.

| Group | Components |
|---|---|
| `theme/` | `EntThemeProvider` · `useEntTheme` |
| `icon/` | `EntIcon` |
| `actions/` | `EntButton` · `EntIconButton` · `EntFab` · `EntExtendedFab` · `EntFabMenu` · `EntSegmentedButtons` · `EntSplitButton` · `EntButtonGroup` |
| `selection/` | `EntCheckbox` · `EntRadio` · `EntRadioGroup` · `EntSwitch` · `EntSlider` · `EntChip` · `EntChipGroup` |
| `inputs/` | `EntTextField` · `EntSearch` · `EntMenu` · `EntDatePicker` · `EntTimePicker` |
| `containment/` | `EntCard` · `EntCardHeader` · `EntCardActions` · `EntDialog` · `EntDivider` · `EntSideSheet` · `EntBottomSheet` · `EntCarousel` |
| `navigation/` | `EntAppBar` · `EntBottomAppBar` · `EntNavigationRail` · `EntNavigationBar` · `EntNavigationDrawer` · `EntTabs` · `EntTabPanel` · `EntToolbar` · `EntBadge` |
| `lists/` | `EntList` · `EntListItem` · `EntListSubheader` |
| `communication/` | `EntSnackbar` · `EntTooltip` · `EntProgress` · `EntLoadingIndicator` |
| `layouts/` | `EntGrid` · `EntGridItem` · `EntAdaptiveNavigation` · `EntScaffold` · `EntDashboardLayout` · `EntFormLayout` |

This covers every component family in `DESIGN.md` §3 (the 25-family inventory) and every family in the
extracted Figma inventory, **except** the deliberate exclusions and gaps listed below.


### `components/m3/` — 55 components materialized from the Figma kit

Extracted directly from `Material 3 Design Kit (Community).fig` (batch 1 of the full import; route (b) — bulk materialize, then document). These are raw kit extractions, **not** `Ent*` wrappers: they carry the file's exact geometry and bound tokens, and they coexist with the MUI-backed wrappers above rather than replacing them.

**Buttons** — `Button` · `ButtonText` · `ButtonElevated` · `ButtonOutline` · `ButtonTonal` · `ToggleButton` · `Button3`

**Icon buttons** — `IconButton` · `IconButtonStandard` · `IconButtonOutline` · `IconButtonTonal` · `IconButtonTogglable` · `IconButtonTogglableOutline` · `IconButtonTogglableTonal`

**Split & groups** — `SplitButton` · `SegmentedButton` · `ConnectedButtonGroup` · `StandardButtonGroup`

**FABs** — `FAB` · `ExtendedFAB` · `FABMenu`

**Selection** — `Checkboxes` · `Switch` · `Badges`

**Building blocks & icons** — `BuildingBlocksButtonGroupConnected` · `BuildingBlocksButtonGroupConnected2` · `BuildingBlocksButtonGroupConnected3` · `BuildingBlocksButtonGroupConnected4` · `BuildingBlocksButtonGroupConnected5` · `BuildingBlocksButtonGroupElements` · `BuildingBlocksButtonGroupElements2` · `BuildingBlocksButtonGroupElements3` · `BuildingBlocksButtonGroupElements4` · `BuildingBlocksButtonGroupElements5` · `BuildingBlocksButtonSegmentEnd` · `BuildingBlocksButtonSegmentMiddle` · `BuildingBlocksButtonSegmentStart` · `BuildingBlocksFABMenuPrimary` · `BuildingBlocksFABMenuPrimary2` · `BuildingBlocksFABMenuSecondary` · `BuildingBlocksFABMenuSecondary2` · `BuildingBlocksFABMenuTertiary` · `BuildingBlocksFABMenuTertiary2` · `CheckIndeterminateSmall` · `CheckSmall` · `FocusIndicator` · `Icons02` · `IconsAdd24px` · `IconsCheck24px` · `IconsClose24px` · `IconsModeEdit24px` · `KeyboardArrowDown` · `KeyboardArrowUp` · `Stars` · `StarsFilled`

Nested dependencies (building blocks, icons, focus indicators) are materialized alongside the families that use them, which is why the count exceeds the 20 families requested.


### `components/m3/` — toggle-generation additions (Phase B leaf 2a)

Materialized to read their measured colour roles from the file rather than assume them, while building
`M3ToggleButton`: `ToggleButtonTonal` · `ToggleButtonElevated` · `ToggleButtonOutline`. With the
existing `ToggleButton` (filled) these are the kit's four toggle generations, 100 variants each.

### `components/m3/` — batch 2 additions

Re-materialized as `esm` pairs after the bundle format proved invisible to the compiler (it registers `<Name>.jsx` + `<Name>.d.ts` only). Batch 2 adds:

**Cards** — `StackedCard` · `HorizontalCard`

**Carousel** — `Carousel` · `BuildingBlocksGeneralItem` · `BuildingBlocksMultiRatioItems` · `BuildingBlocksMultiRatioItems2` · `BuildingBlocksMultiRatioItems3` · `BuildingBlocksMultiRatioItems4` · `BuildingBlocksMultiRatioItems5`

**Dialogs** — `BasicDialog` · `ListDialog` · `ScrollableListDialog` · `Scrim`

**Sheets** — `BottomSheet` · `SideSheet` · `BuildingBlocksBottomSheetsContent` · `BuildingBlocksSideSheetsContent`

**Lists** — `List` · `ListItem` · `BuildingBlocksLeadingElement5` · `BuildingBlocksTrailingElement5` · `BuildingBlocksContent4` · `BuildingBlocksStateLayer1`

**Dividers (named by geometry in the .fig)** — `HorizontalFullWidth` · `VerticalFullWidth` · `HorizontalMiddleInset`

**Radio & selection** — `RadioButtons` · `RadioButtonChecked` · `RadioButtonUnchecked` · `Switch2`

**Avatars & content** — `GenericAvatar` · `BuildingBlocksAppBarContent4` · `SharedBuildingBlocksSlotComponent` · `MobileCheck`

**Naming correction:** the kit has no component called "Divider" — it ships dividers as `Horizontal/Full-width`, `Vertical/Full-width` and `Horizontal/Middle-inset`. Radio button and Avatar resolve as `RadioButtons` and `GenericAvatar`. Tooltip remains unresolved.

## Component index — `components/m3/` (all 201)

Every component materialized from `Material 3 Design Kit (Community).fig`, in one flat list so the index stays complete as batches land.

`AppBar` · `ArrowDropDown` · `ArrowRight` · `AssistiveChip` · `AssistiveChip2` · `Badge` · `Badges` · `BasicDialog` · `BottomAppBar` · `BottomSheet` · `BuildingBlocksActiveTrack` · `BuildingBlocksAppBarContent` · `BuildingBlocksAppBarContent2` · `BuildingBlocksAppBarContent3` · `BuildingBlocksAppBarContent4` · `BuildingBlocksAppBarContent5` · `BuildingBlocksBottomSheetsContent` · `BuildingBlocksButtonGroupConnected` · `BuildingBlocksButtonGroupConnected2` · `BuildingBlocksButtonGroupConnected3` · `BuildingBlocksButtonGroupConnected4` · `BuildingBlocksButtonGroupConnected5` · `BuildingBlocksButtonGroupElements` · `BuildingBlocksButtonGroupElements2` · `BuildingBlocksButtonGroupElements3` · `BuildingBlocksButtonGroupElements4` · `BuildingBlocksButtonGroupElements5` · `BuildingBlocksButtonSegmentEnd` · `BuildingBlocksButtonSegmentMiddle` · `BuildingBlocksButtonSegmentStart` · `BuildingBlocksCardStatesElevated` · `BuildingBlocksCardStatesFilled` · `BuildingBlocksCardStatesOutlined` · `BuildingBlocksColourfulLogo` · `BuildingBlocksContent` · `BuildingBlocksContent4` · `BuildingBlocksDirectInputKeyboard` · `BuildingBlocksFABMenuPrimary` · `BuildingBlocksFABMenuPrimary2` · `BuildingBlocksFABMenuSecondary` · `BuildingBlocksFABMenuSecondary2` · `BuildingBlocksFABMenuTertiary` · `BuildingBlocksFABMenuTertiary2` · `BuildingBlocksFavicon` · `BuildingBlocksFlatSearchBar` · `BuildingBlocksGeneralItem` · `BuildingBlocksHandle` · `BuildingBlocksHandle2` · `BuildingBlocksHour` · `BuildingBlocksHourLine` · `BuildingBlocksInactiveTrack` · `BuildingBlocksInput` · `BuildingBlocksLeadingElement` · `BuildingBlocksLeadingElement2` · `BuildingBlocksLeadingElement5` · `BuildingBlocksLocalM3Calendar` · `BuildingBlocksMenuButton` · `BuildingBlocksMenuListItem` · `BuildingBlocksMenuListItem10` · `BuildingBlocksMenuListItem11` · `BuildingBlocksMenuListItem9` · `BuildingBlocksMultiRatioItems` · `BuildingBlocksMultiRatioItems2` · `BuildingBlocksMultiRatioItems3` · `BuildingBlocksMultiRatioItems4` · `BuildingBlocksMultiRatioItems5` · `BuildingBlocksNavigation` · `BuildingBlocksNavigationBarsHorizontal` · `BuildingBlocksNavigationBarsVertical` · `BuildingBlocksNavigationRailHorizontal` · `BuildingBlocksOnScrollSearch` · `BuildingBlocksPeriodSelector` · `BuildingBlocksPeriodSelectorHorizontal` · `BuildingBlocksProgressIndicatorWidth4` · `BuildingBlocksSegment` · `BuildingBlocksSideSheetsContent` · `BuildingBlocksStateLayer1` · `BuildingBlocksStateLayer2` · `BuildingBlocksStatusBar` · `BuildingBlocksTabSingleUnit` · `BuildingBlocksTabSingleUnit3` · `BuildingBlocksTabSingleUnit4` · `BuildingBlocksTabSingleUnit5` · `BuildingBlocksTabSingleUnit6` · `BuildingBlocksTrack` · `BuildingBlocksTrailingElement2` · `BuildingBlocksTrailingElement5` · `BuildingBlocksValueIndicator` · `Button` · `Button3` · `ButtonElevated` · `ButtonOutline` · `ButtonText` · `ButtonTonal` · `Carousel` · `CenteredSlider` · `Check` · `CheckIndeterminateSmall` · `CheckSmall` · `Checkboxes` · `ChevronForward` · `ChipGroups` · `CircularProgressIndicator` · `Close` · `ConnectedButtonGroup` · `ContentCut` · `DeprecatedFAB` · `DeprecatedIconButton` · `DeviceFrame` · `DialPicker` · `DockedInputDatePickerDesktop` · `Edit` · `ExtendedFAB` · `FAB` · `FABMenu` · `FilterChip` · `FilterChip2` · `FocusIndicator` · `GIF` · `GTranslate` · `GenericAvatar` · `HorizontalCard` · `HorizontalDividerWithSubhead` · `HorizontalFullWidth` · `HorizontalInset` · `HorizontalMiddleInset` · `IconButton` · `IconButtonOutline` · `IconButtonStandard` · `IconButtonTogglable` · `IconButtonTogglableOutline` · `IconButtonTogglableTonal` · `IconButtonTonal` · `Icons01` · `Icons02` · `IconsAdd24px` · `IconsArrowDropDown24px` · `IconsCheck24px` · `IconsClose24px` · `IconsKeyboardReturn24px` · `IconsLocalTaxi24px` · `IconsModeEdit24px` · `InputChip` · `InputChip2` · `InputDatePicker` · `Keyboard` · `KeyboardArrowDown` · `KeyboardArrowUp` · `KeyboardPicker` · `KeyboardReturn` · `Language` · `LinearProgressIndicator` · `List` · `ListDialog` · `ListItem` · `LoadingIndicator` · `LocalTaxi` · `Menu` · `Mic` · `MobileCheck` · `ModalDatePicker` · `MoreHoriz` · `NavigationBarHorizontalItems` · `NavigationBarVerticalItems` · `NavigationDrawer` · `NavigationRail` · `NavigationRailExpanded` · `Person` · `PlainTooltip` · `RadioButtonChecked` · `RadioButtonUnchecked` · `RadioButtons` · `RangeSlider` · `RichTooltip` · `Scrim` · `ScrollableListDialog` · `SearchBar` · `SegmentedButton` · `Settings` · `Settings2` · `SharedBuildingBlocksSlotComponent` · `SideSheet` · `Slider` · `Snackbar` · `SplitButton` · `StackedCard` · `StandardButtonGroup` · `Stars` · `StarsFilled` · `Sticker` · `SuggestionChip` · `SuggestionChip2` · `Switch` · `Switch2` · `Tabs` · `TextField` · `ToggleButton` · `Toolbar` · `VerticalFullWidth` · `VerticalInset` · `VerticalMiddleInset`

### `components/m3-shapes/` (2)

`ShapeSet` — the 35 M3 Expressive shapes behind one `shape` prop (`"circle"` … `"heart"`). `Shape` — the 9-step shape specimen from the Styles page. The kit models the 35 as separate families; the extractor resolves them to one set, which is the rightght consumption model. Reserved for primary/navigation/hero surfaces per the Expressive policy.

### `components/m3-avatars/` (30)

The 30 3D avatar illustrations, kept in their own folder because they carry bitmap assets rather than token-driven styling. **18 of the 30 paint empty** — their PNGs exceeded the extractor's asset budget and the fills were dropped (DISCREPANCIES #32).

`DAvatars103` · `DAvatars113` · `DAvatars123` · `DAvatars13` · `DAvatars133` · `DAvatars143` · `DAvatars153` · `DAvatars163` · `DAvatars173` · `DAvatars183` · `DAvatars193` · `DAvatars203` · `DAvatars213` · `DAvatars223` · `DAvatars23` · `DAvatars233` · `DAvatars243` · `DAvatars253` · `DAvatars263` · `DAvatars273` · `DAvatars283` · `DAvatars293` · `DAvatars303` · `DAvatars33` · `DAvatars43` · `DAvatars53` · `DAvatars63` · `DAvatars73` · `DAvatars83` · `DAvatars93`

### `library/src/` — the Phase B rebuild (in progress)

A second, token-strict build target: React + MUI components written against the generated theme in
`library/theme/`, with **zero colour or size literals** and no package imports (they read the theme
through `useM3Theme`, so the same source runs in a bundled app, a script-tag page and this system's
compiled bundle). Built so far — App bars (28 of 28), Badges (2 of 2), Buttons leaf 1 common buttons (250 of 250) and
Carousel (17 of 17):

`M3AppBar` · `M3FocusRing` · `M3ListAccordion` · `M3ListSwipe` · `M3RevealElement` · `M3AppBarAction` · `M3AppBarContent` · `M3AppBarSearchField` · `M3Badge` · `M3BottomAppBar` · `M3Button` · `M3ExtendedFab` · `M3Fab` · `M3FabMenu` · `M3Icon` · `M3IconButton` ·
`M3IconButtonToggle` · `M3SegmentedButton` · `M3SplitButton` · `M3ButtonGroup` · `M3ConnectedButtonGroup` · `M3ToggleButton` · `M3Avatar` · `M3Card` · `M3Dialog` · `M3Divider` · `M3Carousel` · `M3CarouselFullScreen` · `M3CarouselItem` · `M3Radio` · `M3SuggestionChip` · `M3Switch` · `M3FilterChip` · `M3AssistiveChip` · `M3InputChip` · `M3ChipGroup` · `M3RadioGroup` · `M3Checkbox` · `M3CalendarCell` · `M3CalendarMonth` · `M3HourCell` · `M3HourListbox` · `M3YearCell` · `M3YearListbox` · `M3MenuButton` · `M3PeriodSelector` · `M3TimeField` · `M3HourLine` · `M3ModalDatePicker` · `M3InputDatePicker` · `M3DockedDatePicker` · `M3DialTimePicker` · `M3List` · `M3ListItem` · `M3InputTimePicker` · `M3DateTextField` · `M3LoadingIndicator` · `M3LinearProgress` · `M3CircularProgress` · `M3ListAccordionButton` · `M3MenuItem` · `M3Menu` · `M3MenuListItem` · `M3MenuList` · `M3RailItem` · `M3NavigationRail` · `M3RailItemHorizontal` (written 2026-08-15; proof board pending — see library/LEDGER.md)

Materialized from the kit this turn (Phase B run 9): `IconButtonTogglableStandard` — the fourth
togglable icon-button family, missing from the original extraction (DISCREPANCIES #134).

Render proofs: `library/proof/appbar/` (28 variants), `library/proof/badge/` (2 + the `99+` cap cases)
`library/proof/button/` (250), `library/proof/toggle/` (400), the icon-button, FAB, segmented, split and group proofs, and `library/proof/card/` (27, with live reflow and pressed-vs-dragged audits) — each × light / dark / light-HC / dark-HC, one mode per page load, real captures on
disk. Queue and per-component targets: `library/LEDGER.md`,
`library/VARIANT-COVERAGE.md`.

## Intentional additions

| Addition | Reason |
|---|---|
| `EntIcon` | The kit's Icons page was never extracted and Material Symbols is a font, not a component. One wrapper pins the family, the four default axes, the fill-axis selection cue and the `aria-hidden` contract, so no screen reaches for a raw `<span>` or an SVG. |
| `EntRadioGroup`, `EntChipGroup`, `EntTabPanel`, `EntCardHeader`, `EntCardActions` | Structural sub-parts the spec requires by name (fieldset + legend, the chip-set layout axis, the ARIA tab wiring, the card slots). Not new families. |
| `success` / `warning` / `info` / `chart-1…8` colour roles | `DESIGN.md` §2.1.4.3 approves exactly these as semantics M3 does not cover. |
| `M3DataTable` (ruling #306, 2026-08-17) | The kit ships no data-table family, but the canonical "Data table workspace" layout presupposes one. Owned extension under the same precedent: token-strict, no fig nodes, implements the column-priority, selection/bulk-bar and operational-state standards. Spec: `design-system/docs/3-components/data-table.md`. Proof board pending. |
| `M3Skeleton` (ruling #307, 2026-08-18) | The kit ships no skeleton family; the operational-states standard prescribes structural placeholders for `loading`. Shapes text/rect/circle, pulse/wave/none, reduced-motion static, aria-hidden with the host owning `aria-busy`. Proof: `library/src/communication/skeleton.card.html`. |
| `M3Chart` (ruling #308, 2026-08-18) | The kit ships no data-visualization family; the dashboard skeletons presuppose one. Token-strict SVG — bar, stacked-bar, line, area, donut, sparkline — series ink from the role ladder, `role="img"` + name, data must also exist as text nearby. Proof: `library/src/communication/charts.card.html`. |

## Deliberately excluded

- **XR variants** (app bars, dialogs, navigation) — `DESIGN.md` §1.3: our products are 2D web
  applications; an XR product would get its own document.
- **The kit's 26 alternate-seed modes** (Pink, Rose, Red … Monochrome in LT/DT pairs) — a brand seed
  generates the scheme instead; storing 26 alternates duplicates that operation.
- **The kit's 727 paint styles** and its pre-computed state-layer variables — variables supersede the
  styles, and our state layers composite at runtime so they survive theme changes.
- **Medium-contrast schemes** are generated and stored in `reference/color.json` but not bound to a media
  query — CSS has no medium-contrast signal, so they ship as an explicit in-product setting.

## Reference sources (user-provided, 9 Aug 2026)

- **Figma Community kit** — <https://www.figma.com/community/file/1035203688168086460/material-3-design-kit>.
  The upstream of the personal duplicate this system was extracted from. Still not machine-readable
  here: no Figma connector exists in this session, so it remains a human-read source.
- **Google's component org** — <https://github.com/material-components>. Status as fetched 9 Aug 2026:
  `material-web` (SCSS, updated Jun 2026) is the only actively developed web implementation;
  `material-components-web` (MDC Web), `material-components-ios`, `material-components-flutter` and
  the `material-components` docs repo are **public archives**; `material-components-android` is
  labelled MAINTENANCE MODE. Treat `material-web` as the code source of truth for web, and note it
  does not implement `--md-sys-motion` tokens at all.

## One environment constraint worth knowing

The compiled browser namespace (`window.EnterpriseM3DesignSystem_*`) exposes only **capitalised**
exports. `useWindowSizeClass` and `useGridSpec` are therefore NOT reachable from `@dsCard` HTML —
they are normal exports and work as expected when imported from `@enterprise/m3-ui`. Card and
showcase pages that need the size class use a small demo-local equivalent over the same breakpoints.
Components themselves are unaffected: they import the hooks directly from the module.

## State layers — the bug class behind "hover changes the box but not the text"

M3 expresses interaction as a **state layer**: the container colour and the label colour are pinned,
and an overlay of the CONTENT colour appears at 8% (hover), 10% (focus and pressed) or 16% (dragged).
MUI does not work that way — `.MuiButton-contained:hover` sets `background-color: primary.dark`, and
that rule beats a container set through `sx`. So a **tonal** button repainted itself primary-purple on
hover while its label stayed `secondary.onContainer`: the box changed, the text did not, and the pair
was no longer a legal M3 colour pairing.

`components/internal/stateLayer.jsx` fixes the class rather than the instance. Three details matter:

1. The overlay is a `background-image` gradient of `currentColor`, not a `::before` element — a
   background-image paints above the background colour and below the content, so it can never cover a
   label, and it needs no stacking context or `overflow: hidden` (which would clip the ripple).
2. Selectors are doubled (`&&:hover`). A single `&` loses to MUI's own variant rules for `text` and
   `outlined`, which land later in the sheet with equal weight.
3. Variants with no container of their own still pin `backgroundColor: transparent`, or MUI paints a
   4% primary wash *underneath* the 8% layer — two overlays, neither of them the M3 value.

Applied so far: `EntButton` (all five variants verified pinned), `EntIconButton`, `EntChip`,
`EntNavigationRail` / `EntNavigationDrawer` — in the browser sources **and** the npm twins, verified on
a live rendered card (all five button variants keep their container on hover, with a real
`color-mix` state layer at doubled specificity).

**The sweep is complete** — `EntButton`, `EntIconButton`, `EntChip`, `EntFab` (all three forms),
`EntSegmentedButtons`, `EntSplitButton`, `EntList`, `EntMenu`, `EntTabs`, `EntCard`,
`EntNavigationRail` / `EntNavigationBar` / `EntNavigationDrawer` — in the browser sources and the
regenerated npm twins.

A third correction came from the user, and it was a flaw in my mental model rather than the code:
**M3 publishes per-state CONTENT colours**, not just container colours — material-web renames
`unselected-hover-icon-color` to `hover-icon-color` precisely because the icon changes. Low-emphasis
treatments darken their content from `on-surface-variant` to `on-surface` on hover, focus and press;
filled and tonal keep their container's on-colour. Pinning content colour to its resting value made
standard icon buttons, inactive rail destinations and unselected tabs look dead on hover. The
`extra` argument to `stateLayer` now carries those per-state content colours.

Two more failure modes turned up during the sweep that are worth naming:

- **Pinning a container with no overlay is worse than doing nothing.** `EntFab` pinned `bgcolor` on
  hover and added no layer, so hovering a FAB changed *nothing*. Always pin AND overlay.
- **`&&` does not help inside a child selector.** It doubles the CURRENT nesting context, so from
  inside `'& .MuiToggleButton-root'` it cannot outrank MUI's `.Mui-selected:hover`. Components that
  style children write explicit doubled child selectors instead — that is what `stateLayerImage()`
  is for. Segmented buttons were losing to an 18% neutral wash because of this.

`EntSegmentedButtons` also had no M3 selection colour at all — selected segments used MUI's neutral
wash rather than secondary-container. Fixed in the same pass.

Lesson worth keeping: the npm twins are **generated** from the `.jsx` sources. Hand-adding an import
to a twin without porting the body left four files importing `stateLayer` and never calling it — the
package still shipped the bug while the readme claimed it was fixed, and four unused imports would
have failed `eslint` in `prepublishOnly`. Regenerate the twin; never hand-edit it.

## Found by the audit

The compliance audit is not decorative — on its first run against real components it caught two
defects that had passed every visual review:

1. **`EntSwitch`'s label was not associated with its input.** It rendered as a `<label>` with no
   `htmlFor`, so screen readers announced an unnamed switch. Now wired by id.
2. **Navigation rail destinations stretched to fill a tall rail.** MUI's `ListItemButton` defaults to
   `flex: 1 1 auto`; in a full-height scaffold each 56dp destination grew to 364dp. Now `flex: 0 0 auto`.
   This only appeared once the rail lived inside a real full-height scaffold — the component's own
   card was too short to show it.
3. **`EntSlider`'s 48dp target was layout, not a target.** The wrapping Box was 48dp but MUI binds
   pointer events to the Slider root, which measured 44. The padding now lives on the root.
4. **`EntSearch`'s bar had dead space.** The 56dp bar is a plain Box; the input inside was 32dp, so
   the top and bottom of a bar that looks entirely clickable did not focus the field. The input now
   fills the bar.

Two further reports were **false positives in the audit itself**, and fixing the audit mattered as
much as fixing components: it flagged bare `<input>` elements (a text field's inner input, a slider's
visually hidden range input) instead of the labelled control they belong to, and it flagged 40dp
segmented buttons, which are M3's own height. An audit that fails compliant components trains people
to ignore it.

## Open gaps

These are honest holes, not omissions to paper over:

1. **The Figma file was not read in this build.** No Figma connector was available in the session, so
   everything derives from the extraction files in `reference/`. Those files were produced from file key
   `E40qIqldNMSzgBiIV8uSvF` by live variable extraction, so tokens are measured — but **per-variant
   geometry** (exact paddings, heights and bound variables per node) was never extracted for any
   component, and the specs here therefore come from `DESIGN.md` §3 rather than from the kit's nodes.
2. **12 of 24 kit component pages were never extracted** — Carousel, Dividers, Loading & progress, Menu,
   Radio button, Search, Sheets, Sliders, Snackbar, Switch, Toolbars, Tooltips, plus the foundation pages
   (Avatars, Icons, Shape, Styles, Utilities, Examples). Those families are built here from `DESIGN.md`,
   which flags its own specs for exactly those components as **provisional** (§0.5).
3. **Elevation shadow values and all motion values are unverified.** Motion is absent from the kit as
   variables; the kit's 10 effect styles were never compared against §2.2.3.
4. **Fonts are CDN-linked, not self-hosted.** No WOFF2 binaries were supplied. §2.7.2 requires
   self-hosting with `font-display: swap` and preloaded latin subsets — that swap is still to be made.
   The families themselves are correct (Roboto Flex / Serif / Mono, Material Symbols Rounded).
5. **Never mix MUI's production UMD with React's development UMD.** Doing so produced a spurious
   "Each child in a list should have a unique key" warning on every page. The cause was not this system's
   components and not a bug in MUI: MUI's *production* bundle builds its children with the production
   `jsx`/`jsxs` runtime, which never sets the internal `_store.validated` flag, so React's *development*
   reconciler (`reconcileChildrenArray` → `warnOnInvalidKey`) warned while reconciling static children
   inside `Chip` and `Tooltip` — and attributed it to the nearest fiber, which is why it read as
   `EntChip` / `EntTooltip`. Every page now loads `material-ui.development.js` to match the React dev
   build these reference pages deliberately use, and the console is clean. If you switch a page to
   `react.production.min.js`, switch MUI to its production bundle in the same edit.
6. **No brand seed, no logo, no imagery.** Everything is baseline M3 purple. When a seed is chosen,
   *regenerate* — do not hand-edit `tokens/colors.css`.
7. **`@mui/x-date-pickers` is the one component library not actually running here.** Every other
   component renders real `@mui/material`; `EntDatePicker` / `EntTimePicker` are built from MUI
   `Paper` / `Dialog` / `ButtonBase` and must be swapped for the real X pickers in production.
8. **MUI v5, not v6.** v5.15.20 is the last line shipping a UMD bundle, which is what lets real MUI run
   in this bundler-less project. `reference/DESIGN.md` targets v6+; the theme API used here
   (`experimental_extendTheme` / `Experimental_CssVarsProvider`) is v6's `createTheme` /
   `ThemeProvider` with `cssVariables: true`. Moving `templates/npm-package/` to v6 is a rename, not a rewrite.
9. **The docked drawer threshold is a genuine fork in M3's guidance.** `EntAdaptiveNavigation`
   defaults to `drawerFrom="large"` — rail at medium AND expanded, drawer at large and above — which
   matches this system's own component contracts (`EntNavigationRail`: "the default navigation for
   medium and expanded windows"; `EntNavigationDrawer`: "standard (docked) at large/extra-large").
   Reading M3 as drawer-at-expanded (840) is defensible too, so the prop exposes the choice instead
   of burying it. Set `drawerFrom="expanded"` for that reading.
10. **`templates/npm-package/` now ports all 45 components plus the theme and provider.** Generated
   from the `.jsx` sources and their `.d.ts` contracts, so the package and the browser twins cannot
   drift on props. Two caveats worth knowing:
   `React.forwardRef` components are typed `forwardRef<any, XProps>` — the ref element type is
   permissive and can be narrowed per component; and the package has never been through `tsc` in this
   environment (there is no build step here), so treat the first `npm run build` as the real check.
   Regenerate rather than hand-edit: the porting rules live in this file's history, and the source of
   truth is always `components/<group>/<Name>.jsx` + `<Name>.d.ts`.
   Run `/design-sync` from Claude Code if you want the browser bundle built with real npm dependencies
   instead of the UMD bundle. Say the word and I'll finish them.

- **Navigation drawer (DEPRECATED in Expressive)**: M3NavigationDrawer + M3DrawerItem (16 item symbols + container 51593:5827), proven 2026-08-15 — `library/proof/nav/drawer-*.html`.

- **Navigation bar (classic mobile)**: M3NavigationBar + M3NavBarItem (29 item symbols + 7 bar rows), proven 2026-08-16 — \`library/proof/nav/navbar-*.html\`. **Navigation family CLOSED.**

- **Search**: M3SearchBar (6 symbols) + M3SearchView (8 views), proven 2026-08-16 — \`library/proof/nav/search-*.html\`. **Search family CLOSED.** (#287 menu-glyph correction RC'd across rail/expanded/app bars.)

- **Sheets**: M3SideSheet (4 symbols) + M3BottomSheet (2 symbols + live drag/snap physics), proven 2026-08-16; M3SideSheet extended into the STANDARD DRAWER family 2026-08-18 (ruling #309 — overlay presentation, logical anchor, modal focus contract vs standard complementary landmark; 29/29 in all four modes) — \`library/proof/sheets/sheets-*.html\`. **Sheets family CLOSED.**

- **Motion (Phase M: M1+M2+M6 DONE)**: the full M3 Expressive spring set (12 tokens, 2 schemes, official values web-verified) through the whole token chain, an analytic spring→CSS linear() ENGINE (\`library/src/foundations/m3-motion.js\`, proven 18/18 — spatial springs overshoot, effects never do, reduced motion = 1ms crossfade), the per-component mapping (\`library/MOTION-MAP.md\`) and Styles/Motion docs. Retrofit DONE 2026-08-16: 29 files on the spring helpers (113ms effects / 408ms spatialFast, zero ms literals), Switch handle on an interpolable transform, M5 exemplar + wrong-timing canary proven on the switch board — \`library/proof/motion/motion-*.html\`.

- **Tooltips (FAMILY CLOSED, 3 symbols — the LAST component family)**: M3Tooltip — plain single/multi on the inverse pair, rich role=dialog surface with real text-button actions, proven 2026-08-16 — \`library/proof/tooltips/tooltip-*.html\`. Board-caught **#294**: the theme factory's HC mode match was case-sensitive, so every *-hc proof shell had been receiving the standard theme; fixed in \`library/theme/m3-theme.js\`, project-wide HC re-capture gated into Phase C.

- **Toolbars (FAMILY CLOSED, 139 symbols · 2 generations)**: M3Toolbar + M3ToolbarItem + M3ElevationToolbar — Gen A floating r32 / docked 412×64 standard + vibrant (selection LIGHTENS); Gen B r72 pill + 56 FAB companion whose Elevation axis is a FILL, #293 fixed-role selections (secondary-fixed-dim / tertiary-fixed-dim / secondary-container), live toggle physics, proven 2026-08-16 — \`library/proof/toolbars/toolbar-*.html\` + \`elevation-*.html\`.

- **Text fields (core set PROVEN, 120 symbols)**: M3TextField — the full 2×5×3×2×2 cross product, outlined + filled, floating-label notch, error glyph swap, live typing physics, proven 2026-08-16 — \`library/proof/textfields/textfield-*.html\`. #196 RESOLVED: the date field derives from TEXTFIELD_MEASURED (pickers RC-re-captured); M3TimeField ruled a picker block that does not fold.

- **Tabs (FAMILY CLOSED, 50 symbols)**: M3Tabs + M3Tab — 10 bar configurations (no Secondary icon-only) + 5 item bands × 8 states, single sliding indicator on the motion tokens, unselected-ink promotion receipt, #292 variant-prop fix, proven 2026-08-16 — \`library/proof/tabs/tabs-*.html\`.

- **Snackbar (FAMILY CLOSED, 18 symbols)**: M3Snackbar + M3SnackbarAction + M3SnackbarCloseAffordance — 10 configurations (48/68/112 heights, no invented one-line longer action) + 8 block states, #291 inverse-primary action ink, live click physics, proven 2026-08-16 — \`library/proof/snackbar/snackbar-*.html\`.

- **Sliders (FAMILY CLOSED, 3 sets · 300 symbols)**: M3Slider (standard, 120/120), M3CenteredSlider (centered, 120/120 — active segment grows from the mid-point) and M3RangeSlider (range, 60/60, horizontal only per the file — two handles, empty-pair centre Track dot, pressed pins the outer handle), all with live drag physics and #289's end stop indicator, proven 2026-08-16 — \`library/proof/sliders/slider-*.html\`, \`centered-*.html\`, \`range-*.html\`.
