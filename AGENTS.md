# AGENTS.md — how to consume this design system (written for AI code agents)

## Public website (`/`)? Read this section first and skip the Material 3 export material below

The home page is being rebuilt from scratch (the first design was rejected and removed on 2026-12-05; `/` is blank until the new one is ready). **For any work on `/`, `src/site`, `src/app/(site)` or a marketing visual: read `docs/website/RESUME-HERE.md` first** (state, next action, locked decisions, non-negotiables), then `docs/website/PLAN.md`. **Precedence:** `.agents/rules/design-site.md` wins over every Material 3, unslop-on-M3 and immersive rule in this file; those govern the product screens (admin, kitchen, platform, guest menu). Update the docs at the end of every step.

This folder is a **variant-complete Material 3 (M3 Expressive) React component library**, built
against the Material 3 Design Kit .fig file with a self-verifying proof registry. Everything an agent
needs is indexed in **`design-system.json`** — the single machine-readable manifest. Read it first;
this page explains the conventions it assumes.

## What is where

| Thing | Path |
|---|---|
| **Manifest (start here)** | `design-system.json` — every component: path, typed API, fig nodes, tokens, a11y, proof, doc |
| Components | `library/src/<group>/M3<Name>.jsx` + sibling `M3<Name>.d.ts` |
| Groups (M3's own six + foundations) | `actions` · `communication` · `containment` · `navigation` · `selection` · `text-inputs` · `foundations` |
| App bar family | `library/src/navigation/AppBar/` (its own folder with assets) |
| Theme chain | `library/theme/` — load `m3-scheme-tokens.js` → `m3-sys-tokens.js` → `m3-theme.js` |
| Motion engine | `library/src/foundations/m3-motion.js` (+ `library/MOTION-MAP.md`) |
| Icon data (mandatory) | `library/src/foundations/m3-icon-paths.full.js` — the FULL 412-glyph kit map |
| DTCG tokens | `design-system/tokens/*.json` + `tokens.css` (color/typography/elevation/shape/spacing/state/motion) |
| Per-component docs | `library/docs/components/<group>/M3<Name>.md` (generated from the sources) |
| M3 guideline docs | `design-system/docs/` (1-foundations, 2-styles, 3-components) |
| Coverage (honest) | `library/VARIANT-COVERAGE.md` |
| Decisions & deviations | `design-system/DISCREPANCIES.md` (owner rulings) · `design-system/SKIPPED-FAMILIES.md` |
| Proof boards + registry | `library/proof/` — `REGISTRY.md` is the law; every family has 4-mode render proofs |

**Predictability rule:** a component named `M3Card` lives at `library/src/containment/M3Card.jsx`.
Group membership follows M3's own site IA (menus → Containment; progress/loading → Communication;
text fields → text-inputs). If you only know a name, check `design-system.json → components[]`.

## Setup (React 18 + MUI 5 UMD or bundled)

```jsx
// 1. Theme: load the chain, pick a mode (light | dark | lighthc | darkhc)
const { theme, colorScheme } = window.M3Theme.get('light');
// 2. Wrap: MUI CssVarsProvider + the library's own provider
<CssVarsProvider theme={theme} defaultColorScheme={colorScheme}>
  <CssBaseline />
  <M3ThemeProvider theme={theme}>   {/* from library/src/foundations/useM3Theme.js */}
    <App />
  </M3ThemeProvider>
</CssVarsProvider>
// 3. Icons: ensure m3-icon-paths.full.js is loaded BEFORE any component renders (#264).
```

Every component reads the theme via `useM3Theme()`; none accepts a hard-coded colour.

## Hard constraints (violations are defects, and the proof registry catches them)

1. **Zero colour literals.** Colours come from `theme.vars.palette.m3.<role>` only. High-contrast
   modes are real schemes — a literal breaks them silently.
