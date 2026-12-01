# Template port notes (Pass A)

Faithful React ports of the 8 templates in `templates/<slug>/<File>.dc.html` of the Enterprise M3 Design System.
Source root: `D:\dev\design system\Enterprise M3 Design System\templates\`. Line numbers below are lines of the
`.dc.html` file named in each heading (`support.js:NNN` = the generated runtime in the same folder, identical
across the 8 folders).

Files in this folder:

| File | Purpose |
|---|---|
| `<slug>/<Name>.tsx`, `<slug>/index.ts` | The 8 ports (`'use client'`, named + default export, `<Name>Props`, `<NAME>_PROPS` metadata mirroring `data-props`). |
| `index.ts` | `TEMPLATES` registry (order as in the brief) + re-exports of `TemplateProp`, `TemplateEntry`, `TemplateSlug`. |
| `types.ts` | The three registry types (separate module so a template can type its metadata without importing the registry). |
| `dc-runtime.tsx` | `Interp` and `ScHost`: two 6-line helpers that reproduce DOM the template runtime emits (see appendix). |
| `console-screen/EntCompat.tsx` | Local replicas of the `Ent*` components `console-screen` uses (section 2). |

Prerequisites the ports assume from the host app (same as the baseline page had): the `tokens/*.css` set loaded
(`--md-sys-*`, `--md-ref-typeface-plain`), `tokens/base.css` (`*{box-sizing:border-box}`, `body{margin:0}`), and the
M3 theme provider mounted (every `M3*` component calls `useM3Theme()`).

---

## 1. Per template: `x-import` -> `@/design-system`

`EnterpriseM3DesignSystem_f15523.<X>` maps 1:1 to the `@/design-system` export of the same name for every `M3*`.
Nothing is unmappable in the 7 M3 templates. Attribute semantics: `attr="{{ expr }}"` passes the raw value (number,
boolean, array, function); a plain `attr="2"` passes the string `"2"`; `hint-size` is dropped.

### error-page (`ErrorPage.tsx`)
| Source | Export | Props |
|---|---|---|
| `M3Icon` | `M3Icon` | `name={glyph}` (`Search` / `Cancel` / `Language` / `Error`), `size={40}` |
| `M3Button` x2 | `M3Button` | `variant="text" label={secondaryLabel}`; `variant="filled" label={actionLabel}` |

### dashboard (`Dashboard.tsx`)
| Source | Export | Props |
|---|---|---|
| `M3NavigationRail` | `M3NavigationRail` | `items`, `selectedIndex={2}`, `label="Workspace"`, `height="100vh"` |
| `M3Button` | `M3Button` | `variant="tonal" showIcon icon="Download" label="Export report"` |
| `M3Skeleton` x3 | `M3Skeleton` | `shape="rect" animation="wave" height={280 / 280 / 320}` (loading only) |
| `M3Chart` x2 | `M3Chart` | `type="bar" title series categories`; `type="donut" title series height={220}` |
| `M3DataTable` | `M3DataTable` | `caption columns rows density={-2}` (source passes the string `"-2"`; the table only multiplies it, `row + density * step`, so the number is equivalent) |

### form-page (`FormPage.tsx`)
| Source | Export | Props |
|---|---|---|
| `M3TextField` x4 | `M3TextField` | `variant={fieldVariant} label supportingText error={showErrors}` (Phone: no `error`, `supportingText="Optional"`) |
| `M3RadioGroup` | `M3RadioGroup` (module `M3Radio`) | `label name="billing-cycle" options value onChange` |
| `M3Switch` | `M3Switch` | `label id="form-email-invoices" selected onChange` |
| `M3Button` x2 | `M3Button` | `variant="text" label="Cancel"`; `variant="filled" label="Create customer"` |

### list-page (`ListPage.tsx`)
| Source | Export | Props |
|---|---|---|
| `M3NavigationRail` | `M3NavigationRail` | `items selectedIndex={navIndex} onSelect={setNav} label="Workspace" height="100vh"` |
| `M3Button` | `M3Button` | `variant="filled" showIcon icon="Add" label="Create invoice"` |
| `M3TextField` | `M3TextField` | `variant="outlined" label="Search invoices" leadingIcon showSupporting={false}` |
| `M3FilterChip` x3 | `M3FilterChip` | `label showTrailingIcon` |
| `M3DataTable` | `M3DataTable` | `caption columns rows selectable bulkActions pagination defaultSort opState density stateIcon="Archive" stateText stateActionLabel` |

### record-detail (`RecordDetail.tsx`)
| Source | Export | Props |
|---|---|---|
| `M3NavigationRail` | `M3NavigationRail` | as list-page |
| `M3Button` x3 | `M3Button` | `variant="text" showIcon icon="ArrowBack"`; `variant="tonal" icon="Edit"`; `variant="outlined" icon="Send"` |
| `M3IconButton` | `M3IconButton` | `icon="MoreVert" label="More actions"` (no `generation`/`size`: library defaults filled / md, as in the baseline) |
| `M3Tabs` | `M3Tabs` | `variant="secondary" configuration="fixed" layout="label" tabs defaultIndex={0} ariaLabel="Record sections"` |

### settings-page (`SettingsPage.tsx`)
| Source | Export | Props |
|---|---|---|
| `M3NavigationRail` | `M3NavigationRail` | `items selectedIndex={3} label height` (no `onSelect`) |
| `M3Tabs` | `M3Tabs` | `... defaultIndex={1} ariaLabel="Settings sections"` |
| `M3ListItem` x5 | `M3ListItem` | `condition="2" leading="none" trailing="switch" supportingText headlineText supportingLineText selected onToggle selectionOwner="row" interactive showDivider density` |

### wizard (`Wizard.tsx`)
| Source | Export | Props |
|---|---|---|
| `M3TextField` x2 | `M3TextField` | `variant="outlined" label supportingText` |
| `M3RadioGroup` | `M3RadioGroup` | `label="Billing cycle*" name="wizard-cycle" options value onChange` |
| `M3Switch` | `M3Switch` | `label id="wizard-email" selected onChange` |
| `M3Button` x3 | `M3Button` | Back `variant="text" showIcon icon="ArrowBack" onClick`; Cancel `variant="text"`; Next `variant="filled" label={nextLabel} onClick` |

### console-screen (`ConsoleScreen.tsx`): see section 2.

---

## 2. `console-screen`: `Ent*` replicated locally (`console-screen/EntCompat.tsx`)

The baseline was rendered with the `Ent*` wrappers (MUI-based, `components/**/Ent<Name>.jsx` in the source tree). The
first pass mapped them to the nearest `M3*` components (`M3NavigationRail`, `M3AppBar`, `M3Button`, `M3Toolbar`,
`M3IconButton`); measured against the baseline that was **2.65 % differing pixels, 0/11 landmark boxes within 2 px,
75.8 % computed styles equal**. No `M3*` component can reach the Ent geometry (M3 rail is 96dp with a hard-wired FAB;
`M3AppBar` reserves a 48dp leading box and has no `<h1>`; `M3Button` sm is 48dp tall with a 40dp icon slot and wraps its
label in a `<span>`; `M3Toolbar` is a fixed 412dp bar), so the second pass reproduces the Ent DOM locally, from
`--md-sys-*` tokens, the system's `.md-state-layer` / `.md-truncate` classes, and `M3Icon` / `M3IconButton` for glyphs.
All `x-import` wrapper divs (`ScHost`) are kept, including the one for `EntThemeProvider`.

| Source (`Ent*`) | Port | What it reproduces |
|---|---|---|
| `EntThemeProvider` | `ScHost` (layout-inert wrapper) + body typography on the root div | The provider renders no DOM of its own; its `CssBaseline` gave `<body>` the bodyLarge type (16/24, tracking 0.5) that every un-sized element inherits (`p` line-height 24, `h2` letter-spacing 0.5). Applied on the root div via `--md-sys-typescale-body-large-*`, because the host body is body-medium 14/20 (that alone shifted subtitle and content lines by 4px). |
| `EntNavigationRail` | `ConsoleNavigationRail` | `<nav aria-label="Main">` 80 wide, padding 12/0, gap 12; destinations are `<a href="#" aria-current>` 80x66 (padding 8/0, gap 2, radius 12) with a 56x32 `secondary-container` pill, `M3Icon` 24, label-medium `<p>` (weight 600 when selected), MUI-style standard badge (16 high, `0 6px` padding, `error` / `on-error`, translated 50 %/-50 % onto the pill's top-right corner). Hover / focus / pressed via `.md-state-layer`. No menu button or FAB, as in Ent. |
| `EntAppBar` | `ConsoleAppBar` | Sticky `<header>` on `surface`, 64dp toolbar row (padding-inline 16, gap 8), `<h1 class="md-truncate">` in title-large (so the page keeps its `h1`), empty actions slot. |
| `EntButton` (filled / tonal, small) | `ConsoleButton` | `<button>` 40 tall, pill, padding 6/16, label-large, icon 20 with a 4px end margin, **label as the button's own text node** (as MUI renders it). `primary`/`on-primary` and `secondary-container`/`on-secondary-container`. |
| `EntToolbar` | `ConsoleToolbar` | Paper on `surface` > `<div role="toolbar" aria-label>` min-height 64, gap 8, padding-inline 16. The source's `background: surface-container; border-radius: 12px` never reached it (D1) and is not applied. |
| `EntIconButton` (standard, small) | `ConsoleIconButton` = `M3IconButton generation="standard" size="sm"` | 40 container in a 48 target, 24 glyph. Geometry matches; the only M3 component still used besides `M3Icon`. |

Icons: names are passed exactly as in the source (`receipt_long`, `folder_open`, `monitoring`, `settings`, `add`,
`filter_list`, `sort`, `download`) and resolved by `M3Icon` (the full map is registered at import; the 5 not in the kit by
`ui_kits/enterprise-console/kit-icons`, imported for its side effect only here).

**Font.** The baseline text is **Roboto Flex** (the system's `--md-ref-typeface-plain`). The host app does not load it:
`tokens/fonts.css` carries an `@import url(fonts.googleapis.com ... Roboto+Flex ...)` that does not survive the Next CSS
pipeline, and `layout.tsx` only links `Roboto` (next/font) and Material Symbols. The stack therefore falls back to Roboto,
whose glyphs are 8-11 % wider (probe in the dev page: "Accounts receivable" 28px = 260.9 px in Roboto vs 242.3 px in
Roboto Flex; baseline 242.3). `ConsoleScreen` therefore renders a `<link rel="stylesheet">` for Roboto Flex itself. It is
redundant, and safe to delete, once the host loads the face (a `<link>` in `layout.tsx` would do; this also affects
`ui_kits/enterprise-console` and any other consumer of `--md-ref-typeface-plain`). The 7 `M3*` templates are unaffected:
they hard-code `Roboto,sans-serif`.

### Measured result (light mode, `default-light`, harness `compare.cjs`)

| | first pass (M3* mapping) | now (local Ent replica) |
|---|---|---|
| differing pixels (>16/255) | 2.65 % | **0.06 %** (PASS, bar 0.5 %) |
| landmark boxes within 2 px | 0/11 | **10/11 (91 %)** (bar 80 %) |
| computed styles equal (9 props) | 75.8 % | **96 %** |

Only one matched box is out of tolerance and it is a harness key collision, not a layout difference: the baseline's
Material Symbols icons are text-bearing `span`s (`receipt_long`, `folder_open`, `monitoring`, `settings`, `add`,
`filter_list`, `sort`, `download`) while the port draws SVG glyphs, which carry no text. 8 baseline icon landmarks
therefore have no counterpart (unmatched, not counted), and the 4th rail icon's key `settings#1` pairs with the port's
"Settings" label instead (box 24x24 at y=258 vs label 49x16 at y=288, plus the 4 style fields that follow from it: font
family/size/weight/line-height). Every real text landmark (rail labels, badge, `h1`, `h2`, subtitle, both buttons,
content paragraph) is exact to 0.1 px.

