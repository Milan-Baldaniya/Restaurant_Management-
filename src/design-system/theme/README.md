# library/theme — the token → MUI bridge

Three files, one direction of flow. Nothing downstream may contain a colour, size, radius or duration literal.

| File | Hand-written? | Source of its values |
|---|---|---|
| `m3-scheme-tokens.js` | **no — generated** | `reference/color.json` (Figma file `E40qIqldNMSzgBiIV8uSvF`, extracted 2026-08-08). 4 schemes × 49 M3 colour roles. |
| `m3-sys-tokens.js` | **no — generated** | `design-system/tokens/tokens.css` — shape (10) · state (6) · spacing (14) · layout (4) · elevation (6) · motion easing (8) + duration (17) · typescale (15) · typefaces · weights. Parsed from the CSS custom properties, so the theme cannot drift from the token file. |
| `m3-theme.js` | yes — mapping only | Consumes the two above. Contains **zero** value literals; only structural mapping onto MUI's theme shape. |

## Load order

```html
<script src="…/react.development.js"></script>
<script src="…/react-dom.development.js"></script>
<script src="https://unpkg.com/@mui/material@5.15.20/umd/material-ui.development.js"></script>
<script src="library/theme/m3-scheme-tokens.js"></script>
<script src="library/theme/m3-sys-tokens.js"></script>
<script src="library/theme/m3-theme.js"></script>
```

## Using it

```js
const { theme, colorScheme } = window.M3Theme.get('darkHc');   // 'light' | 'dark' | 'lightHc' | 'darkHc'
<MUI.Experimental_CssVarsProvider theme={theme} defaultColorScheme={colorScheme} …>
```

Four schemes ship as **two** CssVars theme objects (`standard`, `highContrast`) because MUI v5's
`extendTheme` accepts only the `light` and `dark` scheme keys. `get(mode)` returns the object plus the
scheme name a provider needs — the documented four-scheme contract, one mode per page load.

## How components reach the theme — and the MUI seam

Components do **not** import MUI's `useTheme`. They read the theme through
`../src/foundations/useM3Theme.js`: a local React context with a `window.M3Theme` fallback. The
library therefore carries **zero package imports**, which is why the render proofs can execute the
shipped source directly and why the same files run in a bundled app, a plain `<script>` page and this
design system's compiled bundle.

That is the core, and it stays. But the target is **Material UI**, so the missing half is a seam, not
a replacement:

```
M3 tokens ──► m3-theme.js ──► the M3 theme object
                                 │
                                 ├──► M3ThemeProvider   (library components — built)
                                 └──► MUI adapter       (sx / styled / useTheme — QUEUED, Phase C)
```

**Reserved for Phase C: `library/theme/m3-mui-adapter.js`.** One provider that seeds MUI's
`CssVarsProvider` and `M3ThemeProvider` from the *same* theme object, so `sx`, `styled()` and MUI's
own `useTheme()` resolve the identical tokens a library component resolves — no second palette, no
drift. Requirements it must meet:

- one theme object in, both contexts out — never two constructed themes;
- `sx={{ bgcolor: 'm3.surfaceContainer' }}` and `theme.vars.palette.m3.surfaceContainer` must produce
  the same CSS variable;
- MUI component defaults (`components.Mui*`) stay in `m3-theme.js`, not the adapter;
- the four schemes keep their one-mode-per-page-load contract.

Until then, an app that wants both wraps both with the same object:
`<CssVarsProvider theme={t}><M3ThemeProvider theme={t}>…`.

## Rulings honoured at theme level

- **Standing rule (owner, 2026-08-10): shadow is not a legal HC separator.** In both high-contrast
  schemes the elevation ladder flattens to level 0 and `MuiPaper` carries a 1 dp `outline` border
  instead. Every shadow-separated component must do the same — see `design-system/DISCREPANCIES.md`,
  "Standing rule". Generalises #39 (app bar) and #60 (card).
- **prefers-reduced-motion** — durations collapse to `--md-sys-motion-duration-reduced` (1 ms).
- **Focus** — 3 dp `secondary` outline, offset 2 dp, `:focus-visible` only.
- **M3 window classes** (`compact`/`medium`/`expanded`/`large`/`xlarge`) replace MUI's breakpoints.

## Known input gap (reported at the Phase A checkpoint)

`design-system/tokens/color.json` is a **pointer**, not a copy: it names `fig-tokens.css` as
authoritative and claims 40 modes including the contrast pairs. `fig-tokens.css` in fact carries
`light`, `dark`, 13 alternate seed pairs, `wireframe` and `1P` — **no `*-high-contrast` scope**. The
high-contrast halves of this theme therefore come from `reference/color.json`, which DISCREPANCIES.md
names as the contrast-scheme extraction from the same Figma file key. If the two ever disagree,
`fig-tokens.css` wins for light/dark and `reference/color.json` is the only source for HC.
