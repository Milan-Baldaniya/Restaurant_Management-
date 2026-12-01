# Specimens: port notes

Source: the legacy `src/design-system/page.tsx` snapshot (1,398 lines, one `DesignSystemPage` component). The 24 specimen
blocks of tiers 1-7 were cut out of it by line range with a script (so the JSX is byte-for-byte the legacy text, only
dedented 14 columns), each became one exported component, and the page-level state each block used moved inside it.
Tier 8 (templates) and all page chrome were not ported.

## What moved where

Legacy line ranges are the block's outer `<div ...>` ... `</div>` in the snapshot.

| Legacy lines | Block | Module | Component |
|---|---|---|---|
| 487-527 | 1.1 M3 Semantic Color Palette | `tier1-foundations.tsx` | `Spec_1_1_Colors` |
| 530-561 | 1.2 Elevation Levels (0-5) | `tier1-foundations.tsx` | `Spec_1_2_Elevation` |
| 564-599 | 1.3 Shape & Corner Radii | `tier1-foundations.tsx` | `Spec_1_3_Shape` |
| 602-678 | 1.4 Multi-Script Typography | `tier1-foundations.tsx` | `Spec_1_4_MultiScript` |
| 686-705 | 2.1 Buttons (Five Emphases) | `tier2-actions.tsx` | `Spec_2_1_Buttons` |
| 708-724 | 2.2 Icon Buttons & Toggles | `tier2-actions.tsx` | `Spec_2_2_IconButtons` |
| 727-742 | 2.3 Floating Action Buttons (FAB) | `tier2-actions.tsx` | `Spec_2_3_Fabs` |
| 745-782 | 2.4 Segmented & Split Buttons | `tier2-actions.tsx` | `Spec_2_4_SegmentedSplit` |
| 790-812 | 3.1 Text Fields | `tier3-inputs.tsx` | `Spec_3_1_TextFields` |
| 815-867 | 3.2 Selection Controls | `tier3-inputs.tsx` | `Spec_3_2_SelectionControls` |
| 870-893 | 3.3 Continuous Sliders | `tier3-inputs.tsx` | `Spec_3_3_Sliders` |
| 896-932 | 3.4 M3 Filter & Assist Chips | `tier3-inputs.tsx` | `Spec_3_4_Chips` |
| 940-978 | 4.1 App Bars & Tabs | `tier4-navigation.tsx` | `Spec_4_1_AppBarsTabs` |
| 981-1008 | 4.2 Navigation Rail (80dp) | `tier4-navigation.tsx` | `Spec_4_2_NavRail` |
| 1011-1025 | 4.3 Navigation Drawer Items | `tier4-navigation.tsx` | `Spec_4_3_NavDrawerItems` |
| 1033-1074 | 5.1 Cards (Elevated, Filled, Outlined) | `tier5-containment.tsx` | `Spec_5_1_Cards` |
| 1077-1142 | 5.2 Modals & Sheets | `tier5-containment.tsx` | `Spec_5_2_ModalsSheets` |
| 1145-1161 | 5.3 Dividers & Surfaces | `tier5-containment.tsx` | `Spec_5_3_Dividers` |
| 1169-1195 | 6.1 Badges & Tooltips | `tier6-feedback.tsx` | `Spec_6_1_BadgesTooltips` |
| 1198-1218 | 6.2 Progress & Loading Indicators | `tier6-feedback.tsx` | `Spec_6_2_Progress` |
| 1221-1243, 1255 | 6.3 Skeletons & Snackbar Toast | `tier6-feedback.tsx` | `Spec_6_3_SkeletonsSnackbar` |
| 1245-1254 | page-level snackbar render | `shared.tsx` | `SnackbarProvider` |
| 1263-1314 | 7.1 Enterprise Data Table | `tier7-data-display.tsx` | `Spec_7_1_DataTable` |
| 1317-1345 | 7.2 Lists & Avatars | `tier7-data-display.tsx` | `Spec_7_2_ListsAvatars` |
| 1348-1373 | 7.3 Data Analytics Visualization | `tier7-data-display.tsx` | `Spec_7_3_Charts` |

