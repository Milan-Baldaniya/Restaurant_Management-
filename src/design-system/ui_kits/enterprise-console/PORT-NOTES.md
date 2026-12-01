# Enterprise Console UI kit — port notes (Pass A, faithful port, iterated against the baseline)

Source (read-only): `D:\dev\design system\Enterprise M3 Design System\ui_kits\enterprise-console\`
(`index.html` App, `Shell.jsx`, `DataTableWorkspace.jsx`, `ListDetail.jsx`, `DashboardScreen.jsx`,
`SettingsScreen.jsx`) written against the MUI-wrapper `Ent*` components (`components\<group>\Ent<Name>.jsx`,
theme `mui\mui-m3-theme.js`).
Target: this folder, written against the `M3*` library (`@/design-system`) + `--md-sys-*` tokens.

Files: `EnterpriseConsole.tsx` (App), `Shell.tsx`, `DataTableWorkspace.tsx`, `ListDetail.tsx`, `DashboardScreen.tsx`,
`SettingsScreen.tsx` (one per source file, same component names/props), `composed.tsx` / `composed-inputs.tsx` /
`composed-overlays.tsx` (locally composed Ent equivalents + thin adapters, `Kit*` prefix), `kit-overrides.tsx` (scoped
stylesheet, see §3), `index.ts`. `data.ts` / `kit-icons.ts` are the lead's and untouched. `./kit-icons` is imported for its
side effect from `EnterpriseConsole.tsx` and `index.ts` (module evaluated once).

---------------------------------------------------------------------------------------------------------------

## 0. Measured fidelity (dev server :3200, harness `capture-port.cjs` / `compare.cjs`, 1440x900, all 15 states x 4 modes)

Before this iteration (lead's measurement of Pass A): 0/60 pass at 0.5 %, avg 15.9 % pixels differ, 18 % of text-keyed
landmarks within 2 px, 81.7 % computed-style equality. First run of this iteration (invoices-light, before any change):
4.03 % differ, 2/38 boxes, 85.1 % style.

**After: 60/60 shots pass the 0.5 % pixel threshold; avg 0.26 % differ (max 0.48 %); 81.5 % of matched text-keyed landmarks
within 2 px; 92.6 % computed-style equality.** Per state, diff % / boxes-in-tolerance (light | dark | lightHc | darkHc):

| state | diff % (L / D / LHc / DHc) | boxes in tol (all modes) | style eq % (L) |
|---|---|---|---|
| invoices | 0.13 / 0.14 / 0.23 / 0.20 | 33/38 | 93.6 |
| invoices-selected (bulk toolbar) | 0.14 / 0.14 / 0.20 / 0.19 | 36/39 | 94.6 |
| invoices-two-filters | 0.14 / 0.15 / 0.24 / 0.21 | 40/45 | 94.6 |
| invoices-compact | 0.13 / 0.14 / 0.23 / 0.20 | 33/38 | 93.6 |
| invoices-menu | 0.25 / 0.27 / 0.35 / 0.33 | 33/42 | 93.7 |
| records | 0.27 / 0.26 / 0.36 / 0.33 | 65/73 | 96.5 |
| records-lines | 0.33 / 0.31 / 0.42 / 0.37 | 62/70 | 96.3 |
| records-history | 0.31 / 0.31 / 0.40 / 0.37 | 58/66 | 96.1 |
| records-nopanel | 0.30 / 0.30 / 0.39 / 0.36 | 55/62 | 96.2 |
| dashboard | 0.15 / 0.16 / 0.25 / 0.23 | 51/57 | 96.1 |
| settings (notifications) | 0.13 / 0.13 / 0.22 / 0.19 | 16/22 | 86.9 |
| settings-general | 0.35 / 0.48 / 0.45 / 0.44 | 13/22 | 84.8 |
| settings-billing | 0.23 / 0.23 / 0.33 / 0.30 | 27/63 | 89.9 |
| settings-access | 0.26 / 0.27 / 0.35 / 0.34 | 15/22 | 85.9 |
| create-dialog | 0.15 / 0.21 / 0.22 / 0.24 | 36/44 | 92.4 |

Other checks: `npx tsc --noEmit` 0 errors (whole project). A scripted Playwright pass against the dev server exercised 29 behaviours
(selection + bulk toolbar, select-all, filter chips + Clear all, density, row menu, search popup/filter/clear, dialog open / Escape /
Create -> toast, row link -> Records, split menu open / Escape, archive toast, tabs + ArrowRight, side-sheet hide/show, tooltip,
segmented, switch toast + Undo, radio, slider keyboard, text-field counter): all pass, 0 page errors / console errors.

### Host prerequisites found while measuring (outside this folder — not edited)

* **H1 — Tailwind does not scan `src/design-system/**`.** `tailwind.config.ts` `content` lists only `src/pages|components|app`, so the
  utility classes in `docs/DsEmbed.tsx` / `DsViewer.tsx` (`h-screen`, `h-full`, `min-h-[640px]`, `bg-[…]`) are never generated (`.h-screen`
  is absent from the served CSS). The embed surface therefore has height `auto`, and `EnterpriseConsole`'s `height:100%` resolves to content
  height (nav/main ~586 dp instead of 900; the rail's end border, the records side sheet and the list column are short). Every number above was
  measured with `.h-screen{height:100vh}.h-full{height:100%}` injected by the harness copy (`KIT_HOSTFIX=1`); without it the same states
  differ more (rail border, sheet height, scroll region). Fix: add `./src/design-system/**/*.{ts,tsx}` to tailwind `content` (or inline the two
  styles).
* **H2 — Roboto Flex** was not loaded (the lead has since added the `<link>` to `layout.tsx`); all numbers here are with it.
* **H3 — `next dev` rewrites `tsconfig.json`** (adds `.next-dev/types/**/*.ts`, reformats) when started with `NEXT_DIST_DIR=.next-dev`; the working
  tree shows `M tsconfig.json` as a side effect.
* **Harness asymmetry (baseline):** the source capture navigates by clicking, so the pointer rests on the rail item in `records`, `dashboard` and
  `settings` (a hover layer over the whole 80x66 item) and on the clicked control in the other states. The port's `KIT_STATES` steps in my copy of
  `capture-port.cjs` now `mouse.move` onto the same rail item in those three states, and the `invoices-two-filters` step clicks the Draft chip by
  `button` role. (The port implements the hover layer, see §3.)

---------------------------------------------------------------------------------------------------------------

## 1. Ent* -> M3* mapping

Conventions: inline `style={{...}}` objects with `var(--md-sys-*)` kept as in the source; **no colour literals** (grep clean); `md-tabular` /
`md-truncate` / `md-clamp-2` come from `tokens/base.css`; **`md-state-layer` is defined in `tokens/state.css`** (loaded by `tokens/index.css`).
Icon names are passed as the source's snake_case ligatures to the M3 icon props (resolved by `M3Icon`: 10 from the kit map, 23 from
`kit-icons.ts`); only `StatusLabel` renders a raw Material Symbols span, as in the source. **Glyph-shape differences (SVG vs Material Symbols
font; `kit-icons` uses @mui/icons-material *Rounded*, i.e. filled-style, for 23 glyphs) are accepted and not chased.**

Rule: Ent prop -> same-meaning M3 prop. Where the M3 component pins a size/colour the baseline renders differently, the difference is corrected in
the `Kit*` adapter via `style` (container-level) or in `kit-overrides.tsx` (inner parts), never by editing the library.

| Ent identifier | M3 export / composed | Prop translations | Remaining visual differences vs baseline |
|---|---|---|---|
| EntThemeProvider | dropped | host supplies `M3ThemeProvider` (+ CssVarsProvider). The root `div.kit-ec` re-states what MUI's `CssBaseline` provided: body-large typography (16/24, 0.5 px), `on-surface` colour | n/a |
| EntDialog | **composed** `KitDialog` (`composed-overlays.tsx`), actions are `KitButton` | `open,title,onClose,actions,children`; actions gap 16 (DialogActions 8 + MUI's `> :not(:first-of-type)` margin 8); scrim = scrim token at 50 % (MUI backdrop) | `M3Dialog` has no children slot. Portal after mount (not in SSR HTML even with `initialDialogOpen`); siblings not inert/aria-hidden. Outlined "Amount": `M3TextField` shows no floated label / placeholder for an empty field with a start icon (MUI shrinks the label and shows `0.00`) — **irreducible via props**. |
| EntButton | `M3Button` via `KitButton` | variant 1:1; height 40, 16 dp side padding (text variant 12) moved onto the label wrapper (M3's label span is `display:contents` via kit-overrides, so the own-text element spans the whole button like EntButton's text node); icon rendered as 20 dp glyph + 4 dp gap inside the label (M3's slot is 40x40 around a 24 dp glyph) | Boxes match (`create invoice` 147.2x40 etc.). Hover/pressed states are M3's. |
| EntTextField | `M3TextField` via `KitTextField` (single line); **multiline + counter composed** | `onChange` receives the **string**; width 100 %; no `required/error/disabled/trailingIcon` (unused). Overrides: filled body pinned to 24 dp (label+value fit the 56 dp box), label 4 dp left of the value (44 dp with a start icon), start-icon slot 56 dp + 8 dp down, helper row 19 dp, resting underline 42 % (light) / 70 % (dark) of text colour, outlined floated label centred on the border | Computed label font is 12 px vs MUI's 16 px scaled 0.75 (style-eq only). Placeholder only on focus/value. Fields without `onChange` are editable in the port (read-only in the source). Multiline textarea is a local filled field matched to the baseline box (102 dp). |
| EntSnackbar | `M3Snackbar` (`text-action`, 1 line) | `message`->`supportingText`, `action`->`actionLabel`, `onAction`; wrapper at `left:24 / bottom:24` = where MUI's fixed Snackbar rendered | Fixed 344x48 (Ent content-sized 344–600). No toast state exists in the baseline set: unverified by diff (checked by screenshot + Undo behaviour). |
| EntNavigationRail | **composed** `KitNavigationRail` (in `Shell.tsx`) from `M3RailItem` + the `M3Fab` | items 80x66, 8 dp padding, 2 dp gap, 12 dp rail gap; label 0.5 px tracking, 600 weight when selected, selected ink on-secondary-container (HC: `secondary`, see §2.11); badge centred on the pill's top-right corner, 6 dp padding; hover layer over the whole item (12 dp radius), unselected hover ink on-surface; selected glyph uses `FILL 1` in the baseline | Glyph shapes (accepted; no filled variant). `<button aria-current>` instead of `<a href="#">`. |
| EntFab | `M3Fab` | `icon,label`, `color="primary-container"` | none beyond glyph. |
| EntAppBar | **composed** `KitAppBar` (in `Shell.tsx`) | `title,actions,scrolled` | none measured (boxes exact). |
| EntSearch | **composed** `KitSearch` (`composed-inputs.tsx`) | `onChange(string)`, `onClear`, suggestions popup filtered by "contains", keyboard + click-away; placeholder 42 % via scoped `<style>` | Popup not covered by a baseline state; native WebKit search "x" not suppressed (MUI doesn't either). |
| EntBadge | **composed** `KitBadge` + `M3Badge` | circular-overlap anchor (top/right 14 %), 1 px surface ring; (inside rail items the M3RailItem badge is used with overrides) | Inner text span is the own-text element (box 6.4 vs baseline pill 18.8 — landmark-key artefact only; the painted pill matches). |
| EntIconButton | `M3IconButton` via `KitIconButton` | 48 dp layout Box around a 40 dp button (narrow 30 / wide 60), `generation="standard"`, `size="sm"`; `aria-describedby` pass-through | Boxes match. M3 hover/pressed visuals. |
| EntToolbar | **composed** `KitToolbar` | `label,style` | none. |
| EntDivider | `M3Divider` via `KitDivider` | `length="100%"`, vertical stretches (min 24, margin 8) | `decorative` = `role=presentation`, not `aria-hidden`. |
| EntChip | `M3FilterChip` / `M3AssistiveChip` / `M3InputChip` (outlined) | stroke = 1 px real **border in `outline`** (takes layout like MUI), input chip start padding 16 | Filter chip is `button aria-pressed` (Ent `role=checkbox aria-checked`). Remove glyph is the library `Close`. |
| EntChipGroup | **composed** `KitChipGroup` | fixed 32 dp height, chips (48 dp targets) centred and overflowing equally | none (boxes: group 32 tall as baseline). |
| EntCheckbox | `M3Checkbox` (+ `KitCheckboxField` for label + helper) | table: 46x46 layout box (48 dp glyph/target overflow); unselected stroke `on-surface-variant`; labelled: 46 dp row, label +2 dp, helper line composed below, indented 48 | box glyph from M3 (18 dp, radius 2). |
| EntMenu | `M3Menu` (+`M3MenuItem`) | `groups`, `width={143}`; paper `surface-container`, 4 dp radius, 8 dp padding, 24 dp glyph + 12 dp gap, label body-large; `destructive` -> `data-kit-destructive` + error ink via kit-overrides | Role label is the library default "Menu". Later table rows paint over the menu (source defect, §2.13). |
| EntSegmentedButtons | `M3SegmentedButton` via `KitSegmentedButtons` | density `'-2'` (40 dp); segments hug their content (override), 20 dp check | Own text is the label span (box differs from the baseline `button`). |
| EntList / EntListItem / EntListSubheader | **composed** `KitList / KitListItem / KitListSubheader` | avatar disc is a local 40 dp `div` (title-medium, weight 500) | none beyond glyphs. |
| EntTabs | `M3Tabs` **`variant="secondary"`**, `layout="label"`, `configuration="scrollable"`, uncontrolled `defaultIndex` + `onChange(index)` | tab padding 8, min-width 90, indicator 3 dp with 3/3/0/0 radius spanning the tab, 1 dp margin below (MUI Tabs root border), badge label as node (cast) | Tab/label text lives in a span inside the tab `button` (landmark boxes differ); tablist label is the library default "Tabs". |
| EntTabPanel | **composed** `KitTabPanel` | `value,style` | dangling `aria-labelledby` (also in source, §2.8). |
| EntSideSheet | `M3SideSheet` (`type="modal" presentation="inline" showActions={false}`) inside a wrapper carrying the 1 px divider | header 88 dp (24/24/16/24, centred, 8 dp gap), title on-surface, start-corner radius 16, width 360 | "Close" button label (Ent "Close Customer"). |
| EntSplitButton | `M3SplitButton` + **composed menu** `KitSplitButton` | joined 40 dp pill (gap 0, 20 dp outer radius, 40 dp menu half, 16 dp label padding + 1 dp divider) | Chevron glyph is M3's `KeyboardArrowDown` (22 dp). |
| EntCard | `M3Card` + padded body (`cardBody()`: 16, **17 for outlined** to absorb MUI's layout-taking border) | `variant`, `style` | none. |
| EntCardHeader / EntCardActions | **composed** | — | none. |
| EntProgress | `M3LinearProgress` in a measuring host `KitProgress` | `value,label` | M3 look: 2 dp frame inset, 6 dp gap between bar and track, stop dot inside the track (Ent: flush bar + separate dot). **Irreducible** (library design). |
| EntTooltip | **composed** `KitTooltip` + `M3Tooltip` | 500/150 ms delays, hover+focus, Escape, `aria-describedby` | not covered by a baseline state. |
| EntIcon | `M3Icon` | `name,size,color` | glyph shapes (accepted). |
| EntSwitch | `M3Switch` + **composed row** `KitSwitch` | `icon={checked}`, 52 dp wide button, `aria-labelledby` | none measured. |
| EntRadio / EntRadioGroup | `M3RadioGroup` | label -4 dp (to +48) | 24 dp glyph vs Ent 20 dp (glyph); legend is a span (key mismatch only). |
| EntSlider | `M3Slider` (`size="xsmall"`) + **composed label row** `KitSlider` | `onChange(number)`, `stopCount=(max-min)/step+1` | M3 expressive slider: 6 dp gap around the handle, 2/16 dp split corners, end-stop dots, per-half stop distribution (12 dots vs 11). **Irreducible** (library design). |
| EntDatePicker | **composed** `KitDatePicker` from `M3CalendarCell`, `M3IconButton`, `KitButton` | props unchanged (hard-coded by the kit); `minmax(0,1fr)` columns; day numerals 16/24/400 via kit-overrides | Day numbers are in a span inside the 40 dp button (the 30 `1..30` landmarks differ structurally). |
| EntCarousel | not used | — | imported but unused in the source (`DashboardScreen.jsx:1`). |

---------------------------------------------------------------------------------------------------------------

## 2. Source defects found (all PRESERVED, none fixed)

1. `SettingsScreen.jsx:36` — `fontSize: 'var(--md-sys-typescale-body-medium)'`: undefined custom property -> invalid at computed-value time ->
   paragraph inherits 16 px. Emitted verbatim in `SettingsScreen.tsx` (baseline and port agree).
2. `DashboardScreen.jsx:1` — `EntCarousel` imported, never used. Not imported in the port.
3. `DataTableWorkspace.jsx:97,112` — checkboxes with `label=""` -> unnamed controls (baseline a11y/name errors). Same.
4. `DataTableWorkspace.jsx:113` — row link 83x16, below 48 dp (baseline touch-target errors). Same.
5. `index.html:52-56` — toast wrapper asks for `left:104`, but the MUI Snackbar inside is itself `position:fixed; left:24; bottom:24`, so 104 never
   took effect. **Reproduced as rendered (left 24 / bottom 24)** per the lead's decision; derived from the code, no baseline toast state.
6. `components/lists/EntList.jsx` (`EntListItem`) — selected row: MUI's `.Mui-selected` rule beats the `sx` container, so an **unhovered** selected row
   paints primary @ 10 % (`records*`, `settings`); a selected row **under the pointer** (`settings-general/billing/access`) is the solid
   secondary-container (`&&:hover` pins it) + the 8 % layer. Both reproduced (`KitListItem` + `[data-kit-selected]:hover`).
7. `mui/mui-m3-theme.js:214` (`MuiListSubheader`) — `lineHeight:'56px'` overwritten by the `titleSmall` spread (20 px): labels sit at the top of a 56 dp
   box. Same in `KitListSubheader`.
8. `EntTabPanel` — `aria-labelledby="tab-<value>"` points at ids no tab carries. Kept.
9. `ListDetail.jsx:71-73` — input chips' `onRemove={() => {}}`, "Add tag" has no handler. Kept.
10. `ListDetail.jsx:111-113` — side-sheet metrics hard-coded and identical for every customer. Kept.
11. `EntNavigationRail` (selected item) — label colour `secondary.onContainer`, but the label is not on the pill: in both high-contrast schemes
    that role is the extreme dark/light value, so the label is effectively invisible (baseline `invoices-*-darkHc/lightHc`; JSON: computed colour
    0,0,0 on 20,18,24 in darkHc, 255,255,255 on 253,247,255 in lightHc). **Deliberately not reproduced:** light/dark use the baseline colour
    (on-secondary-container), the two HC schemes use M3's `secondary` (rule in `kit-overrides.tsx`). Therefore the HC rail label differs from the baseline
    by design (small area; included in the HC numbers above).
12. `DashboardScreen.jsx:49-51` — "Sorted by days overdue" lists `ROWS.slice(0,4)` in id order incl. Sent/Paid/Draft. Kept.
13. `DataTableWorkspace.jsx:120-130` — row menu has no `onClose` (no Escape/click-away) and is clipped by the table wrapper (`overflow:hidden`, line 92);
    in addition each `tr.md-state-layer` is `isolation:isolate`, so **later rows paint over the open menu and intercept clicks on its lower items**
    (Playwright cannot click "Duplicate" with 7 rows; the baseline PNG shows row 2's ⋮ over the menu). Same stacking in the port. In the baseline the
    Delete item is `error`-coloured (JSON only; clipped in every PNG): reproduced via `data-kit-destructive`.
14. `DataTableWorkspace.jsx:138-141` — pagination cosmetic (hard-coded 240). Kept.
15. `DataTableWorkspace.jsx:110` — `aria-selected` on `<tr>` of a plain table. Kept.
16. `SettingsScreen.jsx:56` — `limit.toLocaleString()` uses the runtime locale (all other money formats pin `en-US`). Kept.
17. `SettingsScreen.jsx:60,65-74,79` — date picker hard-coded and inert; `Discard` no handler; value-without-onChange fields (read-only in the source). Kept.
18. `index.html:31-32` — after opening an invoice the title reads "Invoice 4821", but the rail's Records item calls `go('records')` which clears `openId`
    (title reverts, selection stays). Kept.
19. Baseline `invoices-selected-*` was re-captured by the lead and now shows the bulk toolbar; the port matches it (0.14 % / 0.20 %).

---------------------------------------------------------------------------------------------------------------

## 3. Deviations from the source (non-1:1) and why

* `window.*` globals -> imports; `EntCarousel` dropped; callbacks of `KitTextField` / `KitSearch` / `KitSlider` receive the value, not an event.
* **`kit-overrides.tsx`** (rendered once, scoped under `.kit-ec`): ~50 CSS rules keyed on the library's own `data-m3-*` attributes, each commented with what
  the M3 component pins and what the baseline renders. They are needed because `M3*` components accept no `className` and pin sizes inline (`!important`).
  Groups: typeface, rail (+hover, badge, HC label), button label box, segmented hugging, tabs, split button, side-sheet header, checkbox, chips, menu,
  text field, calendar numerals, radio/checkbox label offsets, list-row hover. **The one rule that is a bug workaround, not styling:**
  `.kit-ec svg *{pointer-events:none}` (see §4, M3Icon).
* **Typeface:** `.kit-ec *:not(.material-symbols-rounded):not(svg){font-family:var(--md-ref-typeface-plain)}` — several M3 components force
  `theme.typography.fontFamily` ("Google Sans Text", falls back to Roboto); the baseline is Roboto Flex everywhere.
* **Geometry overrides in adapters (lead's decision #1):** `KitButton` 40 dp / 16-12 dp padding; `KitIconButton` 48 dp Box + 40 dp button; checkbox 46 dp
  layout box; chip group 32 dp; side sheet in a wrapper with the divider; tabs `secondary` variant; `cardBody` 17 dp for outlined; list item selected
  fill per §2.6.
* **Tab badge cast** (`ListDetail.tsx`, `as unknown as string`) and `cloneElement` in `KitTooltip` are the only bypasses of declared M3 types.
* **Toast** reproduces the rendered MUI position (§2.5). **Dialog** is a portal, client-only, with root class `kit-ec` so the scoped rules apply there.
* `KitProgress` renders nothing until measured (SSR/first paint). `KitSwitch` adds `aria-labelledby`.
* No colour literals; the scrim, tab dividers, menu/underline mixes are `color-mix()` of tokens.
* Not done on purpose: glyph shapes (lead: accepted); `M3CalendarMonth` not used (lead: leave library alone); no library files edited.

---------------------------------------------------------------------------------------------------------------

## 4. What cannot be closed, and library observations

**Irreducible with the current M3 components (and why):**
* *Text-keyed landmark boxes (the harness matches by the element's **own text**)*: the text sits one element deeper in M3 than in Ent for tab labels, segmented
  labels, split-button label half, calendar day numbers (30 on `settings-billing`), `M3Badge` count, text-field labels/helper, and rail destinations' icon
  ligature spans (the baseline has a `<span>settings</span>` icon; an SVG has no text, so keys like `settings#1`/`notifications#1` mis-pair with
  the labels). Painted pixels match; the boxes cannot unless the library emitted the text on the same element. This is why `settings-*` show 59–73 %
  boxes-in-tolerance while their pixel diff is 0.13–0.48 %.