Remaining differences, all in icon glyphs: SVG glyphs (`@mui/icons-material` Rounded geometry for the 5 kit extras) versus
the Material Symbols *Rounded font* the baseline drew, and the baseline switches the font's `FILL` axis for the selected
rail item whereas `M3Icon` has no fill axis. The `monitoring` glyph is the visibly different one (square-bar chart vs a
trend line). Rendering the glyphs with `<span class="material-symbols-rounded">name</span>` (font already linked in
`layout.tsx`, class in `tokens/fonts.css`) would close both the pixels and the 8 unmatched landmarks, at the cost of
leaving the system's SVG icon map; not done, flagged for the lead.

Dark mode was rendered once as a sanity check (`port-T-dark`): all colours follow the scheme tokens.

---

## 3. Source defects found (PRESERVED, not fixed)

### All templates
- **D1, `x-import` `style` is almost entirely discarded by the runtime** (`support.js:445-466`, `702-704`, `725-731`):
  only `position left right top bottom inset width height z-index transform` survive, and they land on a wrapper
  `<div class="sc-host-x">`, never on the component. Every other declaration is silently dropped. Net effect, all visible
  in the baseline: the form/wizard fields are not 100 % wide (they are the component's intrinsic 210 px; only the wrapper
  is `width:100%`); the list-page search field sits in a 360 px wrapper but is 210 px wide, leaving a ~150 px gap before
  the chips; the rails never get `border-inline-end`; the tabs never get `border-bottom`; the console toolbar never gets
  its background/radius. Ported as-is via `ScHost hostStyle`; each dropped declaration is recorded in a code comment.
  Locations: ConsoleScreen:14, 25 · Dashboard:13 · FormPage:20, 22, 23 · ListPage:13, 23 · RecordDetail:13, 33 ·
  SettingsPage:13, 17 · Wizard:31, 32.
