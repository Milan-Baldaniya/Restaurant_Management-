# 01 — Responsive Multi-Script Design System Specification

> Note (2026-12-05): the public `/design-system` pages (`/design-system`, `/design-system/embed`, `/design-system/showcase-app`) were removed. The component library under `src/design-system` stays; wherever this document points at that route, read it as history.

**Status:** Technical Foundation Specification (Pre-Implementation Review Gate)  
**Target Workspace:** `C:\Users\MILAN\teamwork_projects\restaurant_management`  
**Cross-Project Baseline Inspected:** `D:\dev\design system\Enterprise M3 Design System.zip` (read-only)  
**Target Stack:** Next.js `14.0.0` (App Router) · React `18.3.1` · TypeScript `5.9.3` (`strict: true`) · Tailwind CSS `3.4.x` · CSS Custom Properties (`--md-sys-*`)

---

## Executive Summary

This document defines the unified, implementation-ready **Enterprise Material 3 (M3) Design System** for the Restaurant Management MVP and establishes concrete upstream improvements to strengthen `Enterprise M3 Design System.zip` for reusable cross-project adoption.

The cloned repository (`fb9c87accaee9fa0801a8d4988eb3a5b185282b3`) currently hardcodes a dark amber theme (`#f2930d` / `#120e0a` in `tailwind.config.ts` and `src/app/globals.css`), forces `<html lang="en" className="dark">` with `Work Sans`, relies on sub-44px interactive controls (`28px–36px`), and lacks tablet/desktop responsive layouts, Hindi/Gujarati typography, and per-restaurant theming. Meanwhile, `Enterprise M3 Design System.zip` provides a strong M3 Expressive token and component foundation (`library/src/` + `tokens/*.css`), but ships with static purple (`#6750A4`) palettes, MUI v5 runtime coupling, zero Tailwind CSS bindings, sub-44px legacy defaults, `375px` snackbar overflow, and Latin-only font stacks.

To bridge both without runtime bloat or accessibility regressions, the Restaurant MVP adopts **CSS Custom Properties (`--md-sys-*`) + Tailwind CSS 3.4 theme bindings + accessible React M3 primitives**, paired with runtime HCT palette generation (`@material/material-color-utilities`), automated WCAG 2.2 AA contrast guardrails, `:lang(hi)` / `:lang(gu)` script-aware typography overrides, `44px+` touch targets, and adaptive `375px` / `768px` / `1280px+` layouts.

---

## 1. Audit of `Enterprise M3 Design System.zip` (Cross-Project Baseline)

### 1.1 Archive Topology & Dual-Tree Architecture

Inspection of `D:\dev\design system\Enterprise M3 Design System.zip` (**2,643 files**, manifest `1.1.0` in `design-system.json`, package `1.2.0` in `templates/npm-package/package.json`) reveals a split architecture across two parallel component trees and multiple token formats:

| Archive Surface | File Count | Contents & Role |
|---|---:|---|
| `library/src/` & `library/theme/` | 1,470 (incl. docs/proof) | **Authoritative M3 Expressive library** per `SKILL.md:13` and `AGENTS.md:80-82`: **84 `M3*` JSX components** + `.d.ts` definitions (`useM3Theme()`, zero `@mui/material` imports) and 3 theme JS files. |
| `components/` | 692 | Host bundle surface: **35 `Ent*.jsx` MUI v5 wrappers** (`100` `Ent*` files total including `.d.ts`/`.prompt.md` across 9 groups + `components/layouts/`: `EntGrid`, `EntAdaptiveNavigation`, `EntScaffold`, `EntDashboardLayout`, `EntFormLayout`), plus `components/m3/` (`418` files total, `205` `.jsx` raw Figma extractions). |
| `templates/npm-package/` | 50 (of 82 in `templates/`) | Only TypeScript/ESM npm package (`@enterprise/m3-ui`, `tsup` + `tsc`). Ports **29 `Ent*` component files + 5 layouts + `theme.ts` + `verifyCompliance.ts`**, rather than `library/src/` `M3*`. Per `templates/npm-package/HANDOFF.md:6-29`, `tsc --noEmit` and `npm run build` have never been executed. |
| `tokens/*.css` | 9 | Root CSS custom property files (`--md-sys-*`) imported by `styles.css`: `base.css`, `colors.css`, `elevation.css`, `fonts.css`, `motion.css`, `shape.css`, `spacing.css`, `state.css`, `typography.css`. |
| `design-system/tokens/` | 12 (of 218) | DTCG JSON (`color`, `elevation`, `motion`, `shape`, `spacing`, `state`, `typography`), `tokens.css`, `webfonts.css`, `fig-tokens.css` (13 static seed themes + `wireframe`). Note: `color.json` is only a 9-line pointer to `fig-tokens.css`. |
| `mui/mui-m3-theme.js` | 1 | UMD browser bridge for `@mui/material` `^5.15.20` (`experimental_extendTheme`, `cssVarPrefix: 'md'`). |
| `audit/verifyCompliance.js` | 1 | DOM compliance verifier compiled from `templates/npm-package/src/audit/verifyCompliance.ts`. |
| Tailwind CSS Configuration | **0** | **Zero Tailwind configs or utility bindings exist** anywhere in the 2,643 archive files. |

### 1.2 Verified Strengths to Preserve

1. **Complete 49-Role M3 Color Architecture + 5-Step Tonal Surface Ladder (`tokens/colors.css:9-291`):** Separates `surface`, `surface-dim`, `surface-bright`, and `surface-container-lowest` → `surface-container-highest` across 4 shipped modes (`light`, `dark`, `light-high-contrast`, `dark-high-contrast`).
2. **Extended Semantic Roles (`tokens/colors.css:296-340`):** Defines `success`, `warning`, `info` (with `on-*` and `*-container` pairs) and an 8-step `chart-1..8` palette with a clear rule: *"Status is always icon + text + color, never colour alone."* (Note: while `tokens/colors.css:303` *claims* `3:1` adjacent contrast for `chart-1..8`, empirical WCAG 2.2 luminance math measures only **`1.00:1 – 1.45:1` (light)** and **`1.00:1 – 1.04:1` (dark)** — therefore charts **MUST** pair colors with patterns, direct data labels, or hover tooltips per WCAG 1.4.1 / 1.4.11.)
3. **Structured Layout, Spacing, Shape & Elevation Systems:**
   - **Spacing (`tokens/spacing.css:3-31`):** Strict `4dp` grid (`0` to `96px`), M3 window size classes (`compact`, `medium`, `expanded`, `large`, `xlarge`), `16px` compact / `24px` medium+ margins/gutters, `max-content: 1440px`, `pane-fixed: 360px`, `touch-target: 48px`.
   - **Elevation (`tokens/elevation.css:6-24`):** 6 levels (`0–5`), surface color as primary hierarchy signal, centrally owned z-index ladder (`sticky: 10` → `tooltip: 1500`), automatic flattening to `none` + `1px outline` in high-contrast / `prefers-contrast: more`.
   - **Shape (`tokens/shape.css:3-14`):** 10 verified corner steps (`0, 4, 8, 12, 16, 20, 28, 32, 48, 1000px`).
