# Christmas contrast and shell repair — 2026-12-20

## Evidence from the owner screenshots

- The seasonal dark page background was dark, but feature-card rules still treated `--ink` as a permanent dark background. Christmas redefines `--ink` as light text, so QR/language cards became light surfaces with light text.
- The Free plan's small QR object was the code-made `TableTent`; the owner asked for the original generated Restonu standee instead. The existing `a13_tent_glow` plate is that generated source.
- The laptop shell rendered only the logo and CTA because the old order tracker was hidden after the Table 7 story was removed. The current page has no tracker chapter anchors, so a section nav is the honest shell affordance.

## Fix

Use `--surface-dark` for semantic dark card surfaces and dark ink on orange fills. Keep `--ink` for the current theme's normal text. Place the generated standee plate in the Free plan and eager-load it. Render shared section links at laptop width and retain the mobile bottom sheet.

## Acceptance

- QR, language and orange feature cards have readable title, chip, scene and body copy in Christmas mode.
- The generated standee is visible in Plans without a placeholder or mosaic first paint.
- Laptop top bar shows Features, Screens, Kaise chalta hai, Plans and FAQ; mobile still shows Menu.