- **D2, font stack inconsistency.** 7 templates hard-code `font-family:Roboto,sans-serif` (root div, line 12 of each);
  `console-screen` uses `var(--md-ref-typeface-plain)` (= "Roboto Flex", Roboto, ...) at ConsoleScreen:13. Same system,
  two stacks. Both preserved.
- **D3, no `<main>` landmark on three templates; `<header>`/`<footer>` become page landmarks.** `ErrorPage`, `FormPage` and
  `Wizard` roots are plain `div`s (line 12) with no `<main>`. In `FormPage` and `Wizard` the `<header>` (FormPage:14,
  Wizard:14) and `<footer>` (FormPage:31, Wizard:49) sit directly under `div`s, so they expose as `banner` /
  `contentinfo` landmarks for what is only a form title and a button row.
- **D4, no behaviour behind most controls.** Buttons without handlers (ErrorPage:21-22, FormPage:32-33, RecordDetail:15,
  28-30, Wizard:54), filter chips (ListPage:24-26), search (ListPage:23), pagination (ListPage:74) and bulk actions
  (`onClick: () => {}`, ListPage:70-72) are inert.
- **D5, no undefined tokens.** All 17 colour roles used (`surface`, `on-surface`, `on-surface-variant`, `outline`,
  `outline-variant`, `surface-container(-high/-highest)`, `primary`, `on-primary`, `secondary-container`,
  `on-secondary-container`, `tertiary-container`, `on-tertiary-container`, `error-container`, `on-error-container`) and
  `--md-ref-typeface-plain` are defined in `src/design-system/tokens` for all four schemes. ListPage builds token names
  dynamically (`var(--md-sys-color-${bg})`, ListPage:36); all four values it can produce are among them.

