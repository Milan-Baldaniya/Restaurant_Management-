# Christmas contrast, shell repair and customer standee artwork — 2026-12-20

## Evidence from the owner screenshots

- The seasonal dark page background was dark, but feature-card rules still treated `--ink` as a permanent dark background. Christmas redefines `--ink` as light text, so QR/language cards became light surfaces with light text.
- The Free plan's small QR object is the code-made `TableTent`; the owner clarified that it was already correct and should remain. The requested artwork change is inside the larger `a13_tent_glow` photo.
- The laptop shell rendered only the logo and CTA because the old order tracker was hidden after the Table 7 story was removed. The current page has no tracker chapter anchors, so a section nav is the honest shell affordance.

## Fix

Use `--surface-dark` for semantic dark card surfaces and dark ink on orange fills. Keep `--ink` for the current theme's normal text. Keep the code-made `TableTent` in the Free card. Use the owner's `Restonu Scaner.png` as the reference for a generated edit of the larger `a13_tent_glow` photo, then ingest that edited source through the still pipeline. Render shared section links at laptop width and retain the mobile bottom sheet.

## Acceptance

- QR, language and orange feature cards have readable title, chip, scene and body copy in Christmas mode.
- The Plans photo shows the customer-standee artwork while preserving its restaurant scene and physical standee.
- Laptop top bar shows Features, Screens, Kaise chalta hai, Plans and FAQ; mobile still shows Menu.
