# Communication

M3 Communication. Target 70 variants across 7 components.

| Component | Target | Status |
|---|---|---|
| **Badges** | **2** | **BUILT — 2/2** · `M3Badge.jsx` · proof `../../proof/badge/` · figma + connect QUEUED |
| Loading indicator | 14 | queued |
| Linear progress | ≈16 | queued — count settles against the .fig |
| Circular progress | ≈14 | queued — count settles against the .fig |
| Snackbar | 18 | queued — action slot needs children |
| Plain tooltip | 2 | queued |
| Rich tooltip | 4 | queued |

## Badges — Phase B component #2

**2 of 2 kit variants built.** Kit set `Badges` (node 51592:4768): `size = sm | lg`. Doc:
`design-system/docs/3-components/badges.md`.

| Variant | What it is | Measured |
|---|---|---|
| `size="sm"` | a dot — "something new", no number | hug, padding 2 dp all round, radius full |
| `size="lg"` | a count | height 16, min-width 16, **max-width 34**, padding 0 4, radius full |

### Rulings applied

- **#40 — capped, never clipped.** The kit pins `max-width: 34` with `overflow: hidden`, so at 11 px a
  four-digit count silently loses digits. `max` (default 99) caps the value in code and renders `99+`;
  the 34 dp ceiling stays, because a badge that grows pushes the layout of what it annotates. If a
  caller bypasses the cap, the label **ellipsises and warns** — the one outcome ruled out is a clip
  you cannot see. `capCount(count, max)` is exported so the parent's `aria-label` uses the same string.
- **#41 — colour is a prop, `error` is the default** (owner override of the original recommendation).
  The kit hardcodes `error`/`on-error`; the red-notification convention stays as the default, with
  `primary` / `secondary` / `tertiary` as the approved deviations for routine counts.
- **#42 — type follows the kit.** The plain typeface (Google Sans Text) 500, 11/16 — the theme's
  `labelSmall` — with the kit's **0.1 px** tracking, not `labelSmall`'s 0.5.

### Two measured notes

`BADGE_MEASURED.maxWidth = 34` and `BADGE_MEASURED.labelTracking = '0.1px'` are the only values with no token
behind them, named once instead of inlined. Also: the extractor freezes the large badge at
`width: 16` (the `"3"` instance). The set's real behaviour is hug-with-bounds — min 16, max 34 — so
the component sets `minWidth`/`maxWidth` and lets the box grow for `99+`. Reproducing `width: 16`
verbatim clips `99+` to `9…`, which is the same trap as #40 wearing a different hat.

The kit's small badge box measures **4 dp** (padding 2, no content); M3 publishes a 6 dp dot. The
file wins, per standing policy.

### Accessibility

The count must be in the accessible name of the annotated element (`aria-label="Inbox, 3 unread"`).
The badge is `aria-hidden` by default so it is not announced twice; `announce` makes a standalone
badge a live `status`. Colour is never the only signal — the number or the dot's presence carries it.

### Status

| Step | Status |
|---|---|
| Code — 2 of 2 variants | **DONE** |
| Render proof — 4 modes, one mode per page load, incl. the 1000 → `99+` case | **DONE** — `library/proof/badge/0{1,2}-{light,dark,lighthc,darkhc}.png` |
| Zero-literal grep | **DONE** |
| Figma component set | **QUEUED** — read-only .fig |
| Code Connect | **QUEUED** — `../../code-connect/M3Badge.md` |

Components read the theme through `../foundations/useM3Theme.js` — no package imports.

## Snackbar — 18 / 18 (10 configurations + 2×4 block states) — CLOSED

The Configuration axis is not a cross product: **Text & longer action exists only at Two lines**
(the longer action wraps onto its own 48-high row) → 10 configs, heights pinned **48 / 68 / 112**.
Container 344 r4 `inverse-surface` with the level-3 shadow (HC: outline hairline). Blocks:
`M3SnackbarAction` (40 r100, pad 10/12, label 14/20 w500) and `M3SnackbarCloseAffordance`
(48-target, 40 r100, 24 `Close` glyph), both with live state layers, focus rings and pinnable
states.

**#291 — the action's ink is `inverse-primary`**, not the configs' literal-white override: the
block's own state layers derive from rgba(208,188,255, …), which settles the ink's identity.

```jsx
<M3Snackbar configuration="text-action" lines={1} showClose
  supportingText="Photo archived" actionLabel="Undo" onAction={undo} onClose={dismiss} />
```

## Tooltips — 3 / 3 — CLOSED (the last family)

Plain (single hug/nowrap · multi 200/wrap) on the inverse pair at 12/16; rich 312 r12
`surface-container` with level-2 shadow, on-surface-variant subhead/supporting, and real text-button
actions. **A rich tooltip is role="dialog"** (it holds buttons), named by its subhead — never an
interactive role=tooltip.

```jsx
<M3Tooltip text="Save to favourites" />
<M3Tooltip type="rich" subhead="Favourites" text="Saved items sync across devices."
  primaryAction="Learn more" onPrimaryAction={openHelp} />
```

## Progress & loading (merged from feedback/ — final IA run 2026-08-17)

M3's feedback family — the components that report progress or activity.

| component | kit set | variants | proof |
|---|---|---|---|
| `M3LoadingIndicator` | 58005:8556…8601 | **14** (7 shapes × Show container) — complete | `library/proof/loading/loading-{light,dark,lighthc,darkhc}.png` |
| `M3LinearProgress` | 58005:7998…8426 | **36** (Type × Thickness × Progress 0/10/20/50/80/100 · × Step 0/1/2) — complete | `library/proof/loading/linear-{light,dark,lighthc,darkhc}.png` |
| `M3CircularProgress` | 58005:8460…8547 | **32** (Type × Thickness × Progress 0/10/30/50/80/100 · × Step 1/2) — complete | `library/proof/loading/circular-{light,dark,lighthc,darkhc}.png` |

**The family is COMPLETE: 82 of 82 kit symbols built and proven** (14 + 36 + 32), plus the 10 building
blocks expressed inside the components (tracks, stops, segments, wave tiles).

`m3-loading-shapes.js` carries the seven shape paths transcribed verbatim from the .fig, with each
shape's own viewBox, size, offset and corner clip, plus `verifyLoadingIndicator()` — the enumeration
receipt the proof board reads. `m3-progress-linear.js` does the same for the linear set: measured
layout constants, the four wave tile paths verbatim (thickness 4/8 × wavelength 40/20), and
`verifyLinearProgress()`. The Step 0/1/2 symbols are the indeterminate sweep's own keyframes —
`M3LinearProgress` interpolates through exactly those fractions, and the board's MO2 verifies the live
sweep passes through them.

`m3-progress-circular.js` is GENERATED: 45 SVG arcs copied verbatim from the kit
(assets/cp-<node>-{active,track}.svg, fills normalized to currentColor) + 5 inline paths, with every
variant's measured placement (left/top/size/matrix). Circular `value` accepts ONLY the file's stops and
snaps with a warning — inventing intermediate arcs would be drawing what the file does not carry;
continuous values belong to `M3LinearProgress`. The circular Step 1/2 symbols are the P10/P50 arcs
ROTATED by the file's own matrices — the indeterminate spin's keyframes, which is exactly how
`M3CircularProgress` animates.

Variant behaviour, axis by axis: `VARIANTS.md`.

