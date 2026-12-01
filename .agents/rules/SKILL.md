---
name: enterprise-m3-design
description: Use this skill to generate well-branded interfaces and assets for the Enterprise M3 Design System, either for production or throwaway prototypes/mocks/etc. Contains essential design guidelines, colors, type, fonts, assets, and UI kit components for protoyping.
user-invocable: true
---

Read the README.md file within this skill, and explore the other available files.
If creating visual artifacts (slides, mocks, throwaway prototypes, etc), copy assets out and create static HTML files for the user to view. If working on production code, you can copy assets and read the rules here to become an expert in designing with this brand.
If the user invokes this skill without any other guidance, ask them what they want to build or design, ask some questions, and act as an expert designer who outputs HTML artifacts _or_ production code, depending on the need.

## Non-negotiables specific to this system

- **Tree authority — read this first.** The library to consume is `library/src` (`M3<Name>` components) + `library/theme`, indexed by `design-system.json`. The root `components/`, `mui/`, `ui_kits/`, `showcase/` trees are this host's own card/bundle surface (Ent* wrappers + materialized kit extraction) — reference material, never the consumption target.
- **Tokens only.** No raw hex, px, ms or cubic-bezier in application code. Everything resolves through a `--md-sys-*` custom property (see `tokens/`) or, in production, `theme.vars.palette.*`.
- **MUI is the only component runtime — here as well as in production.** Every `Ent*` component wraps a real `@mui/material` component; each `.d.ts` names its base. Where MUI's default differs from M3, MUI's Material 2 default is treated as a bug and corrected in `mui/mui-m3-theme.js` (browser) / `package/src/theme/theme.ts` (production).
- **Load order in a browser page:** React → ReactDOM → `@mui/material` UMD (the **development** bundle — it must match React's build) → `mui/mui-m3-theme.js` → `_ds_bundle.js`. Wrap everything in `EntThemeProvider`.
- **Setup for production:** `npm install @mui/material @emotion/react @emotion/styled @mui/icons-material react react-dom`, then copy `templates/npm-package/`.
- **Both schemes always.** Light and dark are equal citizens; high contrast is generated, never hand-tuned.
- **48×48 dp minimum touch target**, WCAG 2.2 AA floor, RTL via logical properties only.
- Full rule set: `reference/DESIGN.md` §0.1.
- **Determinism fixtures:** `design-system/docs/determinism-fixtures.md` — the expected component/token/pattern answers for the 8 canonical implementation scenarios; generated work is diffed against them first.