### console-screen (`ConsoleScreen.dc.html`)
- :31 placeholder copy leaks an internal doc reference ("reference/DESIGN.md §1.6.6") into the UI.
- :44 `setPage` only moves the rail highlight: the app-bar title (:16 "Invoices") and the page content are hard-coded, so
  selecting Records/Dashboard/Settings changes nothing else.
- Uses `Ent*` components and snake_case ligature icon names (:23-28, :46-49) while the other 7 templates use `M3*` and
  PascalCase glyphs: two component/icon vocabularies in one template set.

### dashboard (`Dashboard.dc.html`)
- :25 and data :65-68 KPI labels are ALL CAPS (`OPEN INVOICES`, `OUTSTANDING`, `AVG DAYS TO PAY`, `OVERDUE`) against the
  system's sentence-case rule (known).
- :13 `selectedIndex={2}` highlights **Reports** on a screen titled "Overview"; there is no "Dashboard" destination in
  this template's rail (items :59-62), unlike console-screen's rail.
- :22-30 the KPI tiles are outside the `loading` branch: in the loading state they keep real values and only the charts and
  table become skeletons (baseline `dashboard/loading-*`). `aria-busy` is set on `<main>` (:14) but nothing gives the busy
  region an accessible "Loading" name (the skeleton docs say the host must).
- :23-29 KPI tiles are `div > p` x3 with no grouping or labelling (no `dl`, no `aria-labelledby`): a screen reader reads
  three unrelated paragraphs per tile.

### error-page (`ErrorPage.dc.html`)
- :31-34 code labels are caps (`ERROR 404`, `ERROR 403`, `OFFLINE`, `ERROR 500`), same sentence-case conflict.
- :32 permission-denied uses the `Cancel` glyph (circle-x) and :33 offline uses `Language` (globe): neither says
  "no access" / "no connection".
- :31 body says "or search for what you need" but the page offers no search.
- :21-22 recovery actions are `<button>`s with no handler/href, so "Go to home", "Go back", "Request access" do nothing.

### form-page (`FormPage.dc.html`)
- :16 copy promises "Fields validate when you leave them; the form re-checks everything on save", but there is no
  blur/save logic: error state is only the static `showErrors` prop (:42-47).