Other files: `specimenMeta.ts` (pure data + mapping), `registry.tsx` (`SPECIMENS`, `SpecimenView`, `TierView`),
`index.ts` (re-exports), `shared.tsx` (snackbar plumbing). Check script: `scripts/check-card-specimens.mjs`.

State that moved into the block that used it (legacy `useState` at lines 118-134):

| Legacy state | Now lives in |
|---|---|
| `btnCounter` | 2.1 |
| `segmentedChoice` | 2.4 |
| `textInput` | 3.1 |
| `checkboxState`, `radioState`, `switchState` | 3.2 |
| `sliderValue` | 3.3 |
| `activeFilters` | 3.4 |
| `selectedTabIndex` | 4.1 |
| `dialogOpen`, `sheetOpen` | 5.2 |
| `snackbarOpen`, `snackbarMessage` | `SnackbarProvider` in `shared.tsx` (see below) |

## Behavioural changes

None to what a block renders or how it reacts, with one structural exception, the snackbar.

The legacy page had one snackbar at page level. 2.4 ("Publish Record" split button), 3.4 ("Download Schema" chip) and 5.2
(dialog confirm, which also sets the message) opened it; 6.3 set its message and the page rendered it as a fixed
bottom-left toast. Independent components cannot share that `useState`, so it is now context:

- `SnackbarProvider` (shared.tsx) holds `snackbarOpen` / `snackbarMessage` (same initial text) and renders the toast
  with the legacy JSX (`position: 'fixed', bottom: 24, left: 24, zIndex: 1000`, action "Dismiss").
- The four blocks that use it call `useSnackbar()` and keep the legacy calls (`setSnackbarOpen(true)`,
  `setSnackbarMessage('...')`) unchanged. They are exported wrapped in `withSnackbarScope`, which joins the surrounding
  provider (one toast per `TierView` / `SpecimenView`, like the page) or creates its own when the block is mounted alone.
- Difference from legacy: the toast used to be rendered by tier 6, so with the sidebar filtered to tier 2, 3 or 5 the
  triggers did nothing visible (a legacy quirk). Now the toast shows wherever any specimen is mounted. In the "All
  tiers" view the behaviour is identical.
- Consequence for meta: 6.3's JSX no longer contains `<M3Snackbar`, yet `components` for 6.3 lists `M3Snackbar` because
  the block is the snackbar demo and its trigger mounts it.

## Not ported (page chrome the lead replaces)

- header, search box (`searchQuery`), theme `<select>` and its `useEffect` that sets `data-theme`, `data-color-scheme`,
  `data-contrast` and the `dark` class on `<html>`; the sidebar and `activeTier` filter; `TIERS` metadata and the tier
  section headers/chips; Tier 8 (template cards).
- The legacy page root supplied `background`, `color` and `font-family` (`var(--md-sys-color-surface)`,
  `--md-sys-color-on-surface`, `--md-ref-typeface-plain`) which the blocks inherit (e.g. the plain text in 5.3 and the
  `<td>` text in 7.1). The host shell must provide the same inherited context (DsThemeScope or similar).
- `data-testid="m3-contrast-surface"` stays on the page root, not on a block. No block carried its own test id.

## Colour literals

Zero added. The four hits a `#hex|rgb(|hsl(` grep finds were already in the legacy page and are copied unchanged:
`text: '#ffffff'` in 1.1 (Outline swatch label), `backgroundColor: 'rgba(0,0,0,0.4)'` twice in 5.2 (dialog and
bottom-sheet scrims), and `&#10003;` in 3.4 (an HTML entity, not a colour). The first three break the repo's
"zero colour literals" rule (AGENTS.md); they were left because the brief says not to change legacy styling.

## Card -> specimen mapping rationale

`specimenIdsForCard(card)` (specimenMeta.ts), result sorted by specimen id, 1-6 ids:

1. Rule (a), component intersection. A specimen matches when its `components` intersect `card.m3`.
   Subject matches (weight 2) outrank incidental ones (weight 1: a helper control inside another block, listed in the
   `INCIDENTAL` table, e.g. the buttons inside the 5.1 cards). **Refinement beyond the brief:** if the card has at
   least one subject match, incidental-only matches are dropped, otherwise "Common buttons" would also show Cards,
   Modals, Badges and Skeletons because they contain a button. Set `KEEP_INCIDENTAL_MATCHES_ALWAYS = true` for the
   strict literal rule; ranking and the cap of 6 apply either way.
2. Name hints (`NAME_HINTS`, matched on the card name only): "drawer" adds 4.3, "standard drawer"/"side sheet" adds 5.2,
   "avatar" adds 7.2. The legacy blocks never render `<M3NavigationDrawer>`, `<M3SideSheet>` or `<M3Avatar>`, so rule
   (a) alone would map the two drawer cards to button blocks only.
3. Rule (b), only when 1 and 2 give nothing: first matching `FALLBACK_RULES` entry on the lower-cased name (or name +
   subtitle for date/time pickers), then `TIER_RULES` on `path` + `group`.
4. Rule (c): `DEFAULT_IDS` (first specimen of each component tier), so the result is never empty.

Fallback decisions (39 of the 54 live cards):

| Card(s) | Specimens | Why |
|---|---|---|
| Components: Actions; All buttons overview; M3 Kit "Buttons & actions" | 2.1-2.4 | whole actions tier |
| Components: Communication | 6.1-6.3 | feedback tier (snackbar, tooltips, progress, loading) |
| Components: Containment | 5.1-5.3 | containment tier |
| Components: Lists | 7.2, 5.3 | lists live in 7.2, dividers in 5.3 |
| Components: Inputs | 3.1-3.4 | inputs tier |
| Components: Selection | 3.2-3.4 | checkbox/radio/switch, slider, chips; text fields left out |
| Components: Navigation | 4.1-4.3, 6.1 | navigation tier + badges (named in the subtitle) |
| Components: Layouts | 4.1-4.3, 5.1-5.3 | navigation + containment (six, the cap) |
| Components: Icon, Theme provider; Kit "Icons"; Library foundations | 1.1-1.4 | foundations tier. The legacy page has no icon specimen, so icon pages show the token specimens; 2.2 (icon buttons) is the closest live icon demo if a better fit is wanted |
| Kit "Expressive shape set" | 1.3 | the shape specimen |
| Kit "Containment, lists & dividers" | 5.1-5.3, 7.2 | containment + lists |
| Kit "Navigation, inputs & communication" | 3.1, 3.4, 4.1, 4.2, 6.1, 6.3 | two inputs, two navigation, two feedback (cap 6) |
| Kit "Navigation drawer, utilities & avatars" | 4.3, 7.2 | drawer items + lists & avatars |
| Kit "Building blocks", Showcase "Kitchen sink" | 2.1, 3.1, 4.1, 5.1, 6.1, 7.1 | first specimen of each component tier. Seven tiers, cap 6: foundations (tokens, not components) is the one dropped |
| Enterprise console | 4.1, 4.2, 5.1, 7.1, 7.2, 7.3 | app bar + rail shell, KPI cards, data table, list-detail, charts |
| Button groups | 2.1, 2.4 | buttons + segmented/split |
| Segmented button / Toggle buttons | 2.4 / 2.2 | closest block |
| Charts / Data table / Carousel | 7.3 / 7.1 / 5.1 | legacy 7.3 and 7.1 are hand-drawn, not `M3Chart` / `M3DataTable`; cards is the nearest containment block for a carousel |
| Menu item | 4.3, 7.2 | row items with state layers |
| Checkbox, Radio | 3.2 | selection controls |
| Suggestion / Input chip, Chip group | 3.4 | chips |
| Calendar cell, Hour cell, Hour line, Year cell, Time fields, Menu button (date & time picker building blocks) | 3.1-3.4 | no picker specimen exists; the inputs tier stands in |

Known weak spots, stated plainly: the picker building blocks, Icon, Icons and Theme provider cards map to specimens that
are only loosely about them because the legacy page never demonstrated those components.
