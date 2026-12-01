# App bars — Phase B component #1

**28 of 28 kit variants built.** Source of truth: `design-system/docs/3-components/app-bars.md`
(measured from the kit) and the target matrix in `../../../VARIANT-COVERAGE.md`.

| File | What it is | Kit set |
|---|---|---|
| `M3AppBar.jsx` | the bar — 6 configurations × 2 elevations | `App bar` (58114:20509), 12 variants |
| `M3BottomAppBar.jsx` | **deprecated**, shipped | `Bottom app bar` (51159:5105), 4 variants |
| `M3AppBarContent.jsx` | content blocks — text sm/md/lg × alignment, avatar, thumbnail | `.Building Blocks/App bar/Content/*`, 8 variants |
| `M3AppBarSearchField.jsx` | the search block — flat / on-scroll × alignment | `.Building Blocks/{Flat,On-scroll}/Search*`, 4 variants |
| `M3AppBarAction.jsx` | one 48 dp icon action with its state layer | shared building block |

## The 28

**App bar — 12.** `configuration` = `small-centered` · `small-image` · `search` · `small` · `medium`
· `large`, each × `elevation` = `flat` · `on-scroll`.
**Bottom app bar — 4.** `icons` = `1`–`4` (× `showFAB`).
**Content — 8.** text `sm`/`md`/`lg` × alignment `centered`/`left` (6) + `avatar` + `thumbnail`.
**Search — 4.** `elevation` `flat`/`on-scroll` × `alignment` `centered`/`left aligned`.

States are an axis of the *actions*, not of the bar: `actionState` = `enabled` · `hovered` ·
`focused` · `pressed` · `disabled` (the kit's App bar set carries no state axis, so these are not
double-counted in the 28). The proof board renders all five.

## Owner rulings applied

- **#37 — medium and large are content-sized.** No `height` is set on either; they lay out as a
  column with `gap` = spacing 2 and `padding-bottom` = spacing 3. M3 publishes 112/152 dp and the
  file does not; the file wins. Hard-coding 112/152 would not match the kit.
- **#38 — the centred title never uses a negative gap.** `small-centered` is a three-column grid
  (`auto 1fr auto`) whose centre cell holds the title, and the title is optically centred on the bar
  with `left: 50%` / `translate(-50%, -50%)`. The kit's `gap: -48` is a Figma-only construct: CSS
  treats a negative gap as invalid and silently renders 0, losing 48 dp of intended overlap.
- **#39 — elevation is a fill change, not a shadow.** `flat` sets no fill and inherits the body
  surface; `on-scroll` fills with `surface-container`. `box-shadow` is `none` in both. In
  high contrast a shadow is not a legal separator either, so `on-scroll` adds a 1 dp `outline`
  hairline along the bottom edge — visible in `proof/appbar/*-lighthc.png` and `*-darkhc.png`.
- **#13 — the bottom app bar is shipped but deprecated.** `M3BottomAppBar` carries `@deprecated` in
  its `.d.ts`, warns once at runtime, and sets `data-m3-deprecated="use-docked-toolbar"`. **For new
  work use `Toolbar` in its docked configuration** (`design-system/docs/3-components/toolbars.md`).
- **#35 — XR variants are out of scope.** Not built; see M3's XR guidance.

## Token discipline

Every colour is `theme.vars.palette.m3.<role>`; every dimension is `theme.m3.spacing[n]` or
`theme.m3.shape.<step>`; every type role is `theme.typography.<role>`; motion is
`theme.transitions.*`; state opacities are `theme.m3.state.*` composed by
`../../foundations/m3-state-layer.js`.

```
grep -nE '#[0-9a-fA-F]{3,8}|rgba?\(|hsla?\(|oklch\(' library/src   →   no matches
```

Two measured values have no token behind them and are named in one place each rather than inlined:
`APPBAR_MEASURED.thumbnailWidth = 278` (`M3AppBarContent.jsx`, the kit's thumbnail block) and
`HAIRLINE = 1` (`M3AppBar.jsx`, the HC separator — `tokens.css` defines no border-width token).
The kit bakes a light-mode neutral behind the thumbnail bitmap; that fill is replaced with
`surface-container-high` so the block re-themes (see `design-system/BAKED-COLOUR-SWEEP.md`).

## Accessibility

`role="banner"` on the bar · one leading affordance, never two · 48 dp targets regardless of the
24 dp glyph · `aria-label` **and** a matching tooltip on every icon-only action · the title truncates
at the end and carries its full string in `title` (`focusableTitle` adds the focus reveal) · focus
order leading → title → trailing, mirrored in RTL.

CORRECTED 2026-08-16 (#287): the kit DOES ship a plain `menu` glyph (54616:25397) — the earlier
full-map generation dropped the key. `leading="menu"` now renders the file's own `Menu` glyph;
the old `MenuOpen` substitution is retired.

## Using it

```jsx
import { M3ThemeProvider } from '../../foundations/useM3Theme.js';
import { M3AppBar } from './M3AppBar.jsx';

<CssVarsProvider theme={theme}>
  <M3ThemeProvider theme={theme}>
    <M3AppBar configuration="large" elevation={scrolled ? 'on-scroll' : 'flat'} headline="Reports"
              show1stTrailingAction show2ndTrailingAction />
  </M3ThemeProvider>
</CssVarsProvider>
```

The bar is chrome: it does not scroll. Bind `elevation` to one scroll listener at the scaffold level,
never per screen.

## Status

| Step | Status |
|---|---|
| Code — 28 of 28 variants | **DONE** |
| Render proof — 4 modes × 28, one mode per page load | **DONE** — `library/proof/appbar/0{1..7}-{light,dark,lighthc,darkhc}.png` |
| Zero-literal grep | **DONE** |
| Figma component set | **QUEUED** — read-only .fig, no write tooling |
| Code Connect mapping | **QUEUED** — see `../../../code-connect/M3AppBar.md` |