- :20, :22 the asterisk is part of the label text (`Company name*`); `M3TextField` is not told the field is required, so
  assistive tech is not told either.
- No `<form>` element (:13-36); "Create customer" (:33) is a plain button, Enter does not submit.

### list-page (`ListPage.dc.html`)
- :44 `defaultSort: issued desc` sorts the **display strings** (`'12 Aug 2026'`, `'28 Jul 2026'`), i.e. lexicographically, so
  the populated baseline is chronologically wrong (INV-2039 28 Jul first, INV-2041 12 Aug fifth). Rows (:60-67) should carry
  sortable dates.
- :18 "126 records" and :74 `pagination {1,8,126}` are static; only 8 rows exist.
- :42 `density` is a string enum (`'0' | '-2' | '-4'`) converted with `Number()`.
- :23 see D1 (150 px gap before the filter chips).

### record-detail (`RecordDetail.dc.html`)
- :33 tabs (Overview / Line items / Activity) switch nothing: the same cards render for every tab, "Overview" shows the
  "Line items" card, and there is no `tabpanel` association.
- :15 "Back to invoices" is a button, not a link; :28-30 Edit / Send / More actions have no handlers; "Send" is offered for
  Paid and Overdue records too, and the meta line (:25 "Due 26 Aug 2026") is identical for all four statuses. Status only
  changes the chip (:20-23).
- :36-41 line items are flex `div`/`span` rows, not a table or `dl`: no row/column semantics. The total (4,820.00) does equal
  the three lines.
- :20-23 four near-identical `sc-if` spans instead of a lookup (maintenance only).

### settings-page (`SettingsPage.dc.html`)
- :17 tabs (General / Notifications / Security, `defaultIndex` 1) switch nothing; Email / In-app sections always render.
- Toggle state lives only in component state (:40); nothing persists.

### wizard (`Wizard.dc.html`)
- :26 a connector `span` is emitted after **every** step, including the last: a dangling line to the right of "Review".
- :46 "going back keeps your entries" is false for step 1: the two `M3TextField`s (:31-32) are uncontrolled and are removed
  by `sc-if` when leaving step 1, so company name and VAT number are lost; only cycle and the email switch persist (:63).
- :56/:82 on step 3 the primary button reads "Create billing profile" but `next` clamps at 3 (`Math.min(step + 1, 3)`):
  there is no commit action and no success state. Cancel (:54) has no handler. Step 1 has no validation of the required
  `Company name*`.
- :18-27 the progress `nav` is built from `span`s (no `ol/li`); `aria-current="step"` is on a bare `span`.

---

## 4. Deviations from the source (non-1:1) and why

1. **`<helmet><script src="./ds-base.js">` not ported.** It loads the token CSS, the MUI 5.15.20 UMD, the M3 theme scripts
   and `_ds_bundle.js` at runtime. The host app provides tokens and theme.
2. **Root `div.sc-host` not emitted** (`support.js:1029-1105`), nor the standalone page CSS (`FULL_PAGE_CSS`,
   `support.js:132`: `html,body{height:100%;margin:0}`, `#dc-root,#dc-root>.sc-host{height:100%}`). The templates size
   themselves with `100vh` / `min-height:100vh`, so this should be layout-neutral; body margin must come from the host.
3. **`Interp` and `ScHost` helpers added** (`dc-runtime.tsx`) to reproduce the runtime's `span.sc-interp` text wrappers and
   `div.sc-host-x` component wrappers, so the DOM nests like the baseline (the baseline landmark JSON lists e.g.
   `span||ERROR 404`). `data-dc-tpl` / `data-sc-name` attributes are not emitted. If DOM parity is not wanted later, the
   only layout-relevant wrapper is `ScHost` with a `width` (FormPage x3, ListPage search, Wizard x2).
4. **State and logic.** `state` / `setState` -> `useState` (functional updates where the source used them); `renderVals`
   inlined; static data hoisted to module scope (same values, stable references for `M3DataTable`/`M3Chart` props).
   Defaulting keeps the source's `??` (so `null` also falls back).
5. **Typing.** Enum props are string-literal unions (source `tsType` is `string`); `ListPage`/`SettingsPage` `density` stays
   a string (`'0'|'-2'|'-4'`) and is cast after `Number()`. `Wizard` and `ConsoleScreen` take no props (their source has no
   `data-props`); their `*_PROPS` metadata is `{}`.
6. **`Dashboard` `density`:** string `"-2"` -> number `-2` (equivalent, see section 1).
7. **`RecordDetail`:** the four status chips use a small `chip(bg, ink)` style factory instead of four literal style objects
   (identical resulting style values and DOM).