4. **M3 Expressive Motion & Reduced-Motion Baseline (`tokens/motion.css:1-58`, `library/src/foundations/m3-motion.js`):** 7 easings, 16 durations (`50–1000ms`), 12 Expressive springs, and `@media (prefers-reduced-motion: reduce)` clamping durations to `1ms`.
5. **Contrast-Aware Focus Ring & State Layer Primitives:**
   - `tokens/state.css:13-19` (`20` lines total; also concatenated in `design-system/tokens/tokens.css`) composites state layers (`0.08` hover, `0.10` focus/pressed, `0.16` dragged) via `currentColor` (`::after`) so overlays survive arbitrary theme changes.
   - `library/src/foundations/M3FocusRing.jsx:44-53` maps `over` surface roles (`surface`, `primary`, `*Container`, `inverseSurface`) to contrasting indicator inks (#268), preventing invisible focus rings on dark or high-contrast containers.
6. **Table & Responsive Layout Patterns (`M3DataTable.d.ts`, `EntGrid.jsx`, `EntAdaptiveNavigation.jsx`):** `M3DataTable` specifies `P1–P4` responsive column priority (P1 identity never hidden), operational states (`populated`, `loading`, `empty`, `filtered-zero`, `error`), bulk selection bars, and `tabular-nums` numeric alignment.

### 1.3 Verified Defects, Internal Drift & Restaurant MVP Gaps

| # | Defect / Gap | Exact Evidence in Archive | Impact on Reuse & Restaurant MVP |
|---|---|---|---|
| **D1** | **Dual component trees & unbuilt package** | `library/src/` (84 `M3*`) vs `templates/npm-package/` (29 `Ent*` only; `HANDOFF.md:6-17` confirms `tsc`/`tsup` never ran; `M3DataTable`, `M3Skeleton`, `M3Chart`, `M3NavigationRailExpanded` missing from npm package). | Teams cannot install a single verified package with full M3 Expressive components and responsive layouts. |
| **D2** | **Static `#6750A4` seed; zero runtime HCT generator** | `tokens/colors.css:10`, `mui/mui-m3-theme.js:33-80`, `library/theme/m3-scheme-tokens.js:6-211` hardcode hex maps; 0 matches for `material-color-utilities`, `Hct`, `argbFromHex`, or `SchemeTonalSpot`. | Blocks per-restaurant custom branding and automated WCAG contrast validation. |
| **D3** | **Extended token & HC scope drift** | `library/theme/m3-scheme-tokens.js` & `m3-theme.js` omit `success`, `warning`, `info`, `chart-1..8`; `fig-tokens.css` omits `light-high-contrast` / `dark-high-contrast` scopes (`library/theme/README.md:77-82`); `mui-m3-theme.js` omits `chart-1..8`. | Semantic colors and high-contrast modes break if consuming `library/theme/` or `fig-tokens.css` directly. |
| **D4** | **Typography & audit script drift** | `library/theme/m3-sys-tokens.js:106-107` emits `"Google Sans Text"` (dropped in `design-system/tokens/tokens.css:50-55`); `m3-sys-tokens.js:157` sets `titleLarge` weight `500` vs `400` everywhere else; `audit/verifyCompliance.js:192` detects bold at `>= 700` while M3 Bold/Emphasized is `600`. | Causes false audit failures and inconsistent headings across exports. |
| **D5** | **Focus ring thickness & opacity checker bugs** | `tokens/state.css:9` defines `3px` focus indicator thickness, whereas `M3FocusRing.jsx:62` defaults `width` to `sp[1] / 2` (`2px`). `verifyCompliance.js:80-86` checks only solid opaque backgrounds (ignores gradients/photos/scrims). | Weaker focus visibility and missed contrast failures over food photography or scrims. |
| **D6** | **Compact (`375px`) Snackbar overflow & `100%` Scaffold height** | `mui/mui-m3-theme.js:217` sets `MuiSnackbarContent` `minWidth: 344` (`M3Snackbar.d.ts:9` = `344px`). On `375px` with `16px` margins (`343px` available), snackbars overflow horizontally. `EntScaffold.jsx:28` uses `height: '100%'` instead of `100dvh`. | Horizontal page overflow on `375px` mobile and iOS/Android URL-bar viewport clipping. |
| **D7** | **Sub-44px touch targets & compliance exemptions** | `verifyCompliance.js:19-21` exempts `.MuiButton-root`, `.MuiChip-root`, `.MuiTab-root`, `.MuiBottomNavigationAction-root`, `.MuiToggleButton-root`. `mui-m3-theme.js:205,232` sets `MuiIconButton` (`40×40`) and `MuiChip` (`32px`); `EntButton.jsx:14-15` uses `32px`/`40px` (`xs`/`sm`); `M3MenuButton` (`40dp`), `M3PeriodSelector` (`40/38dp`), `M3DataTable` action `Btn` (`40px`). | Violates WCAG 2.5.5 / R3 `44px+` touch target mandate across primary mobile interactions. |
| **D8** | **Latin-only CDN fonts & Indic script breakage** | `tokens/fonts.css:4` & `webfonts.css:20-24` load only Latin `Roboto` / `Roboto Flex` (`U+0000-00FF`). `tokens/typography.css` sets `0.25–0.5px` tracking on `body-*`/`label-*` and `11px/16px` on `label-small`. `EntButton.jsx:55` hardcodes `whiteSpace: 'nowrap'`. | Breaks Devanagari (`hi`) *shirorekha*, splits Gujarati (`gu`) conjuncts, clips *matras*, and overflows translated buttons (+30–100% length). |
| **D9** | **Missing cross-project & restaurant primitives** | Missing: multi-toast queue, accessible `FileUploadDropzone`, and all restaurant-domain components (`MenuItemCard`, `StickyCartBar`, `CallWaiterControl`, `OrderStatusStepper`, `TableQrCard`, `LanguageSwitcher`, `BrandThemeCustomizer`). | Cannot build Customer QR Portal or Admin Console without domain-level M3 specifications. |

---

## 2. Concrete Improvement Plan (Cross-Project Reuse & Restaurant MVP)

### 2.1 Upstream Improvements for Reusable Cross-Project Quality (`Enterprise M3 Design System`)

To make `Enterprise M3 Design System` production-grade across any React/Next.js or MUI project, apply these 8 concrete upgrades upstream:

1. **Unify `M3*` and `Ent*` into One Verified TypeScript Package:** Merge `library/src/` (`M3DataTable`, `M3Skeleton`, `M3Chart`, `M3NavigationRailExpanded`, `M3Button` 48dp ladder) and `components/layouts/` (`EntGrid`, `EntScaffold`, `EntAdaptiveNavigation`) into `@enterprise/m3-ui`, replace hand-built date/time stubs (`HANDOFF.md:10-12`), and gate releases on `tsc --noEmit` + `tsup` CI builds.
2. **Eliminate Token & Audit Drift:**
   - Remove `"Google Sans Text"` from `library/theme/m3-sys-tokens.js:106-107` and `design-system/docs/2-styles/typography/fonts.md:24-25` to match `tokens.css:54-55`.
   - Fix `titleLarge.fontWeight` in `library/theme/m3-sys-tokens.js:157` from `500` to `400`.
   - Export `success`, `warning`, `info`, and `chart-1..8` consistently across `library/theme/m3-scheme-tokens.js`, `m3-theme.js`, `mui-m3-theme.js`, `theme.ts`, and `design-system/tokens/color.json`.
   - Fix `verifyCompliance.js:192` bold threshold (`>= 700` → `>= 600`) and extend background sampling to handle translucent surfaces/scrims over images.
   - Standardize `M3FocusRing` default `width` to `3px` (`--md-sys-state-focus-indicator-thickness`) so JSX matches `tokens/state.css:9`.
3. **Ship a Runtime HCT Theme Generator + WCAG Gate:** Bundle a framework-agnostic `@enterprise/m3-tokens` helper wrapping `@material/material-color-utilities` (`Hct` + `SchemeTonalSpot`) that outputs all 49 roles × 4 modes (`light`, `dark`, `light-high-contrast`, `dark-high-contrast`) from any seed hex and asserts AA contrast (`4.5:1` / `3:1`).
4. **Enforce `44px+` Touch Floor Globally:** Remove the `verifyCompliance.js:19-21` exemption list; enforce `min-height: 44px; min-width: 44px` (48px preferred) via visual sizing or `::after` hitboxes on `IconButton`, `Button` (`xs`/`sm`), `Chip`, `Tab`, `MenuButton`, `PeriodSelector`, and table row action buttons.
5. **Fix Compact (`375px`) & Mobile Viewport Bugs:** Change `Snackbar` compact width from `minWidth: 344px` to `min-width: 0; width: 100%; max-width: min(344px, calc(100vw - 32px))` and change `EntScaffold` from `height: 100%` to `min-height: 100dvh`.
6. **Add Multi-Script Typography & Wrapping Rules:** Ship `:lang()` tracking/line-height presets for non-Latin scripts (Devanagari, Gujarati, etc.) and replace `whiteSpace: 'nowrap'` on buttons/chips with opt-in `truncate` or `min-height` multi-line wrapping.
7. **Self-Host WOFF2 Font Subsets:** Package subsetted WOFF2 files (or Next.js `next/font` adapters) with `font-display: swap` and `font-synthesis: none` so offline/local KDS or POS terminals never stall on CDN requests.
8. **Add Missing Cross-Project Primitives:** Add a stacked/queued `ToastManager` over `M3Snackbar` and an accessible `FileUploadDropzone` (drag-and-drop, keyboard file picker, size/MIME validation, preview & error states).

### 2.2 Target Integration Architecture for Restaurant MVP

Because the Restaurant Management codebase is **Next.js 14 App Router + TypeScript + Tailwind CSS 3.4.19** (`package.json:14-30`, `tailwind.config.ts:1-85`) with zero MUI or Emotion dependencies, importing `@mui/material` + `@emotion/react` would introduce unnecessary client bundle weight, SSR style-injection complexity, and friction with existing Tailwind plugins (`@tailwindcss/forms`, `@tailwindcss/container-queries`, `tailwindcss-animate`).

Therefore, the Restaurant MVP implements the Enterprise M3 Design System via a **Three-Layer Stack** with **100% token parity**:

1. **Layer 1 — Canonical CSS Custom Properties (`src/styles/tokens.css`):** Exact `--md-sys-color-*`, `--md-sys-typescale-*`, `--md-sys-spacing-*`, `--md-sys-shape-*`, `--md-sys-elevation-*`, `--md-sys-motion-*`, and `--md-sys-state-*` tokens, dynamically overridden at runtime on `[data-restaurant-theme]` / `:root` by the HCT branding engine. Alongside every hex token (`--md-sys-color-primary: #6750A4`), emit a companion space-separated RGB channel variable (`--md-sys-color-primary-rgb: 103 80 164`) so Tailwind CSS 3.4 `<alpha-value>` opacity modifiers work with dynamic CSS variables.
2. **Layer 2 — Tailwind CSS 3.4 Bindings (`tailwind.config.ts`):** Maps flat, M3-exact Tailwind color keys (`bg-surface`, `bg-surface-container-high`, `text-on-surface`, `bg-primary`, `text-on-primary`, `bg-scrim/45`, `bg-primary/10`, `border-outline/30`, `rounded-m3-lg`, `shadow-m3-2`, `z-snackbar`, etc.) directly to `'rgb(var(--md-sys-color-*-rgb) / <alpha-value>)'` (and `m3-*` screen breakpoints), replacing hardcoded `#f2930d`, `#120e0a`, and `Work Sans`, and removing the broken `pulse-subtle` animation (`tailwind.config.ts:45`).
3. **Layer 3 — Accessible React M3 Primitives (`src/components/m3/*` & `src/components/restaurant/*`):** Lightweight, strict-TypeScript React components styled via Tailwind + `--md-sys-*` tokens, preserving `M3FocusRing` (`data-m3-focus-ring`), `.md-state-layer` (`currentColor` `::after` compositing), `44px+` hitboxes, and `prefers-reduced-motion` support (including `FoodLoader` via `lottie-react` with a static reduced-motion fallback).

```ts
// Target tailwind.config.ts token binding blueprint (Phase 1 implementation guide)
// Requires companion space-separated RGB channel vars (e.g., --md-sys-color-primary-rgb: 103 80 164)
// so Tailwind 3.4 /10, /30, /45 opacity modifiers (scrims, state layers, tonal borders) resolve cleanly.
const m3Color = (token: string) => `rgb(var(--md-sys-color-${token}-rgb) / <alpha-value>)`;

theme: {
  extend: {
    screens: {
      // Explicit M3 window size keys prevent silent breakpoint shifts on legacy /kitchen classes
      // (`md:` / `lg:`) during incremental Phase 2 rollout; replace /kitchen classes atomically.
      'm3-compact': '0px',
      'm3-medium': '600px',
      'm3-expanded': '840px',
      'm3-large': '1200px',
      'm3-xlarge': '1600px',
    },
    colors: {
      primary: m3Color('primary'),
      'on-primary': m3Color('on-primary'),
      'primary-container': m3Color('primary-container'),
      'on-primary-container': m3Color('on-primary-container'),
      secondary: m3Color('secondary'),
      'on-secondary': m3Color('on-secondary'),
      'secondary-container': m3Color('secondary-container'),
      'on-secondary-container': m3Color('on-secondary-container'),
      tertiary: m3Color('tertiary'),
      'on-tertiary': m3Color('on-tertiary'),
      'tertiary-container': m3Color('tertiary-container'),
      'on-tertiary-container': m3Color('on-tertiary-container'),
      error: m3Color('error'),
      'on-error': m3Color('on-error'),
      'error-container': m3Color('error-container'),
      'on-error-container': m3Color('on-error-container'),
      success: m3Color('success'),
      'on-success': m3Color('on-success'),
      'success-container': m3Color('success-container'),
      'on-success-container': m3Color('on-success-container'),
      warning: m3Color('warning'),
      'on-warning': m3Color('on-warning'),
      'warning-container': m3Color('warning-container'),
      'on-warning-container': m3Color('on-warning-container'),
      info: m3Color('info'),
      'on-info': m3Color('on-info'),
      'info-container': m3Color('info-container'),
      'on-info-container': m3Color('on-info-container'),
      surface: m3Color('surface'),
      'surface-dim': m3Color('surface-dim'),
      'surface-bright': m3Color('surface-bright'),
      'surface-container-lowest': m3Color('surface-container-lowest'),
      'surface-container-low': m3Color('surface-container-low'),
      'surface-container': m3Color('surface-container'),
      'surface-container-high': m3Color('surface-container-high'),
      'surface-container-highest': m3Color('surface-container-highest'),
      'surface-variant': m3Color('surface-variant'),
      'on-surface': m3Color('on-surface'),
      'on-surface-variant': m3Color('on-surface-variant'),
      background: m3Color('background'),
      'on-background': m3Color('on-background'),
      outline: m3Color('outline'),
      'outline-variant': m3Color('outline-variant'),
      'inverse-surface': m3Color('inverse-surface'),
      'inverse-on-surface': m3Color('inverse-on-surface'),
      'inverse-primary': m3Color('inverse-primary'),
      'surface-tint': m3Color('surface-tint'),
      shadow: m3Color('shadow'),
      scrim: m3Color('scrim'),
    },
  },
}
```

---

## 3. Color, Tonal Surface Hierarchy & Per-Restaurant WCAG-Safe Custom Branding

### 3.1 Exact CSS Token Schema (49 M3 Roles + Extended & Restaurant Semantics)

All color tokens use exact Enterprise M3 `--md-sys-color-*` names. Default baseline values (`#6750A4` seed) populate `:root` and `[data-theme="light"|"dark"|"light-high-contrast"|"dark-high-contrast"]` so SSR renders immediately without FOUC before restaurant-specific CSS vars are injected on the root/layout wrapper.

#### A. Core M3 Roles (Baseline Default Seed `#6750A4` — Overridden Per Restaurant)

| Role Group | Token (`--md-sys-color-*`) | Light | Dark | Light High Contrast | Dark High Contrast |
|---|---|---|---|---|---|
| **Primary** | `primary` | `#6750A4` | `#D0BCFF` | `#27174E` | `#FFF9FF` |
| | `on-primary` | `#FFFFFF` | `#381E72` | `#FFFFFF` | `#000000` |
| | `primary-container` | `#EADDFF` | `#4F378B` | `#493971` | `#D3C1FF` |
| | `on-primary-container` | `#4F378A` | `#EADDFF` | `#FFFFFF` | `#000000` |
| **Secondary** | `secondary` | `#625B71` | `#CCC2DC` | `#27174E` | `#FFF9FF` |
| | `on-secondary` | `#FFFFFF` | `#332D41` | `#FFFFFF` | `#000000` |
| | `secondary-container` | `#E8DEF8` | `#4A4458` | `#493971` | `#D3C1FF` |
| | `on-secondary-container` | `#4A4459` | `#E8DEF8` | `#FFFFFF` | `#000000` |
| **Tertiary** | `tertiary` | `#7D5260` | `#EFB8C8` | `#420E24` | `#FFF9F9` |
| | `on-tertiary` | `#FFFFFF` | `#492532` | `#FFFFFF` | `#000000` |
| | `tertiary-container` | `#FFD8E4` | `#633B48` | `#6B2F45` | `#FFB7CD` |
| | `on-tertiary-container` | `#633B48` | `#FFD8E4` | `#FFFFFF` | `#000000` |
| **Surface Ladder** | `surface` / `background` | `#FEF7FF` | `#141218` | `#FDF7FF` | `#141218` |
| | `on-surface` | `#1D1B20` | `#E6E0E9` | `#000000` | `#FFFFFF` |
| | `on-background` | `#1D1B20` | `#E6E0E9` | `#1D1B20` | `#E6E0E9` |
| | `surface-dim` | `#DED8E1` | `#141218` | `#DED8E0` | `#141218` |
| | `surface-bright` | `#FEF7FF` | `#3B383E` | `#FDF7FF` | `#3B383E` |
| | `surface-container-lowest` | `#FFFFFF` | `#0F0D13` | `#FFFFFF` | `#0F0D13` |
| | `surface-container-low` | `#F7F2FA` | `#1D1B20` | `#F8F2FA` | `#1D1B20` |
| | `surface-container` | `#F3EDF7` | `#211F26` | `#F2ECF4` | `#211F24` |
| | `surface-container-high` | `#ECE6F0` | `#2B2930` | `#ECE6EE` | `#2B292F` |
| | `surface-container-highest` | `#E6E0E9` | `#36343B` | `#E6E0E9` | `#36343A` |
| | `surface-variant` | `#E7E0EC` | `#49454F` | `#E7E0EB` | `#49454E` |
| | `on-surface-variant` | `#49454F` | `#CAC4D0` | `#25232B` | `#FFF9FF` |
| **Outlines & Inverse** | `outline` | `#79747E` | `#938F99` | `#45414A` | `#CEC8D4` |
| | `outline-variant` | `#CAC4D0` | `#49454F` | `#45414A` | `#CEC8D4` |
| | `inverse-surface` | `#322F35` | `#E6E0E9` | `#322F35` | `#E6E0E9` |
| | `inverse-on-surface` | `#F5EFF7` | `#322F35` | `#FFFFFF` | `#000000` |
| | `inverse-primary` | `#D0BCFF` | `#6750A4` | `#F1E8FF` | `#2F2056` |
| | `surface-tint` | `#6750A4` | `#D0BCFF` | `#65558F` | `#CFBDFE` |
| **Fixed & Utility** | `shadow` / `scrim` | `#000000` | `#000000` | `#000000` | `#000000` |
| *(12 fixed roles)* | `{primary,secondary,tertiary}-fixed`, `on-*-fixed`, `*-fixed-dim`, `on-*-fixed-variant` | Generated per seed via `DynamicScheme` | Same across light/dark | HC tone-locked | HC tone-locked |

#### B. Brand-Independent Semantic & Restaurant Domain Roles

Semantic status and dietary colors **MUST NOT** be derived from a restaurant's `brand_primary_hex`. Keeping them decoupled ensures a red-branded restaurant never obscures destructive/sold-out errors, and a green-branded restaurant never collides with Vegetarian vs. Non-Vegetarian compliance badges.

| Semantic Token Group | Light (`on` / `container` / `on-container`) | Dark (`on` / `container` / `on-container`) | Restaurant Domain Usage |
|---|---|---|---|
| **Error** (`--md-sys-color-error*`) | `#B3261E` / `#FFFFFF` / `#F9DEDC` / `#852221` | `#F2B8B5` / `#601410` / `#8C1D18` / `#F9DEDC` | Validation errors, cancelled orders, sold-out warnings, destructive delete actions |
| **Success** (`--md-sys-color-success*`) | `#146C2E` / `#FFFFFF` / `#C4EED0` / `#0A5222` | `#A8D5B5` / `#003913` / `#00531F` / `#C4EED0` | Order Ready/Served, Veg dietary indicator (`#146C2E` / `#22A447` graphic + label), active toggle |
| **Warning** (`--md-sys-color-warning*`) | `#8B5000` / `#FFFFFF` / `#FFDDB3` / `#6B3D00` | `#FFB870` / `#4A2800` / `#6B3D00` / `#FFDDB3` | Preparing status, Call Waiter pending alert, Eggetarian indicator, high prep-time notice |
| **Info** (`--md-sys-color-info*`) | `#00639B` / `#FFFFFF` / `#CFE5FF` / `#004A77` | `#9BCBFA` / `#003354` / `#004A77` / `#CFE5FF` | New/Placed order, table occupancy metadata, informational banners |
| **Non-Veg Indicator** (`--md-domain-diet-nonveg`) | `#B3261E` (paired with triangle-in-square + text) | `#F2B8B5` (icon) / `#B3261E` on `#FFFFFF` badge | Strict non-color-only FSSAI-style emblem + localized label |
| **Chart Ramp** (`--md-sys-color-chart-1..8`) | `#6750A4`, `#00639B`, `#146C2E`, `#8B5000`, `#7D5260`, `#00696E`, `#4F378A`, `#B3261E` | `#D0BCFF`, `#9BCBFA`, `#A8D5B5`, `#FFB870`, `#EFB8C8`, `#80D5DA`, `#CCC2DC`, `#F2B8B5` | Admin revenue/order volume analytics (**empirical adjacent contrast is `1.00:1 – 1.45:1` light / `1.00:1 – 1.04:1` dark**, below `3:1` — **MUST** pair with patterns, direct data labels, or hover tooltips per WCAG 1.4.1 / 1.4.11) |
| **QR Quiet Zone** (`--md-domain-qr-fg` / `-bg`) | `#000000` / `#FFFFFF` | `#000000` / `#FFFFFF` (**Invariant**) | Printable & screen-rendered `TableQrCard` — never dark-inverted |

### 3.2 Runtime HCT Theme Generation Per Restaurant

Each restaurant stores a `theme_config` object (persisted in Supabase `restaurants` and resolved server-side for initial SSR `<style>` injection to eliminate flash of unstyled content):

```ts
export interface RestaurantThemeConfig {
  brandPrimaryHex: string;         // e.g., "#D95D24" (validated #RRGGBB)
  brandSecondaryHex?: string;      // optional override; defaults to HCT SchemeTonalSpot secondary
  defaultMode: 'light' | 'dark' | 'system';
  allowCustomerModeToggle: boolean;
  contrastMode: 'standard' | 'high';
}
```

**Generation Pipeline (`@material/material-color-utilities`):**
1. Parse `brandPrimaryHex` via `argbFromHex(hex)` → `Hct.fromInt(argb)` (and derive `primaryPalette = TonalPalette.fromHct(sourceHct)`).
2. Construct `new DynamicScheme({ sourceColorArgb, variant: Variant.TONAL_SPOT, isDark, contrastLevel, primaryPalette, secondaryPalette, tertiaryPalette, neutralPalette, neutralVariantPalette })` where `contrastLevel = 0.0` (`standard`) or `1.0` (`high`), using `TonalPalette.fromInt(argbFromHex(brandSecondaryHex))` for `secondaryPalette` when `brandSecondaryHex` is supplied (rather than mutating `SchemeTonalSpot`, so `MaterialDynamicColors` preserves tone-pair relationships), and deriving neutral/neutral-variant/tertiary palettes from `SchemeTonalSpot`.
3. Run the deterministic WCAG 2.2 AA contrast gate (Section 3.3) on both primary (`primary` / `on-primary` / `primary-container` / `on-primary-container`) and secondary (`secondary` / `on-secondary` / `secondary-container` / `on-secondary-container`) token pairs before emitting CSS variables.
4. Map all 49 `MaterialDynamicColors` roles to both `--md-sys-color-*` hex and `--md-sys-color-*-rgb` (`R G B` channel) CSS custom properties for the active mode (`light`, `dark`, `light-high-contrast`, `dark-high-contrast`).
5. **Server + Client Parity:** Compute the CSS variable string on the server in `src/app/r/[slug]/layout.tsx` (and Admin preview) and pass into `<div style={cssVars}>` or inline `<style id="restaurant-theme">`, ensuring SSR HTML already carries the restaurant's exact brand palette.

### 3.3 Automated WCAG 2.2 AA Contrast Guardrails & Safe Fallbacks

Because restaurants can pick arbitrary hex colors—including bright yellows (`#FFD600`), pastel pinks, or neon oranges (`#F2930D`) that fail `4.5:1` with white text—the theme generator **MUST** run a deterministic WCAG contrast gate before emitting tokens:

| Token Pair | Minimum Ratio | Target Ratio | Automated Fallback Algorithm |
|---|---:|---:|---|
| `on-primary` on `primary` & `on-secondary` on `secondary` | **4.5:1** | 4.5:1+ (7.0:1+ HC) | Evaluate `contrastRatio(role, #FFFFFF)` vs `contrastRatio(role, #1D1B20)` / HCT tone 10 vs 100. If neither reaches `4.5:1`, step HCT tone away from midpoint (`tone - 4` in light, `tone + 4` in dark) until `on-primary` / `on-secondary` clears `4.5:1`. |
| `on-primary-container` on `primary-container` & `on-secondary-container` on `secondary-container` | **4.5:1** | 7.0:1+ | Adjust `on-*-container` HCT tone (`<= 20` light / `>= 90` dark) while keeping `*-container` soft (`tone 90` light / `tone 30` dark). |
| `primary` text/icons on `surface` & `surface-container-high` | **4.5:1** | 4.5:1+ | Clamp `primary` HCT tone (`<= 40` in light, `>= 80` in dark) for text/link accents (`--md-sys-color-primary`). Preserve original `brandPrimaryHex` only for decorative swatches or non-text accent borders that satisfy `>= 3.0:1`. |
| `on-surface` on `surface`..`surface-container-highest` | **4.5:1** | 12.0:1+ | Fixed neutral-tonal mapping (Light `on-surface` tone 10 on tone 90–100; Dark `on-surface` tone 90 on tone 6–22). |
| `on-surface-variant` on `surface-container-highest` | **4.5:1** | 4.5:1+ | Light `tone <= 30`, Dark `tone >= 80`. |
| `outline` on `surface` / focus ring on container (`over`) | **3.0:1** | 3.5:1+ | `outline` clamped to `tone <= 50` light / `>= 60` dark; focus ring uses `M3FocusRing` `over` surface mapping (`surface -> secondary`, `primary -> on-primary`, `*Container -> on-*-container`, `inverseSurface -> inverse-on-surface`). |
| Dish photo text overlays | **4.5:1** | 4.5:1+ | Always place text/badges over a solid `--md-sys-color-surface-container` footer or an explicit gradient scrim (`linear-gradient(to top, rgba(0,0,0,0.78), rgba(0,0,0,0))` with `#FFFFFF` text) — never raw text over arbitrary food photography. |

---

## 4. Multi-Script Typography System (`en`, `hi`, `gu`)

### 4.1 Font Loading, Stacks & Numeral Rules

The existing repository (`src/app/layout.tsx:18`) loads only `Work Sans`, and `Enterprise M3 Design System.zip` loads only Latin `Roboto Flex`. Neither supports Devanagari (`hi`, Unicode `U+0900–U+097F`) or Gujarati (`gu`, Unicode `U+0A80–U+0AFF`).

**Target Font Architecture (Next.js `next/font/google` or Self-Hosted WOFF2):**
- Load via `next/font/google` in `src/app/layout.tsx` (automatically self-hosted by Next.js at build time with `display: 'swap'`, zero external runtime Google Fonts latency) or bundled WOFF2 files in `public/fonts/`:
  - **English / Latin (`en`):** `Roboto` (`400, 500, 600, 700`) or `Roboto_Flex` (`--font-latin`)
  - **Hindi / Devanagari (`hi`):** `Noto_Sans_Devanagari` (`400, 500, 600, 700`, `--font-devanagari`)
  - **Gujarati (`gu`):** `Noto_Sans_Gujarati` (`400, 500, 600, 700`, `--font-gujarati`)
  - **Monospace / POS Numerals (`tabular`):** `Roboto_Mono` (`400, 500`, `--font-mono`)
  - **Icons:** `Material Symbols Rounded` (single `<link>` or self-hosted variable font; remove the duplicate `<link>` tags at `src/app/layout.tsx:19-20`).
- **Mandatory Font Synthesis Guard:** Set `font-synthesis: none;` globally so browsers never faux-bold or faux-italic Devanagari or Gujarati glyphs when `500`/`600` weights are requested.
- **Script-Aware `--md-ref-typeface-plain` Binding (Nested Subtree Safe):**
  In CSS, custom property `var()` references resolve at the element where they are declared—so an intermediate `:root { --md-sys-typescale-font-plain: var(--md-ref-typeface-plain); }` alias would remain stuck on English inside `<section lang="hi">` under `<html lang="en">` (such as `/design-system` specimens or Admin live previews). Bind typography classes directly to `var(--md-ref-typeface-plain)` **and** redeclare `--md-sys-typescale-font-plain: var(--md-ref-typeface-plain);` inside `:where(:lang(hi), :lang(gu))`:
  ```css
  :root {
    --md-ref-typeface-plain: var(--font-latin), system-ui, -apple-system, sans-serif;
    --md-ref-typeface-mono: var(--font-mono), ui-monospace, SFMono-Regular, monospace;
    --md-sys-typescale-font-plain: var(--md-ref-typeface-plain);
  }
  :where(:lang(hi)) {
    --md-ref-typeface-plain: var(--font-devanagari), var(--font-latin), "Kohinoor Devanagari", "Nirmala UI", sans-serif;
    --md-sys-typescale-font-plain: var(--md-ref-typeface-plain);
  }
  :where(:lang(gu)) {
    --md-ref-typeface-plain: var(--font-gujarati), var(--font-latin), "Kohinoor Gujarati", "Shruti", "Nirmala UI", sans-serif;
    --md-sys-typescale-font-plain: var(--md-ref-typeface-plain);
  }
  ```
- **Currency, Quantities & Time Formatting:** Always render prices (`₹`, `$`, etc.), item counts, table numbers, and order timestamps using **Western Arabic numerals (`0–9`)** with `font-variant-numeric: tabular-nums; font-feature-settings: "tnum" 1;` via `Intl.NumberFormat` (e.g., `en-IN` with `numberingSystem: 'latn'`) so kitchen/POS staff and guests share unambiguous numerical alignment across `en`, `hi`, and `gu`.

### 4.2 Complete 15-Style M3 Type Scale (Baseline + Emphasized)

Reconciles `tokens/typography.css:6-80` and fixes `m3-sys-tokens.js:157` (`title-large` weight is `400` baseline / `500` emphasized):

| Role | Token Prefix (`--md-sys-typescale-*`) | Size | Line Height (`en`) | Tracking (`en`) | Weight (Base / Emph) | Primary Restaurant MVP Usage |
|---|---|---:|---:|---:|---:|---|
| **Display Large** | `display-large` | `57px` | `64px` (1.12) | `-0.25px` | `400 / 500` | Marketing/design-system hero only |
| **Display Medium** | `display-medium` | `45px` | `52px` (1.16) | `0px` | `400 / 500` | Large kiosk / wall-display banner |
| **Display Small** | `display-small` | `36px` | `44px` (1.22) | `0px` | `400 / 500` | Order success confirmation hero / KPI highlight |
| **Headline Large** | `headline-large` | `32px` | `40px` (1.25) | `0px` | `400 / 500` | Admin page title (`1280px+`) |
| **Headline Medium** | `headline-medium` | `28px` | `36px` (1.29) | `0px` | `400 / 500` | Restaurant name in portal header / section header |
| **Headline Small** | `headline-small` | `24px` | `32px` (1.33) | `0px` | `400 / 500` | Mobile page title (`375px`), Sheet/Dialog header |
| **Title Large** | `title-large` | `22px` | `28px` (1.27) | `0px` | **`400 / 500`** | Top App Bar title, KDS table header |
| **Title Medium** | `title-medium` | `16px` | `24px` (1.50) | `0.15px` | `500 / 600` | `MenuItemCard` dish title, category heading, cart total |
| **Title Small** | `title-small` | `14px` | `20px` (1.43) | `0.10px` | `500 / 600` | Order ticket card title, DataTable column header |
| **Body Large** | `body-large` | `16px` | `24px` (1.50) | `0.50px` | `400 / 500` | Form inputs (`>=16px` prevents iOS Safari zoom), primary copy |
| **Body Medium** | `body-medium` | `14px` | `20px` (1.43) | `0.25px` | `400 / 500` | Dish descriptions, order notes, table body cells |
| **Body Small** | `body-small` | `12px` | `16px` (1.33) | `0.40px` | `400 / 500` | Helper text, timestamps, secondary metadata |
| **Label Large** | `label-large` | `14px` | `20px` (1.43) | `0.10px` | `500 / 600` | Buttons, Tabs, Sticky Cart CTA, Filter Chips |
| **Label Medium** | `label-medium` | `12px` | `16px` (1.33) | `0.50px` | `500 / 600` | Badges, status pills, bottom nav labels |
| **Label Small** | `label-small` | `11px` | `16px` (1.45) | `0.50px` | `500 / 600` | Micro-captions (`en` only; **floored to `12px` in `hi`/`gu`**) |

### 4.3 Script-Aware Rules for Hindi (`hi`) & Gujarati (`gu`)

1. **Zero Letter-Spacing (`letter-spacing: 0`) Across All Indic Styles:** Any positive or negative CSS `letter-spacing` breaks the Devanagari headline bar (*shirorekha*) and separates Gujarati *matras* (vowel signs) and conjuncts. Override all `--md-sys-typescale-*-tracking` variables to `0px` under `:lang(hi)` and `:lang(gu)` (and forbid Tailwind `tracking-wide`/`tracking-tight` on multi-script containers).
2. **Expanded Line-Height Ratios (`1.50× – 1.65×`):** Devanagari upper *matras* (`ि`, `ी`, `े`, `ै`, `ं`) + lower *matras* (`ु`, `ू`, `ृ`) and Gujarati stacked conjuncts + loops (`ુ`, `ૂ`, `ૃ`) require taller vertical ascender/descender clearance than Latin:
   - `body-*`, `title-medium`, `title-small`, `label-*`: **`line-height: 1.6` (min `1.5`)**
   - `headline-*`, `title-large`: **`line-height: 1.45`**
   - `display-*`: **`line-height: 1.3`**
3. **12px Minimum Floor for Indic Micro-Labels:** Under `:lang(hi)` and `:lang(gu)`, override `--md-sys-typescale-label-small-size` from `11px` to `12px` and `--md-sys-typescale-label-small-line-height` to `20px` (`1.67×`), and bump `body-small` / `label-medium` line-height from `16px` to `20px`.
4. **Wrapping, Text Expansion (+30–100%) & Non-Clipping:**
   - **Never** hardcode `white-space: nowrap` on buttons, chips, category tabs, or status pills (fixing `EntButton.jsx:55`).
   - Use `white-space: normal; word-break: keep-all; overflow-wrap: break-word; text-align: center;` inside flexible `min-height: 44px` (`48px` preferred) controls with `padding-block: 8px` so 2-line Hindi/Gujarati labels expand vertically without clipping or horizontal overflow.
   - For dish titles (`MenuItemCard`), allow `line-clamp-2` (`display: -webkit-box; -webkit-line-clamp: 2`) and `line-clamp-3` on descriptions with expanded `line-height` so descenders are never clipped by `overflow: hidden` boxes.
   - **Minimum `16px` (`body-large`) on `<input>` / `<textarea>` / `<select>`** to prevent mobile iOS Safari auto-zoom across all 3 scripts.

```css
/* Mandatory script-aware overrides in src/styles/typography.css */
:where(:lang(hi), :lang(gu)) {
  /* Redeclare font-plain alias on nested mixed-language subtrees (<section lang="hi|gu">) */
  --md-sys-typescale-font-plain: var(--md-ref-typeface-plain);

  /* Zero tracking across all 15 M3 styles (protects Devanagari shirorekha & Gujarati conjuncts) */
  --md-sys-typescale-display-large-tracking: 0px;
  --md-sys-typescale-display-medium-tracking: 0px;
  --md-sys-typescale-display-small-tracking: 0px;
  --md-sys-typescale-headline-large-tracking: 0px;
  --md-sys-typescale-headline-medium-tracking: 0px;
  --md-sys-typescale-headline-small-tracking: 0px;
  --md-sys-typescale-title-large-tracking: 0px;
  --md-sys-typescale-title-medium-tracking: 0px;
  --md-sys-typescale-title-small-tracking: 0px;
  --md-sys-typescale-body-large-tracking: 0px;
  --md-sys-typescale-body-medium-tracking: 0px;
  --md-sys-typescale-body-small-tracking: 0px;
  --md-sys-typescale-label-large-tracking: 0px;
  --md-sys-typescale-label-medium-tracking: 0px;
  --md-sys-typescale-label-small-tracking: 0px;

  /* Expanded line-heights: 1.3x display, 1.45x headline/title-large, 1.50x-1.67x body/label */
  --md-sys-typescale-display-large-line-height: 74px;   /* 1.30x of 57px */
  --md-sys-typescale-display-medium-line-height: 59px;  /* 1.31x of 45px */
  --md-sys-typescale-display-small-line-height: 47px;   /* 1.31x of 36px */
  --md-sys-typescale-headline-large-line-height: 46px;  /* 1.44x of 32px (~1.45x) */
  --md-sys-typescale-headline-medium-line-height: 41px; /* 1.46x of 28px (~1.45x) */
  --md-sys-typescale-headline-small-line-height: 35px;  /* 1.46x of 24px (~1.45x) */
  --md-sys-typescale-title-large-line-height: 32px;     /* 1.45x of 22px */
  --md-sys-typescale-title-medium-line-height: 26px;
  --md-sys-typescale-title-small-line-height: 22px;
  --md-sys-typescale-body-large-line-height: 26px;
  --md-sys-typescale-body-medium-line-height: 23px;
  --md-sys-typescale-body-small-line-height: 20px;
  --md-sys-typescale-label-large-line-height: 22px;
  --md-sys-typescale-label-medium-line-height: 20px;
  --md-sys-typescale-label-small-size: 12px;
  --md-sys-typescale-label-small-line-height: 20px;
}
```

---

## 5. Mobile-First Responsive Grid, Layout Scaffolds & Breakpoints (`375px`, `768px`, `1280px+`)

### 5.1 M3 Window Size Classes & Exact Grid Mapping

The design system builds **mobile-first** starting at `375px` and scales smoothly through M3 window size classes (`tokens/spacing.css:18-29`):

| M3 Size Class | Viewport Range | Target Audit Width | Columns | Margin / Gutter | Max Content Width | Primary Navigation Pattern |
|---|---|---|---:|---:|---:|---|
| **Compact** | `0 – 599px` | **`375px`** | **4** | `16px` / `16px` | `100%` | **Bottom Navigation Bar** (3–5 destinations, `64–80px` height + safe-area) |
| **Medium** | `600 – 839px` | **`768px`** | **8** | `24px` / `24px` | `100%` | **Navigation Rail** (`80px` width) |
| **Expanded** | `840 – 1199px` | `1024px` | **12** | `24px` / `24px` | `100%` | **Navigation Rail** (`80px`) or **Modal/Standard Drawer** |
| **Large** | `1200 – 1599px` | **`1280px+`** | **12** | `24px` / `24px` | `1440px` | **Docked Standard Drawer** (`256–320px`) or **Expanded Rail** |
| **XLarge** | `1600px+` | `1600px+` | **12** | `24px` / `24px` | `1440px` (centered) | **Docked Standard Drawer** |

*Tailwind Breakpoint Alignment:* Configure explicit M3 `screens` keys in `tailwind.config.ts` (`m3-compact: '0px'`, `m3-medium: '600px'`, `m3-expanded: '840px'`, `m3-large: '1200px'`, `m3-xlarge: '1600px'`) alongside Tailwind's default `sm`/`md`/`lg` so untouched legacy routes (such as `/kitchen` `md:flex-row` / `lg:flex`) do not silently shift during incremental Phase 2 rollout—and migrate `/kitchen` breakpoint utilities atomically when replacing `/kitchen` in Phase 2. `768px` cleanly triggers `m3-medium` and `1280px` cleanly triggers `m3-large`.

### 5.2 Adaptive Layouts: Customer QR Portal, Admin Console & KDS

| Surface | `375px` (Compact) | `768px` (Medium / Tablet) | `1280px+` (Large / Laptop) |
|---|---|---|---|
| **Customer QR Menu** (`/r/[slug]/menu`) | 1-col menu grid; sticky Top App Bar (Logo + Table badge + `LanguageSwitcher` + `CallWaiter`); horizontal scroll category chips; sticky `StickyCartBar` above bottom nav | 2-col menu grid (`24px` gutter); category tabs + dietary filter bar; `StickyCartBar` / `BottomSheet` cart preview | 3-col menu grid (`max-w-[1440px]`); optional persistent right **`OrderSummarySheet` (`SideSheet`, `360–400px`)** alongside 2–3 col menu |
| **Customer Orders / Tracking** (`/r/[slug]/orders`, `success`) | Single-col stacked order cards with vertical/compact `OrderStatusStepper` | 2-col active/past order summary or single-pane push detail | Split-pane (`360px` order list + `flex-1` receipt & live tracker) |
| **Admin Console** (`/admin/*`) | Bottom Navigation Bar (`4` destinations); **`DataTable` collapses to `ListItem` cards** (`P1`+`P2` only); full-screen `BottomSheet` editors | `80px` Navigation Rail; `DataTable` shows `P1–P3` columns; **single-pane push navigation** for list-detail (`768px < 840px` min split threshold) | Docked `256px` Navigation Drawer; `DataTable` shows all `P1–P4` columns; **two-pane split (`360px` list + `24px` gap + `flex-1` detail)** + `SideSheet` (`400px`) form editors |
| **Kitchen Display System (KDS)** (`/kitchen`) | 1-col priority ticket stack + top `WaiterAlertBanner` strip + status filter chips | 2-col ticket grid (`24px` gutter) + persistent `WaiterAlertBanner` rail/strip | 3–4 col Kanban/ticket grid (`Placed / Preparing / Ready`) + live `WaiterAlertBanner` queue + quick search/filter bar |

### 5.3 Zero-Overflow, Viewport, Elevation, Shape & Motion Rules

1. **Zero Horizontal Overflow (`scrollWidth <= innerWidth`):**
   - Root shell uses `min-height: 100dvh; overflow-x: clip;` (never `overflow-x: hidden` on sticky ancestors, and never `height: 100dvh; overflow: hidden` as in `customer/page.tsx:58`).
   - **Fluid Snackbar (`D6` fix):** `min-width: 0; width: max-content; max-width: min(344px, calc(100vw - 32px));` — prevents the `344px > 343px` overflow at `375px`.
   - Scrollable horizontal strips (category tabs, dietary chips) must use `overflow-x: auto; max-width: 100%;` with `scrollbar-width: none` / defined `.no-scrollbar` utility (fixing undefined `no-scrollbar` / `scrollbar-hide` at `menu/page.tsx:138` and `kitchen/page.tsx:393`).
2. **Safe-Area & Fixed Bottom Clearances:** Sticky bottom bars (`StickyCartBar`, Bottom Navigation) apply `padding-bottom: max(12px, env(safe-area-inset-bottom))`, and scrollable main content applies matching `padding-bottom` so the last menu item is never occluded behind the sticky bar.
3. **Z-Index & Elevation Ladder (`tokens/elevation.css`):**
   - `--md-sys-z-sticky: 10` (`StickyCartBar`, category tabs) → `app-bar: 100` → `drawer-standard: 200` → `fab: 300` → `scrim: 1000` → `drawer-modal: 1100` → `dialog: 1200` → `menu: 1300` → `snackbar: 1400` → `tooltip: 1500`.
   - **High-Contrast Mode:** All `level1`–`level5` shadows flatten to `none`, and cards/sheets gain `1px solid var(--md-sys-color-outline)`.
4. **Shape & Motion:**
   - Cards: `--md-sys-shape-corner-large` (`16px`); Buttons/Chips: `corner-full` (`1000px`) or `corner-small` (`8px`); Sheets/Dialogs: `corner-extra-large` (`28px`); TextFields: `corner-extra-small` (`4px` top) or `corner-small` (`8px`).
   - Transitions use `--md-sys-motion-easing-standard` (`cubic-bezier(0.2, 0, 0, 1)`) at `short4` (`200ms`) / `medium2` (`300ms`), and `@media (prefers-reduced-motion: reduce)` collapses all animations/transitions to `1ms` and pauses `FoodLoader` Lottie loops.

---

## 6. Touch Targets (`44px+`) & Accessibility Baseline

### 6.1 Mandatory `44×44px` Minimum / `48×48px` Preferred Hitbox Specification

Every interactive element (buttons, icon buttons, chips, tabs, quantity steppers, checkboxes, switches, menu links, back arrows, table row actions, dismiss buttons) **MUST** have a rendered or expanded pointer hit target of **at least `44×44px`** (`48×48px` preferred per `--md-sys-layout-touch-target: 48px`), with **at least `8px` spacing** between adjacent touch targets.

| Control | Visual Size | Hitbox Strategy (CSS `::after` / Padding) | Fixes Legacy / Archive Violation |
|---|---|---|---|
| **Standard / Primary Buttons** | `min-height: 44px` (`48px` primary CTA) | Native box `min-h-[44px]` (`min-h-[48px]` for CTA); `padding: 10px 20px` | Fixes `EntButton` `32px`/`40px` & `menu/page.tsx:265` `h-9` (`36px`) |
| **IconButton / Back Arrow / Stepper `−` `+`** | `24px–32px` visible pill or `40px` circle | `position: relative; min-width: 44px; min-height: 44px;` (preferred `48×48px`) or `32px` visual pill with `::after { inset: -6px }` | Fixes `MuiIconButton` (`40px`), `menu/page.tsx:129` (`size-8`), `menu/page.tsx:274` (`h-7 w-7`) |
| **Filter / Category Chips** | `32px–36px` visual pill | `min-height: 44px` wrapper or `::after { inset: -6px 0 }` with `gap: 8px` | Fixes `MuiChip` (`32px`) exemption in `verifyCompliance.js:19` |
| **Tabs (`M3Tab`)** | `48px` single-line / `min-h-[56px]` wrapped | Full-height `min-h-[48px]` interactive tab button | Fixes `verifyCompliance.js:20` `.MuiTab-root` exemption |
| **Switch / Checkbox / Radio** | `52×32px` track / `18×18px` box | `48×48px` interactive label/target box | Ensures focus ring hugs track/box while hitbox stays `48×48px` |
| **DataTable Row Actions** | `36px` visual icon/button | `min-w-[44px] min-h-[44px]` hit target; dense table rows `-4` stay `>= 44px` | Fixes `M3DataTable` `40px` action button |

### 6.2 Focus, Screen Readers & Non-Color-Only Semantics

1. **Focus Indicator (`M3FocusRing` + `:focus-visible`):**
   - `3px solid` (`--md-sys-state-focus-indicator-thickness: 3px`) with `2px` outward offset (`--md-sys-state-focus-indicator-offset: 2px`), marked `data-m3-focus-ring=""`.
   - Indicator color is **always** derived from the underlying `over` surface role (`surface -> secondary`, `primary -> on-primary`, `primary-container -> on-primary-container`, `error -> on-error`, `inverse-surface -> inverse-on-surface`) so focus rings pass `>= 3.0:1` in every custom brand color and mode.
2. **Semantic HTML & ARIA:**
   - `<button type="button">` for all actions (never `<div onClick>` as in `customer/page.tsx:61-66`).
   - `<nav aria-label="...">` with `aria-current="page"` on active route items.
   - `aria-live="polite"` for cart updates, filter result counts, and snackbar notifications; `role="alert"` (`aria-live="assertive"`) for critical order errors and incoming KDS `WaiterAlertBanner` notifications.
   - `role="dialog" aria-modal="true"` with focus trap and `Escape` close on `Dialog`, `BottomSheet`, and `SideSheet`.
3. **Non-Color-Only Encoding:**
   - **Dietary:** Veg = green (`--md-sys-color-success`) **square-with-circle icon + text label** ("Veg" / "शाकाहारी" / "શાકાહારી"); Non-Veg = red (`--md-sys-color-error`) **square-with-triangle icon + text label**; Egg = amber **square-with-diamond/circle + text label**.
   - **Order Status & Alerts:** Every status (`Placed`, `Preparing`, `Ready`, `Served`, `Cancelled`, `Call Waiter`) pairs **distinct Material Symbol icon + localized text + tonal container**.

---

## 7. Core Component Specifications (Reusable M3 + Restaurant MVP)

### 7.1 Reusable M3 Primitives (`src/components/m3/`)

| Component | Variants & Tokens | Sizes & Touch (`44px+`) | Responsive & Multi-Script (`en`/`hi`/`gu`) | States & A11y |
|---|---|---|---|---|
| **`Button`** | `filled` (`primary`/`on-primary`), `tonal` (`secondary-container`), `outlined` (`outline`), `text`, `elevated` (`surface-container-low` + `level1`), `destructive` (`error`) | `sm`: `min-h-[44px]`, `md` (default): `min-h-[48px]`, `lg`: `min-h-[56px]`; pill `corner-full` | **No `nowrap`**; `py-2 px-5 flex-wrap` allows 2-line Hindi/Gujarati expansion without overflow | `.md-state-layer`, `M3FocusRing` (`over` role), `disabled` (`0.12` container / `0.38` content), `loading` spinner (`aria-busy="true"`) |
| **`IconButton`** | `standard`, `filled`, `tonal`, `outlined` | Visual `40px` (`sm`) or `48px` (`md`), **mandatory `44×44px` (`48px` pref.) hitbox** | Optional `aria-label` tooltip on desktop (`>=1200px`) | Toggle support (`aria-pressed`), `M3FocusRing` |
| **`Card`** | `elevated` (`surface-container-low` + `level1`), `filled` (`surface-container-highest`), `outlined` (`surface` + `outline-variant`) | `corner-large` (`16px`); `16px` padding (`375px`) / `20–24px` (`768px+`) | Fluid width `w-full`; HC adds `1px solid outline` | Interactive cards wrap a single `<button>`/`<a>` or explicit CTA; never nested clickable divs |
| **`Chip` & `Tabs`** | `Assist`, `Filter` (`secondary-container` + check icon when selected), `Input`, `Suggestion`; Primary & Secondary `Tabs` | Visual `32–36px` chip with **`44px` min hitbox** (`::after`); `48px` tab height (`min-h-[48px]`) | `FilterChip` wraps text cleanly; `Tabs` scroll horizontally (`375px`) with `scroll-snap-type` & visible overflow fade | `aria-selected` / `aria-pressed`, keyboard arrow nav (`tablist` / `tab`) |
| **`TextField` & `Select`** | `outlined` (`outline` border, `2px primary` focus) & `filled` (`surface-container-highest`) | `min-h-[56px]` container; **input text `>= 16px` (`body-large`)** | Floating label respects `:lang(hi/gu)` `line-height: 1.5` (`overflow: visible`); full-width on `375px` | `<label htmlFor>`, `aria-invalid`, `aria-describedby` for error/helper text (`error` icon + text) |
| **`Dialog`, `BottomSheet`, `SideSheet`** | `surface-container-high` (`level3`), `scrim` (`rgba(0,0,0,0.45)`), `corner-extra-large` (`28px`) | Close button `>= 44×44px`; `BottomSheet` max-height `90dvh` with drag handle (`36×4px` inside `44px` hit zone); `SideSheet` `360–400px` wide | `BottomSheet` on `375px`/`768px` transforms to `SideSheet` or centered `Dialog` (`max-w-[560px]`) on `1280px+` | Focus trap, `Escape` dismiss, `aria-modal="true"`, restores trigger focus on close |
| **`AdaptiveNavigation`** | `surface-container` (`level2` mobile bar / `level0` rail & drawer), `secondary-container` active pill | Bottom bar item `min-h-[48px] min-w-[64px]`; Rail/Drawer item `min-h-[48px]` | `compact (375px)`: Bottom Bar; `medium (768px)`: `80px` Rail; `large (1280px+)`: `256px` Docked Drawer | `<nav aria-label>`, `aria-current="page"`, 2-line Indic label support on bottom bar/drawer |
| **`DataTable`** | `surface-container-lowest`, `outline-variant` dividers, `sticky` header, bulk action bar (`primary-container`) | Row height `52px` (`density=0`), `48px` (`-2`), **`44px` (`-4` floor)**; row actions `>= 44×44px` | **`375px`: collapses to `ListItem` card stack (`P1`+`P2`)**; `768px`: `P1–P3`; `1280px+`: `P1–P4` | Visually hidden `<caption>`, `aria-sort`, operational states (`populated`, `loading`, `empty`, `filtered-zero`, `error`) |
| **`Snackbar` & Toast Queue** | `inverse-surface` / `inverse-on-surface` (`level3`, `z-snackbar: 1400`) | Action button `>= 44px` height; close `IconButton` `>= 44×44px` | **Fluid on `375px`: `max-width: min(344px, calc(100vw - 32px))`**; positioned above `StickyCartBar` + Bottom Bar | `role="status"` (`aria-live="polite"`), max 2 stacked toasts, pause auto-dismiss on hover/focus |
| **`Skeleton`** | `surface-container-high` shimmer (`1.5s` linear sweep, static tint on `prefers-reduced-motion`) | Matches exact target dimensions (`MenuItemCard`, `DataTable` rows) | Responsive grid parity prevents CLS (`< 0.1`) | `aria-hidden="true"` inside `aria-busy="true"` region |
| **`FileUploadDropzone`** *(New)* | `surface-container-low` dashed `outline` border (`primary-container` on drag-over) | Browse button `>= 48px`; remove/replace image button `>= 44×44px` | Full-width dropzone (`375px` camera/gallery picker) → side-by-side preview + metadata (`768px+`) | Native `<input type="file">` keyboard accessible, live validation (`image/webp,png,jpeg`, size limit) |

### 7.2 Restaurant MVP Domain Components (`src/components/restaurant/`)

#### 1. `MenuItemCard`
- **Purpose:** Displays a dish in the Customer QR Menu and Admin preview across `1` (`375px`), `2` (`768px`), and `3` (`1280px+`) column grids.
- **Visual & Token Spec:** `Outlined` or `Elevated` Card (`surface-container-low`, `corner-large: 16px`, `1px outline-variant` border).
  - **Image Slot:** `aspect-[4/3]` or `96×96px` thumbnail on compact horizontal variant (`next/image` via Supabase Storage, fallback placeholder icon on `surface-container-high` — never letter initials as in `menu/page.tsx:289`). Optional offer ribbon (`tertiary-container` / `on-tertiary-container`) placed in corner badge with `>= 4.5:1` contrast.
  - **Dietary & Metadata Row:** Mandatory non-color-only FSSAI-style square emblem + localized text (`Veg` / `Non-Veg` / `Egg`), optional spice level / allergen `Chip` (`min-h-[28px]` non-interactive tag, or `44px` if clickable filter).
  - **Typography & Multi-Script:** Title (`title-medium`, `line-clamp-2`, `:lang(hi/gu)` `line-height: 26px`); description (`body-medium`, `on-surface-variant`, `line-clamp-2/3`); price row (`tabular-nums` Western digits `0–9`: discounted price in `title-medium` `on-surface`, original price in `body-small` `line-through` `on-surface-variant`).
  - **Quantity Control (`44px+`):** Initial `"Add"` `Tonal`/`Filled` button (`min-h-[44px] min-w-[88px]`) morphing into a `−  qty  +` stepper where both `−` and `+` buttons have **`44×44px` minimum hit targets** and `aria-label="Decrease quantity of <dish>"`. Sold-out items disable the control (`0.38` opacity) and show an `error-container` `"Sold Out"` badge.

#### 2. `StickyCartBar` & `OrderSummarySheet`
- **Purpose:** Persistent mobile/tablet cart summary and checkout drawer/sheet.
- **Responsive Spec:**
  - **`375px` & `768px`:** `StickyCartBar` (`surface-container-highest` or `primary`, `level3`, `z-sticky: 10`, `min-h-[56px]`, `corner-large: 16px`, `mx-4` fluid width `calc(100% - 32px)`) anchored above bottom navigation + safe-area inset (`bottom: calc(64px + env(safe-area-inset-bottom) + 8px)` when bottom nav is visible, or `16px` when absent). Displays item count + `tabular-nums` server-matching total (including tax) + `"View Cart"` (`min-h-[44px]`). Tapping opens `OrderSummarySheet` as a `BottomSheet`.
  - **`1280px+`:** Renders as a docked right `SideSheet` (`360–400px` wide) on the menu workspace or a `SideSheet`/`Dialog` from the top bar.
- **Content & Integrity:** Line items with `44×44px` `−`/`+` steppers, special instructions `<textarea>` (`16px` font, `maxLength: 250`), transparent subtotal / tax / offer discount breakdown (`tabular-nums`), and an idempotent `"Place Order"` CTA (`min-h-[48px]`, disabled with loading state while in-flight to prevent double submission).

#### 3. `CallWaiterControl` & `WaiterAlertBanner`
- **Purpose:** Instant unauthenticated table assistance request (Customer) and real-time staff acknowledgment (Admin/KDS).
- **Customer `CallWaiterControl`:**
  - Persistent `44×44px+` `Outlined`/`Tonal` button or `ExtendedFab` (`min-h-[48px]`, bell icon + localized label `"Call Waiter"` / `"वेटर बुलाएँ"` / `"વેઈટર બોલાવો"`).
  - States: `idle` → `confirming` (optional quick reason: Water / Bill / Help via `BottomSheet` or 1-tap send) → `active_cooldown` (`warning-container` pill showing `"Waiter notified • 0:45"` with `tabular-nums` countdown to prevent spam) → `acknowledged` (`success-container` toast via Realtime).
- **KDS / Admin `WaiterAlertBanner`:**
  - Docked high-visibility `role="alert"` banner (`warning-container` / `error-container`, `1px solid outline`, `z-app-bar`) listing active table requests (`Table 4 • Bill • 1m ago`) with a **`44px+` `"Acknowledge"`** button and optional sound toggle (`new-order.mp3`). Never relies on color alone (bell icon + pulse badge disabled under `prefers-reduced-motion` + text).

#### 4. `OrderStatusStepper`
- **Purpose:** Real-time order lifecycle visualization (`Placed` → `Preparing` → `Ready` → `Served`; plus `Cancelled` terminal branch).
- **Token & Layout Spec:**
  - Each step binds an explicit icon (`receipt_long`, `skillet`, `notifications_active`, `check_circle`), localized label, and timestamp (`tabular-nums`).
  - Active step uses `primary-container` / `on-primary-container` (or `success-container` on `Ready`/`Served`); completed steps use `primary` check; pending steps use `surface-container-highest` / `on-surface-variant`.
  - Responsive: Compact horizontal icon-progress bar with current-step expanded label on `375px` (or clean vertical timeline on order detail), expanding to full labeled 4-step horizontal stepper at `768px` and `1280px+`. No `nowrap` clipping on Hindi/Gujarati step labels.

#### 5. `TableQrCard`
- **Purpose:** Admin QR generation, preview, and print/download card for dine-in tables and takeaway (`parcel`).
- **Critical Invariant:** The QR code matrix and `>= 4-module` quiet zone **MUST** always render `#000000` foreground on `#FFFFFF` background (`--md-domain-qr-fg` / `--md-domain-qr-bg`), regardless of whether the Admin Console is in `dark` or `dark-high-contrast` mode.
- **The printed card is the Restonu standee (`docs/10-qr-standee.md`): one fixed 4 x 6 inch design for every table of every restaurant.** The admin card shows its preview; the older spec below describes the card's first version.
- **Card Spec:** `Outlined` Card (`surface-container-lowest`, `corner-large`), restaurant logo + name, prominent Table badge (`Table 04` / `Parcel`), crisp SVG/Canvas QR (`min 180×180px` preview, vector SVG/high-DPI PNG export), direct URL caption, and `44px+` `"Download SVG/PNG"` and `"Print Card"` action buttons (`@media print` hides navigation chrome and outputs clean page-break-avoiding cards).

#### 6. `LanguageSwitcher`
- **Purpose:** Instant switching between English (`en`), Hindi (`hi`), and Gujarati (`gu`) for both static UI and dynamic menu content.
- **Spec:**
  - `375px`: Compact `44×44px` `Outlined`/`Tonal` trigger button displaying language glyph/code (`EN` / `हिं` / `ગુ`) opening an accessible `Menu` or `BottomSheet` with full native autonyms (`English`, `हिन्दी`, `ગુજરાતી`), each row `min-h-[48px]`.
  - `768px+` / `1280px+`: Inline `SegmentedButton` (`3` options, each `min-h-[44px]`, `aria-pressed`) or `Menu` trigger.
  - Side effect: Updates `<html lang="en|hi|gu">`, swaps `--md-ref-typeface-plain` + `:lang()` tracking/line-height rules immediately, and preserves table & cart state.

#### 7. `BrandThemeCustomizer` & `BrandPreviewHeader`
- **Purpose:** Admin theme configuration panel allowing restaurants to pick a brand primary color, preview WCAG AA compliance in real time, and upload a logo.
- **Spec:**
  - Color input (`<input type="color">` + hex text field `min-h-[56px]` + 6–8 curated hospitality preset swatches at `48×48px` with `8px` gap).
  - **Live WCAG Guardrail Panel:** Displays computed contrast ratios (`on-primary / primary`, `primary / surface`), shows a `"Auto-adjusted for WCAG AA (4.5:1)"` `info-container` notice whenever tone-clamping altered the raw seed for text contrast, and renders a live `BrandPreviewHeader` + sample `MenuItemCard` + `Button` in Light and Dark modes before saving.

---

## 8. Phase 1 `/design-system` Verification Matrix

Phase 1 implements the Design System layer and a dedicated, unauthenticated `/design-system` verification route (`src/app/design-system/page.tsx`) used by automated Playwright + Lighthouse audits before touching existing app routes in Phase 2.

### 8.1 Interactive Controls Required on `/design-system`

| Control | Options | Verification Purpose |
|---|---|---|
| **Language Switcher (`<html lang>`)** | `en` (English), `hi` (हिन्दी), `gu` (ગુજરાતી) | Verifies `Noto Sans Devanagari` / `Noto Sans Gujarati` loading, `letter-spacing: 0`, expanded line-heights, `12px` floor, and 2-line wrapping without clipping or overflow. |
| **Theme Mode Switcher** | `light`, `dark`, `light-high-contrast`, `dark-high-contrast` | Verifies 5-step tonal surface ladder, HC `1px` outlines + flattened shadows, semantic colors, and invariant `#000`/`#FFF` QR quiet zone. |
| **Brand Seed Switcher** | Default `#6750A4`, Warm Saffron `#D95D24`, Edge-Case Bright Yellow `#FFD600` (triggers AA tone-clamp), Deep Emerald `#0B6E4F` | Verifies runtime HCT `DynamicScheme` (`Variant.TONAL_SPOT`) token + `-rgb` channel injection and automated WCAG 2.2 AA contrast clamping. |
| **Viewport / Density Preview** | Responsive live viewport (`375×812`, `768×1024`, `1280×800` via Playwright) | Verifies adaptive navigation, `MenuItemCard` 1/2/3-col grid, `DataTable` (`P1–P4` → `ListItem` at `375px`), and fluid `Snackbar`. |

### 8.2 Component Specimen Checklist & Automated Gate Criteria

The `/design-system` page **MUST** render live interactive specimens of every component in **Section 7.1 and Section 7.2** (with real focus/hover/disabled/error states, an openable `BottomSheet`/`SideSheet` & `Dialog`, a triggerable `Snackbar` toast, and a `TableQrCard`).

**Automated Pass/Fail Matrix (Executed across `3` viewports × `3` languages × `2+` modes = `18+` combinations):**

| Check | Verifiable Threshold (Phase 1 Gate) |
|---|---|
| **Horizontal Overflow** | `document.documentElement.scrollWidth <= window.innerWidth` across `375px`, `768px`, and `1280px` in `en`, `hi`, and `gu` (including open `Snackbar` and horizontal chip strip). |
| **Touch Target Size** | `100%` of interactive elements (`button`, `a`, `input`, `select`, `[role="button"]`, `[role="tab"]`) report bounding box `width >= 44px` and `height >= 44px` (with `>= 8px` adjacent gap on compact grids). |
| **WCAG 2.2 Contrast (axe-core / Lighthouse)** | `0` serious/critical color-contrast violations across `light`, `dark`, `light-high-contrast`, and `dark-high-contrast`—even when testing bright yellow `#FFD600` custom brand seed. |
| **Multi-Script Typography** | Computed `fontFamily` resolves to `Roboto*` (`en`), `Noto Sans Devanagari` (`hi`), `Noto Sans Gujarati` (`gu`); computed `letterSpacing === '0px'` on `:lang(hi)` and `:lang(gu)`; `fontSize >= 12px` on all Indic text; `0` clipped text boxes (`scrollHeight <= clientHeight + 2` on non-clamped labels/buttons). |
| **Lighthouse Accessibility** | Score **`>= 95`** (target `100`) on `/design-system` across desktop and mobile emulation. |
| **Reduced Motion** | Under `emulateMedia({ reducedMotion: 'reduce' })`, CSS transition/animation durations resolve to `<= 1ms` and Lottie `FoodLoader` does not continuously animate. |