* Progress and slider look (library design, §1). Radio glyph 24 vs 20 dp. Filled-text-field computed label size (12 vs 16 px, MUI scales).
* Empty outlined field with a start icon (dialog "Amount"): no floated label / placeholder in `M3TextField`.
* Glyph shapes (accepted).
* HC selected rail label (§2.11, deliberate).

**Library defects found (not changed — outside this folder):**
* **`M3Icon` re-sets `<svg>` innerHTML on every render** (observed with a MutationObserver: the glyph `<path>` is removed/re-added on every hover/press
  state change of its parent control). A real click whose pointerdown lands on a painted glyph pixel has a removed target at pointerup and Chrome
  drops the `click` — **M3IconButton / M3Fab / M3RailItem / chip-remove buttons ignore clicks that start on the glyph itself**, including Playwright's
  centre-of-element clicks (it made the `Hide details panel` / `Archive` / row-menu steps silently do nothing). Workaround here: `pointer-events:none`
  on SVG children. Proper fix: memoise the `dangerouslySetInnerHTML` object / render `<path>` as React children.
* `M3CalendarMonth` is not exported from the barrel; `M3Tabs` `useLayoutEffect` SSR warning; `M3TextField` module-level id counter (hydration mismatch if
  SSR'd); `M3Icon.jsx` has no React import (automatic runtime only); `M3Dialog` has no children slot; `M3NavigationRail` hard-wires its FAB;
  `M3ListItem` cannot take custom leading icon/avatar initials or `onClick`; `M3MenuItem` has no destructive treatment; `M3Tabs` has no badge slot;
  `M3LinearProgress` needs a pixel width; `M3Switch` without `label` forces `aria-label` "On"/"Off"; `M3SegmentedButton` is `width:100%` with equal
  `flex:1 1 0` segments and an ellipsising label (truncates to "Comfo…" when hugged); `M3Button sm` is 48 tall with a 40x40 icon slot; M3 components
  set `fontFamily: theme.typography.fontFamily` ("Google Sans Text") inline.
* React: an inline `<style>` with a text child is HTML-escaped on the server (`>` -> `&gt;`), which `<style>` does not decode: `kit-overrides` uses
  `dangerouslySetInnerHTML`.

**Questions for the lead:** none blocking. Please fix H1 (tailwind content) in the host so the embed fills the viewport without the harness injection.