8. **`SettingsPage`:** toggle rows are declared as `[key, title, body, divider]` tuples and mapped through the source's `row()`
   helper; produced props are identical.
9. **`console-screen`:** the `Ent*` components are replicated locally in `EntCompat.tsx` (section 2) instead of mapped to `M3*`; `EntThemeProvider` becomes a layout-inert `ScHost` plus the CssBaseline body typography on the root div; the template emits a `<link>` for Roboto Flex (removable once the host loads the face); icons are `M3Icon` SVG glyphs, not the Material Symbols font.
10. **Per-folder `index.ts`** also exports `<NAME>_PROPS`; the registry's `TemplateProp/TemplateEntry/TemplateSlug` live in
    `types.ts` and are re-exported from `index.ts` (same names, same shapes as specified).
11. Source `<!-- @template -->` name/description were copied verbatim into `TEMPLATES`.

---

## 5. Open questions

1. **Dropped `style`s (D1):** keep matching the baseline (current), or apply the evident intent (full-width fields,
   rail `border-inline-end`, tab-bar `border-bottom`, toolbar `surface-container` + 12 px radius)? That is a deliberate
   departure from the baseline and needs a decision before any pixel gate is set.
2. **DOM parity helpers:** keep `sc-interp` / `sc-host-x` wrappers in the shipped templates, or strip them once the
   geometry comparison is done?
3. **console-screen font:** the host does not load Roboto Flex (`tokens/fonts.css` `@import` is not effective, `layout.tsx` links only Roboto). Add a `<link>` for Roboto Flex to `layout.tsx` (then delete the `<link>` in `ConsoleScreen.tsx`)? Same defect degrades `ui_kits/enterprise-console` text widths.
4. **console-screen icons:** keep `M3Icon` SVG glyphs (system icon map; 10/11 boxes, 0.06 % pixels) or switch to the Material Symbols font spans the baseline used (exact glyphs, all 19 text-keyed landmarks matchable)?
5. **Theme in dark/HC capture:** the ports rely on the host theme provider for the four modes; confirm how the lead's
   harness switches modes (tokens use `[data-theme=...]`; `M3NavigationRail` etc. read the MUI scheme).
6. **SSR:** `M3RailItem` reads `window.matchMedia` in a `useMemo`, so a server render and the first client render can differ
   when the user prefers reduced motion (transition style only). Not changed here (library code).

---

## Appendix: runtime semantics settled from `support.js`

| Topic | Rule | Where |
|---|---|---|
| Attribute binding | `attr="{{ expr }}"` returns the raw value; `attr="text"` returns the string; mixed text interpolates to a string | `compileAttr` 401-412 |
| Expressions | literals (`true false null undefined`, numbers, quoted strings), `!x`, `==`/`===`/`!=`/`!==`, dotted/bracket paths only | `resolve` 205-236, `resolvePath` 263-294 |
| `hint-size`, `hint-placeholder-*` | editor hints only; `hint-size` dropped, `hint-placeholder-val` used only while streaming | 424-427, 649-653 |
| camelCase attrs (`showIcon`, `supportingText`, `onChange`) | preserved as camelCase props on x-imports; kebab names are camel-cased | 365-371, 432-435 |
| DOM event attrs (`onclick`) | mapped to React names; x-import event props (`onChange`, `onSelect`, `onToggle`, `onClick`) pass straight through | `EVENT_MAP` 317-359, 436-440 |
| `style` on DOM elements | string -> object, kebab -> camelCase, values kept as strings | `cssToObj` 391-400, 803 |
| `style` on `x-import` | removed; only HOST_STYLE_PROPS go to a wrapper div (else `display:contents`) | 445-466, 702-731 |
| Text `{{ }}` | each value becomes `<span class="sc-interp">`; `undefined`/`null`/boolean render nothing | `walkText` 569-610 |
| Whitespace text nodes | dropped unless they contain a literal space character | 572 |
| `sc-for` | `list` must be an array; scope is `{...vals, [as]: item, $index}`; each item wrapped in a Fragment | `walkFor` 611-645 |
| `sc-if` | JS truthiness of `value` (so `'step'` is true, `0`/`''` false); kids render in a Fragment | `walkIf` 646-659 |
| Props / state | `data-props` defaults are merged under explicit props; `setState` merges shallowly (object or updater) and re-renders; `renderVals()` result is merged over props | 185-193, 967-972, 1085 |
