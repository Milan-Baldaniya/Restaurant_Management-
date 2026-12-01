# Port ledger — Enterprise M3 UI kit, templates, readme and `/design-system` shell

What was ported, how it was proven, every deviation, every defect found (in the source and in the port), and what is **not** verified.
All numbers below were measured on the shipping build with the harness in [`scripts/fidelity/`](../../../scripts/fidelity/README.md).

## 0. Verdict at a glance

| Acceptance line | Result | Evidence |
|---|---|---|
| `npm run typecheck && npm run build` | exit 0 / exit 0 | final build |
| Every sidebar item renders with no runtime error | **93 / 93** (0 `pageerror`, 0 console error/warning, 0 failed request, ≥1 real element; for cards also: the card's own `[data-card]` body renders and live cards signal ready) | `design-system-shell.spec.ts` sweep |
| e2e suite, 4 viewports (375 / 768 / 1280 / 1440) | **182 passed, 0 failed**, 294 skipped by design (per-item sweep and pointer tests run once, at desktop) | `npx playwright test` |
| Sidebar = the reference sidebar | **87 items in 9 groups + Readme + Templates (8)**, exact labels and order (test-enforced); 5 additions flagged `extra` | §11 |
| All 79 source cards ported with their own content | **79 / 79** (33 static, 45 live card modules, the Enterprise Console card is the real kit app); **76 / 79 match the source** with fonts held equal, the other 3 explained | §11 |
| Tokens equal source vs port, 4 modes | **285 names × 4 modes = 1 140 comparisons, 0 mismatches** (after adding 36 tokens the port lacked, §5) | `token-parity.cjs` |
| Zero colour literals in ported files | **0 in 55 files** (the source's own `literal-sweep` classifier) | `literal-sweep-port.mjs` |
| Kit vs source render, faithful pass (Pass A) | **60 / 60 states ≤ 0.5 % differing pixels** (avg 0.26 %, max 0.48 %), 4 modes | §3 |
| Templates vs source render, light mode | **26 / 30 states pass**; the other 4 are 0.53–0.63 % (glyph-edge anti-aliasing) | §3 |
| Source's own `verifyCompliance`, templates | **0 / 120 shots worse than the source**; contrast findings 360 → 0, touch-target 280 → 192 | §4 |
| Source's own `verifyCompliance`, kit | contrast 70 → 20, touch-target 180 → 172, names 80 → 76; **truncation 0 → 12 = 3 texts × 4 modes, auditor false positives** (all three texts viewed: fully legible) | §4 |
| Sync to `Downloads\restaurant_management` | see §10 | hash manifest |

**Not delivered as specified / not verifiable:** the *Claude Design* screenshot the shell was to match was never provided, so the shell's visual
match is **unverified** (structure and behaviour are tested; look is my own implementation of the described 2-pane layout). See §9.

## 1. What was ported, and where

| Requirement | Location | Notes |
|---|---|---|
| Enterprise Console kit (5 screens + the `App` from `index.html`) | `src/design-system/ui_kits/enterprise-console/` | `Shell`, `DashboardScreen`, `DataTableWorkspace`, `ListDetail`, `SettingsScreen`, `EnterpriseConsole` (the app: dialog, snackbar, routing state). Source `window.*` globals became `data.ts` imports. |
| 8 templates | `src/design-system/templates/<slug>/` + `templates/index.ts` (`TEMPLATES` registry) | Source `.dc.html` is a custom `<x-dc>` runtime, not portable as-is: each is a typed TSX component (props from `data-props`). |
| Readme | `src/design-system/docs/README.md` (**byte-identical**, SHA-256 `dbedfef8…2519`, 59 709 B) + `ReadmeView.tsx` | `react-markdown` + `remark-gfm` + `rehype-raw` + `rehype-slug`. |
| Shell | `src/app/design-system/page.tsx`, `…/embed/page.tsx`, `src/design-system/docs/*` | Sidebar generated from the source manifest (`scripts/gen-ds-nav.mjs`), not typed by hand. |

The sidebar is the source's `_ds_manifest.json`: **79 cards + 8 templates**, every one reachable exactly once (tested). The first delivery rendered the cards from 24 generic specimens
extracted from the legacy page; that was replaced (§11) by a port of every card's own page. The 24 specimens stay reachable as the extra item *Showcase → Project specimens*, because the
project's own e2e tests (Indic typography, contrast) run against them. Per-folder detail lives in each `PORT-NOTES.md`.

## 2. Method — the oracle

The task as first written had no way to check "100 % fidelity", so the source was rendered first and the port is judged against that.

- **Baseline:** source kit and templates in Chrome with the source's pinned runtime (React 18.3.1, MUI 5.15.20 UMD, Babel 7.29.0; CDN responses disk-cached),
  1440×900 (kit) / 1440×960 (templates), DPR 1, reduced motion, fonts ready. **180 renders** = 15 kit states + 30 template prop states, × 4 modes. Each has a PNG, a landmark JSON
  (box + computed style of every text-keyed element) and the source's own `verifyCompliance` findings.
- **Harness validated against the source's own images:** the 8 `templates/*/.thumbnail` files are reproduced at 1280×854 / DPR 0.5 — mean abs diff 1.1–2.5 of 255 for 7 templates
  (lossy WebP noise), `form-page` 5.0 (≈2 px centring offset in the thumbnail's own capture). An earlier 1440-wide attempt did *not* match (it exposed the thumbnails' 0.5 scale) and was discarded.
- **Port:** the same states through `/design-system/embed?item=…&mode=…&p=…`; compared by pixel diff (`> 16/255` per channel), landmark boxes (≤ 2 px) and computed styles.
- **Baseline mistakes I made and corrected:** my first `invoices-selected` clicked a filter chip (chips are `role="checkbox"` and precede the table), so the bulk toolbar was uncovered —
  re-captured; the audit's `motion/duration` rule is an artefact of emulating reduced motion and is excluded everywhere.

## 3. Fidelity results

**Pass A — faithful port (before any improvement):**

| | states | pass @ 0.5 % | avg diff | landmark boxes ≤ 2 px | computed styles equal |
|---|---|---|---|---|---|
| Kit (15 states × 4 modes) | 60 | **60** | 0.26 % (max 0.48 %) | 82 % (text-keyed; see below) | 92.6 % |
| Templates, light | 30 | **26** | — | 100 % (7 M3 templates), 91 % (console-screen) | 93–97 % (7 M3 templates, all modes) |
| `console-screen`, light | 1 | 1 | 0.07 % | 10 / 11 | 94.9 % |

First kit measurement was **0 / 60 and 15.9 %** (48 dp `M3Button`, 80 dp rail, toolbar and tab geometry, fallback font). The kit agent closed it with scoped overrides
(`kit-overrides.tsx`, ~50 commented rules on the library's `data-m3-*` hooks) and adapters; I re-measured independently on a clean production build and got the same numbers.

**Pass B — the improvements (shipping state).** Kit: 39 / 60 still match the baseline pixel-for-pixel; the other **21 differ on purpose** and all are ≤ 2.02 %:
14 `settings*` states (paragraph 16 → 14 px, §5; the other 2 of 16 settings states still pass) and 7 `records*` high-contrast states (selected-row ink, ≤ 0.56 %).
Templates: `dashboard` light 0.35 % / 0.23 % with the sentence-case labels; everything else unchanged.

**What the remaining differences are**
- *Kit landmark boxes 82 %, not 100 %:* the harness keys elements by their own text node; `M3*` puts the text one element deeper for tab labels, segmented labels, the split-button label, calendar day numbers,
  badge counts and field labels, and an SVG glyph has no text where the source's Material Symbols span did. Painted pixels match; the boxes cannot unless the library moves the text.
- *Icon glyph shapes differ* (SVG paths vs the Material Symbols font) — accepted; e.g. `monitoring` is a bar chart here, a trend line in the source.
- *M3 design differences kept:* linear-progress (gap + stop dot), slider (handle gap, split corners, 12 vs 11 stops), radio glyph 24 vs 20 dp, empty outlined field with a leading icon shows its label where MUI floats it and shows `0.00`.
- *list-page `populated` ×4 at 0.53–0.63 %:* text anti-aliasing at fractional column offsets (diff confined to glyph edges; 68 / 68 boxes in tolerance).

**Dark and high-contrast templates — the baseline is not a valid oracle.** In the source templates nothing emits the `--md-palette-*` CSS variables, so every `M3*` component falls back to its light values
(a bright white data table on a dark page). The port follows the mode, so pixel diffs there are expected (tpl dark 3/30, darkHc 2/30, lightHc 2/30 pass). Those states are held to:
landmark geometry — **2 454 / 2 481 boxes (98.9 %) within 2 px** — plus colour-role and contrast checks (§4). `console-screen` is the exception for dark (0.06 %, because its Ent parts are token-styled); its two high-contrast states differ by 0.89–0.96 %.

## 4. Accessibility / compliance (the source's own `audit/verifyCompliance.js`, same pages, same rules)

| | rule | source | port |
|---|---|---|---|
| Templates, 120 shots | a11y/name | 0 | 0 |
| | a11y/touch-target | 280 | **192** |
| | color/contrast | 360 | **0** |
| | text/truncation | 56 | 56 |
| Kit, 60 shots | a11y/name | 80 | **76** |
| | a11y/touch-target | 180 | **172** |
| | color/contrast | 70 | **20** |
| | text/truncation | 0 | 12 (see below) |

- **Exemption mapping.** The audit exempts 40 dp buttons, 32 dp chips, tabs and toggle buttons by MUI class name (policy: `.clauderules` §5). The port's equivalent families carry `data-m3-*` hooks, so the harness tags them with the same
  classes before auditing (`EXEMPT_MAP` in `capture-port.cjs`): buttons, split buttons, segments, chips, tabs, plus the text-field / slider / switch *control roots* the audit's own logic recognises (it measures a field's 56 dp container, not its bare `<input>`).
  Nothing else is exempted. Without the mapping the kit shows ~14 findings per screen that are not real.
- **12 truncation findings = 3 texts × 4 modes** (`Start typing to search existing customers`, `Shown on every issued invoice`, `Comma-separated`): sub-pixel overflow flagged as "clipped without an ellipsis".
  I viewed all three renders; each is fully legible. Recorded, not fixed.
- **Contrast, per shot:** over all 180 shots the port is never worse than the source (0 worse, 88 equal, 92 better). The 20 findings that remain in the kit are shots where the source has the same count or more.

## 5. Improvements (Pass B) and defects in the source

| Defect found in the source | Status | Measured |
|---|---|---|
| `SettingsScreen.jsx:36` uses `var(--md-sys-typescale-body-medium)`, which no token defines → declaration silently dropped, paragraph inherits 16 px | **fixed** → `-size` token (14 px) | `settings*` 16 states move 0.6–2.0 % |
| Dashboard KPI labels ALL CAPS (`OPEN INVOICES`…) against the system's own rule (`.clauderules` §7) | **fixed** → sentence case | dashboard light 0.35 % / 0.23 % |
| Kit selected list row, high contrast: white ink on a light wash (1.44 : 1 in the source; the faithful port was 1.05 : 1) | **fixed**, high-contrast only | records HC contrast 3 → 0 findings |
| `console-screen` selected rail label, high contrast: white-on-light (1.05 : 1) | **fixed** (label takes `on-surface`) | console-screen HC contrast 1 → 0 |
| `M3*` components in the source templates ignore dark / high-contrast (no CSS-var provider) | **fixed** by the host (§6) | templates contrast 360 → 0 |
| Kit has no mode control (`index.html` hard-wires light) | **fixed** by the shell's mode controls | — |
| `window.ROWS/STATUS/NAV` coupling; unused `EntCarousel` import | **removed** | — |
| Kit's selected rail label dark-on-dark in the two high-contrast modes | not reproduced (library `secondary` used) | listed in kit notes §2 |
| ALL-CAPS error codes (`ERROR 404`), dashboard rail highlights "Reports" on "Overview", loading KPIs stay populated, `list-page` sorts display-string dates, inert tabs/buttons, wizard fields uncontrolled + dangling connector, form copy promises validation that isn't implemented, `console-screen` leaks "reference/DESIGN.md §1.6.6", no `<main>` on 3 pages, row menu clipped by the table with no dismissal, tag chips do nothing, dangling `aria-labelledby` on tab panels | **preserved**, listed with file:line | `ui_kits/…/PORT-NOTES.md` §2 (19 items), `templates/PORT-NOTES.md` §3 |
| `dc` runtime drops most `style` on `<x-import>` (field widths, rail border, toolbar background) | **preserved** (reproduced with `ScHost`) so geometry matches | — |

## 6. Changes outside the ported folders (library / host) — each with its reason

| Change | Why (evidence) |
|---|---|
| `theme/index.ts`: `colorSchemeSelector: 'data-mui-color-scheme'` | MUI 9 defaults to `media`, so dark and HC-dark `M3*` values lived under `@media (prefers-color-scheme: dark)` and ignored the attribute. The legacy page never switched them. Found by dumping the CSSOM rules. |
| `src/design-system/src/foundations/M3Icon.jsx`: stable `{ __html }` via `useMemo` | A fresh object each render made React re-assign the SVG's `innerHTML` on every hover/press, replacing the `<path>` between pointerdown and pointerup; Chrome dropped the click. **0 of 5 real clicks registered** on `M3IconButton` / `M3Fab` before, **5 of 5** after (regression test added). Affects every icon button, FAB, rail item and chip. |
| `src/design-system/src/containment/M3ListItem.jsx`: selected-row ink follows the container, high contrast only | Dark tertiary container + `on-surface` text = 1.5–2.1 : 1 on the settings template (6 findings → 0). Standard modes unchanged. |
| `tokens/extras.css` (+ `index.css` import): 36 tokens | Token parity found the port never carried the source's authored layer (`design-system/tokens/tokens.css`): `--md-sys-spacing-7`, `--md-sys-typeface-*`, weights, 24 spring tokens, layout/motion extras. Resolved values copied from the source. None used by ported code yet. |
| `src/app/layout.tsx`: Roboto Flex + Roboto Serif `<link>` | `tokens/fonts.css` uses `@import`, which Next's CSS pipeline drops, so `--md-ref-typeface-plain` fell back to Roboto (8–11 % wider text). |
| `tailwind.config.ts`: scan `./src/design-system/**` | The shell's utility classes were never generated — the first build rendered with no sidebar and no layout. The sweep only asserted the canvas, so it passed; found by looking at a screenshot. |
| `kit-overrides.tsx`: 48 dp `::after` hit area on icon buttons and checkboxes | **A regression the port introduced**: the adapter shrank `M3IconButton`'s `<button>` to the 40 dp container the baseline paints inside a non-clickable 48 dp box → real target 40×40 (30×40 for "More actions"), 0 / 8 probe points hit in the 48 dp zone. The source's `EntIconButton` fixes exactly this with an overlay. Restored (8 / 8). Text buttons and chips deliberately get none (`.clauderules` §5). |
| `docs/specimens/*`: 3 colour literals → tokens | `#ffffff` and two `rgba(0,0,0,.4)` scrims carried over from the legacy page. |
| `playwright.config.ts`: own port (3100), fresh server, `PW_CHANNEL` | A stale `next start` on :3000 plus `reuseExistingServer: true` ran the suite against old code. |
| `next.config.mjs` `NEXT_DIST_DIR`, `.gitignore`, `tsconfig.json` clean-up | Lets a dev server run beside a production build; removed `.next-dev*` entries Next appended to `tsconfig` while the agents iterated. |
| `src/lib/theme/hct-generator.ts` (+ `seed-presets.ts`) | The brand-seed switcher needs it; it existed only in the Downloads copy (copied byte-identical). |
| Page metadata `icons: 'data:,'` on the two design-system pages | The browser's automatic `/favicon.ico` request logged a 404 on every view. |

## 7. Decisions on the brief's rules

- **Components and icons.** Components come from `@/design-system` (`M3*`). The kit names 33 icons; 10 resolve in the 412-glyph map, the other 23 (+4 the specimens name) are registered through `registerM3Icons` with geometry generated from
  `@mui/icons-material` **Rounded** (`scripts/gen-kit-icons.mjs` → `kit-icons.ts`). So `@mui/icons-material` is the *data source* at generation time; there is **no runtime import of it**, because `M3*` components take icon *names*, not nodes.
  The glyph shapes are therefore Material Icons Rounded, not the Material Symbols font the source rendered.
- **Inline `style`.** Kept, as a mechanical 1:1 port of inline-styled source. `.clauderules` is addressed to *consuming* apps of `@enterprise/m3-ui`; this folder is the system's own reference composition. All values are `var(--md-sys-*)` tokens (0 literals).
- **`Ent*` → `M3*`.** ~35 `Ent*` identifiers: direct `M3*` mapping through thin `Kit*` adapters where the API differs; composed locally from `M3*` parts + tokens where `M3*` cannot express the usage (rail, app bar, toolbar, search, dialog, lists, card header…); `console-screen` replicates the Ent DOM locally (`EntCompat.tsx`) because no `M3*` reaches the Ent geometry. Full table: kit notes §1, template notes §2.
- **Dark / high-contrast.** The brief's three header toggles are four modes: Light / Dark + a High-contrast switch. Both colour systems (token CSS via `[data-theme]`, MUI vars via `[data-mui-color-scheme]` + a swapped theme object for HC) are driven together; brand seeds override both for the active mode. A `disableNestedContext` provider is needed because MUI skips stylesheet generation for a nested provider with the same prefix.

## 8. Source-document drift (readme numbers vs the tree; readme left untouched)

580 / 813 families built (manifest lists 594 components) · 81 library components (tree: 84) · `components/m3` "all 201" (205 `.jsx`) · "46 exports across 9 groups" (52 `Ent*` names, 10 groups) · npm package "ports all 45 components" (29 `Ent*.tsx`) ·
`SKILL.md` "8 canonical scenarios" (`determinism-fixtures.md` has F1–F9). The readme has **no code fences and no badges**, so "code block and badge styling" reduces to inline code, 6 tables and 2 autolinks (all render).
Path references: of 110 path-like inline-code spans, 45 resolve, 16 are patterns, **49 do not resolve literally** — most are package names (`@mui/material`), bare file names relative to a directory the readme names (`colors.css` under `tokens/`),
or prose (`Yes/No`); the genuinely stale ones are the `Design System Guide/…` references (that folder was folded into `reference/`).

## 9. Not verified, known gaps

- **The shell's look.** No reference image was supplied. Verified: layout, search, collapse, URL state, 4 modes, seed, simulator, 92 items, keyboard focus, touch targets and axe at 375 / 768 / 1280 / 1440. Not verifiable: "matches the screenshot".
- **Browsers / density.** All measurement is Chrome stable, DPR 1. Firefox, Safari and high-DPR are untested.
- **Motion.** Not verified (reduced-motion emulated; `motion/duration` excluded).
- **Dark / HC pixel parity for the `M3*` templates** cannot be checked (invalid baseline); checked by geometry, role colours and contrast only. Seeds: 8 seeds × 4 modes × 4 role pairs pass AA by calculation; not every seed was inspected visually on every screen.
- **Interactions.** Shell behaviour is covered by e2e. The kit's 29 behaviours (selection, bulk toolbar, menus, dialog Escape → toast, tabs with arrow keys, slider keys…) passed in a script run by the kit agent that is **not committed** to the repo tests. Template interactivity beyond render (wizard steps via capture) is not covered.
- **Cards.** Superseded: every card is now ported from its own source page (§11). Known remaining gaps for the cards are listed in §11.
- **Kit landmark boxes 82 %** and the M3 design differences in §3 stay open.
- **Performance.** `/design-system` ships 453 kB first-load JS (every viewer in one bundle); not code-split.
- **A pre-existing `next start -p 3000` (PID 6432) is still running** from before this work; its `.next` was rebuilt underneath it, so restart it before using it.

## 10. Sync to `C:\Users\MILAN\Downloads\restaurant_management`

One-way copy of files that are **new or changed** in the project; nothing deleted, `.env*` never copied. The 29 Downloads-only files (`src/components/m3`, `src/components/restaurant`, `src/styles`) are untouched.
Verified by SHA-256 after copy. Result recorded at the end of this file.

**Result:** 91 files copied (78 new, 13 changed), every SHA-256 verified after copy; a second run reports 0 new / 0 changed / 559 identical. The synced copy was then checked in a throwaway directory
(the project's `node_modules` junctioned in; removed afterwards, the real `node_modules` untouched): **`npm run typecheck` exit 0, `npm run build` exit 0**, including the 29 Downloads-only files.
Not copied on purpose: `.env*` (machine-local secrets), `node_modules`, `.next*`, `test-results`, `.fidelity-out`, `tsconfig.json` (only re-indented, parses equal).

The second sync (card ports, §11) is recorded at the end of §11.

## 11. Second phase — the 79 reference cards (the pasted screenshots)

**Request:** every card in the reference sidebar screenshots (54 pasted images of the reference rendering) must exist in the design-system page with the card's own content.
**Method:** each of the 79 source card pages was rendered in Chrome (the same oracle as §2, at the viewport the manifest declares, light mode, DPR 1, reduced motion) and compared with the port's chrome-less render
(`/design-system/embed?item=card/<id>&bare=1`) by pixel diff (> 16/255 per channel, 0.5 % bar) and landmark boxes (≤ 2 px). Harness: `scripts/fidelity/capture-cards.cjs`, `summarize-cards.cjs`.

### 11.1 Sidebar
Rebuilt as the pasted reference: **Readme**, **Templates (8)**, then the source's own groups alphabetically — Brand (4), Colors (11), Components (10), Enterprise Console (1), M3 Kit (materialized) (7),
M3 Library (Phase B) (35), Showcase (1), Spacing (4), Type (6) = **87 items**, labels exactly as pasted (`REFERENCE_SIDEBAR` in `design-system-shell.spec.ts` fails on any difference).
Additions, flagged `extra` and excluded from that comparison: the Enterprise console's 4 individual screens, and *Showcase → Project specimens*.

### 11.2 What each card is
| Kind | Count | How it is ported |
|---|---|---|
| Static (no `<script>` in the source page): guidelines, the 7 M3 Kit name lists, `components/layouts` | 33 | body + scoped CSS extracted at build time (`scripts/gen-ds-nav.mjs` → `ds-static-cards.generated.ts`); the 8 light-scheme hex values the kit pages hard-code are mapped onto the matching `--md-sys-color-*` token so the cards follow the mode |
| Live library cards (`library/src/**`, `library/proof/**`) | 35 | generated from the source pages by `scripts/gen-ds-library-cards.mjs` → `src/design-system/cards/library__*.jsx`, rendered with the real `M3*` components |
| Live `components/*` cards (`Ent*` wrappers) | 9 | `cards/components__*.jsx` over a port of the 35 `Ent*` wrappers (`src/design-system/ent/`, MUI-based, with their own theme provider) |
| Showcase "Kitchen sink" | 1 | `cards/showcase__index.jsx` + route `/design-system/showcase-app` (the source's `showcase/app.html`) |
| Enterprise console | 1 | the real kit application (`kit/app`) |

The library barrel now exports all **84** library components (`M3CalendarMonth` was missing). Registry: `scripts/gen-ds-card-registry.mjs` → `docs/cards.generated.tsx` (lazy-loaded per card).

### 11.3 Results (production build, 79 cards, Chrome, light mode)
| Comparison | Pass | Reading |
|---|---|---|
| Port vs the source **as shipped** | **41 / 79** | The gap is typefaces only: the source's library pages load no web fonts and fall back to Segoe UI / Times; the host app loads Roboto / Roboto Flex. |
| Port vs the source **with the host's web fonts loaded** (font parity) | **76 / 79** | The 3 that differ are below. |

The 3 that differ:
- `components/layouts/layouts` — **3.86 %, deliberate.** The source prints `\u00b7`, `\u2013`, `\u00a3` as literal text (escapes inside JSX text are not escapes). The port renders · – £. Source defect, **fixed**.
- `library/src/containment/carousel` and `library/proof/allbuttons/all-buttons` — the **source pages are broken** (blank page as shipped), so the as-shipped baseline is blank. They were repaired in a scratch copy of the source (the real source was not touched) and
  measured again: **0.00 % and 0.00 %, 80 / 80 and 120 / 120 boxes**, against the repaired source with the same fonts. (Against the repaired source *without* web fonts they read 2.21 % and 3.60 % — typefaces again; I first compared against that variant by mistake and briefly mis-reported a discrepancy.)
- Fixed in this phase: `components/m3/m3-kit` was 3.79 %. The host's Tailwind reset restyles `<code>` (monospace, 1 em), which made one line 1 px taller and shifted the rest. Static cards now restore the browser default for `code/kbd/samp/pre` under `.ds-card`; it **now passes**.

### 11.4 Source defects found while porting cards
- `carousel.card.html` and `all-buttons.html` render nothing as shipped (see above). The port shows the intended demos.
- `components/layouts`: literal `\u00b7`-style escapes in text (fixed).
- `library/src/navigation/navdrawer`: asks for a glyph `Label` that is not in the 412-glyph map; the source logs the same `M3Icon: no glyph named "Label"` warning ×6 and draws no icon. **Preserved** (the e2e sweep allow-lists exactly that warning for exactly that card). The source also logs a React missing-`key` error there, which the port does not.
- The M3 Kit (materialized) pages hard-code the light scheme as hex values (dark text on a dark page in dark mode); mapped onto tokens (above). Any other hex value is left alone.
- Two files in the `Ent*` layer called `React.useId ? React.useId() : React.useMemo(...)` (a conditional hook, a lint **error** that fails `next build`): `EntDialog`, `EntSwitch`. React 18 always has `useId`; the dead React 17 fallback was removed.

### 11.5 Changes outside the card folders
| Change | Why |
|---|---|
| `M3Icon.jsx`: the glyph body is read once, before the hook | keeps the hook order fixed while preserving the stable-`innerHTML` fix of §6 |
| `src/design-system/index.ts`: export `M3CalendarMonth` | 84 / 84 library components exported |
| `tests/e2e/design-system-shell.spec.ts`: reference-sidebar fixture, per-card body and ready check, one allow-listed source warning | enforces §11.1 and §11.2 |
| `tests/e2e/design-system.spec.ts`: the Indic typography test targets *Project specimens* | the foundations card is now the source's own page, which has no Hindi / Gujarati text |
| `scripts/fidelity/literal-sweep-port.mjs`: also scans `ent/` and `cards/` | **0 colour literals in 179 files**. The one allowed exception is `ent/ent-palette.ts` (16 values): the `Ent*` scheme hex values, in one file, exactly as the source keeps them in `mui-m3-theme.js` |

### 11.6 Known gaps and things to decide
- **The M3 Kit (materialized) pages are name lists, as in the source** (7 cards). The ~270 raw materialized components behind them (`components/m3*` in the source: 205 + 37 + 30 + 2 files) are **not ported**: the source's own `AGENTS.md` calls them reference-only and `library/src` supersedes them. Porting them would be a separate task.
- **Two colour systems share the CSS-variable prefix `md`.** The `Ent*` cards use their own MUI theme; while an `Ent*` card is mounted it overrides about 110 `--md-palette-*` variables on `<html>` (high-contrast `inverseOnSurface`, shadows, success / warning / info) until it unmounts. Visible only on those 9 cards and the kitchen sink. Fix: `cssVarPrefix: 'ent'` in the Ent theme (about 28 places). Not applied.
- **Typeface.** Library cards render in Roboto / Roboto Flex (host fonts), where the source's own pages fell back to Segoe UI / Times. This is the whole 41 vs 76 gap in §11.3. I treated it as the host's font setup, not a card defect.
- **Light mode only was compared for cards** (the source card pages have no mode control). In dark / high-contrast the cards follow the tokens; the sweep only checks that they render without errors.
- A pre-existing `next start -p 3000` (PID 6432) still serves an old build. I was not allowed to stop it; restart it before using it. Servers I started on :3100 and :3101 are also still running (the sandbox refused to let me stop them).

**Second sync (this phase):** 143 files copied (130 new, 13 changed), every SHA-256 verified; a repeat run reports 0 new / 0 changed. The synced copy was checked in a throwaway directory
(project `node_modules` junctioned in, `.env*` not copied, removed afterwards): **`npm run typecheck` exit 0, `npm run build` exit 0**. Final checks on the project itself:
typecheck exit 0, build exit 0, e2e **182 passed / 0 failed**, colour-literal sweep **0 in 179 files**, 79-card measurement as in §11.3.