2. **Full icon map.** 412 glyphs from the kit; never draw a glyph by hand, never guess a name (#264/G7).
3. **Motion is token-driven.** Use `springTransition` / `spatialTransition` / `effectsTransition` /
   `curveTransition` from `m3-motion.js` — never a literal `200ms ease`. All helpers self-handle
   `prefers-reduced-motion` (1 ms crossfade, never a morph). The C14 sweep fails any bare keyword or
   MUI's legacy curve.
4. **Composition, not reinvention.** Lists = `M3List` + `M3ListItem` (+ `M3ListAccordion`,
   `M3ListSwipe`, `M3RevealElement`). Pickers compose their building blocks (`M3HourCell`,
   `M3PeriodSelector`, `M3CalendarMonth`, `M3DateTextField`→`M3TextField`, `M3MenuButton`, …).
   Menus = `M3Menu` + `M3MenuItem`. Rails = `M3NavigationRail(Expanded)` + rail items.
5. **Accessibility contracts are part of the API** — roles, names, roving tabIndex, aria-state
   mirroring are verified per component (see each doc's "Accessibility (as coded)" and the C-sweeps:
   every operable control named, disabled really disabled, one tab stop per group, etc.).
6. **Deprecations:** the first-generation `Button` in the materialized kit tree is `@deprecated`
   (superseded); use `M3Button`. Respect `design-system/DISCREPANCIES.md` rulings — they are settled.
7. **XR variants are excluded** by owner ruling #35 (they exist in the kit; out of scope here).

## Variants & honesty

Per-component variant matrices (with .fig node ids) are exported from the sources themselves
(`*_VARIANTS` + `verify*()` receipt functions) and tabulated in `library/VARIANT-COVERAGE.md`.
Coverage statements are per family and never blanket claims; permutation subsets and enumerated-but-
unbuilt ranges are named explicitly there.

## Verifying a change

Any edit to a component: open its proof board (`library/proof/<family>/<slug>-{mode}.html`) — the
banner must read `AUDIT ✓ PASS` with full I7/I8 — and re-capture the four artifacts (rule RC, #303).
`library/proof/package-check.html` re-verifies the manifest ↔ filesystem ↔ docs agreement.

_The `components/`, `mui/`, `ui_kits/`, `showcase/` trees at the project root are the design-system
host's own card/bundle surface (Ent* wrappers + materialized kit extraction), not the library; the
library an agent should consume is `library/src` + `library/theme` as indexed by `design-system.json`._


## Brand: the default colour is the Restonu logo orange, not the kit purple

The product default (every restaurant with no colour of its own, and the company portal) is `BRAND_SEED` `#F7761A`, the orange of the Restonu
logo, built with Material's *content* scheme so the logo orange survives (`hct.ts`). `DEFAULT_SEED` (the kit purple) is only the baseline of the
static token CSS; do not use it as a product default. The company's logo goes in the back offices, sign-in pages and
loaders (`src/components/brand/`); a restaurant's own logo stays on the guest menu. Details: `docs/07-brand.md`.

## Designing screens: use the `unslop` skill, on Material 3 (product screens; the public site follows `design-site.md`)

Any time you design, redesign, polish or review a screen, load the **`unslop`** skill first
(`.agents/skills/unslop/SKILL.md`, or `.claude/skills/unslop/SKILL.md` for Claude Code) and follow
`.agents/rules/design-unslop.md`. That file says how the skill's taste rules map onto this project's M3 tokens, type, icons and
motion. In short: audit, write the Direction and wait for the user's answer, then fix in order, using the M3 system for every
colour, font, icon, radius and transition. unslop is by Damir Sokolovsky (@heydamir), CC BY 4.0.

## Motion, 3D and haptics: use the `immersive-web` skill, after unslop (product screens; the public site follows `design-site.md`, which lifts its restrictions)

Any time a screen needs scroll-driven motion, a pinned story, a 3D or coverflow object, tilt, a hero scene or vibration feedback, run
`unslop` first (Direction approved), then load **`immersive-web`** (`.agents/skills/immersive-web/SKILL.md`, or
`.claude/skills/immersive-web/SKILL.md` for Claude Code) and follow `.agents/rules/design-immersive.md`. In short: CSS first, CSS 3D made of
real product objects, no loops or scroll-jacking, haptics only through `src/lib/haptics.ts` with a visual twin, Hindi and Gujarati as DOM
text, and a measured budget on a throttled Indian mid-range profile. The public `/design-system` pages no longer exist (removed 2026-12-05);
the component library under `src/design-system` is the product’s own UI foundation and stays.
