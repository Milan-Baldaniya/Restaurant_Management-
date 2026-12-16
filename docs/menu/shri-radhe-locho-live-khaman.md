# Shri Radhe Locho & Live Khaman onboarding

Published 2026-12-15 as a free Surat food-court stall at the shared address.

- Guest menu: `https://www.restonu.in/r/shri-radhe-locho-live-khaman?menu=v2`
- Slug: `shri-radhe-locho-live-khaman`
- Login ID: `9978305854` (the generated password is kept in the ignored onboarding workbook)
- Plan: Free
- Languages: English, Hindi and Gujarati; Gujarati is the default.
- Catalog: 28 dishes in six categories: Locho, Khaman, Puff & Samosa, Rasawala & Chaat, Lassi and Drinks.
- Source address: BRTS station, Vesu Canal Rd, near Setubandh Hills, Hight, Yoginagar Society, Puna, Surat, Gujarat 395011.
- Menu notes: pure singtel and Amul butter preparation note retained in the catalog context; locho and khaman size prices are preserved for 125 g, 250 g, 500 g and 1 kg.

## Food analysis and image direction

The supplied menu boards and food photos were used as the visual source. Locho is represented as a soft, spoon-cut steamed snack with a moist airy crumb, butter sheen and fine sev/coriander finish. Nylon locho is lighter and more porous. Khaman is taller and fluffier, with mustard/sesame tempering; live-oil masala khaman carries a warm red-orange masala gloss. Puff and samosa have crisp, flaky golden shells. Rasawala dishes are shown with soft pieces partly sitting in a red-orange gravy. Lassi is thick and chilled in a simple glass.

The locked image prompt is: “Photorealistic top-down 1:1 food cutout on a complete matte-black ceramic plate or bowl, centered and fully visible, natural food texture and realistic portion, soft upper-left diffused light, genuine transparent alpha background, no cream or white backdrop, no halo, no outside shadow, no props, no text, no logo, no watermark, no collage, no border or glow.”

Every generated PNG is converted to one 960 px WebP upload. The guest card owns the spacing and crop; the source image has no added white border or generated cream background.

## Asset manifest

Nineteen generated dish assets were uploaded once. Repeated menu rows point to the same object; the two drinks reuse existing shared Ghughra assets, so no duplicate drink files were created.

| Asset | Menu rows | Reuse |
|---|---|---|
| `locho-cheese.webp` | Cheese Butter Locho; Cheese Nylon Locho | shared |
| `locho-butter.webp` | Butter Locho | unique |
| `locho-plain.webp` | Nylon Locho; Plain Locho | shared |
| `khaman-cheese-live-masala.webp` | Cheese Live Oil Masala Khaman | unique |
| `khaman-live-masala.webp` | Live Oil Masala Khaman | unique |
| `khaman-vagharela.webp` | Vagharela Khaman | unique |
| `khaman-plain.webp` | Plain Khaman | unique |
| `puff-plain.webp` | Plain, Butter and Salad Grill Puff | shared |
| `puff-cheese.webp` | Cheese Grill Puff | unique |
| `samosa.webp` | Samosa (2 Pieces); Samosa Pieces | shared |
| `dahi-samosa-chaat.webp` | Dahi Samosa Chaat | unique |
| `rasawala-samosa.webp` | Rasawala Samosa | unique |
| `rasawala-khaman.webp` | Rasawala Khaman; Rasawala Gravy | shared |
| `bhel-chaat.webp` | Dahi Chevdo Bhel | unique |
| `wafer-chutney.webp` | Wafer Chutney | unique |
| `cheese-papdi.webp` | Cheese Wafer Chutney; Cheese Papdi | shared |
| `collegeyan-bhel.webp` | Collegeyan Bhel | unique |
| `plain-lassi.webp` | Plain Lassi | unique |
| `kaju-lassi.webp` | Kaju Lassi | unique |

The generated transparent logo is stored at the restaurant brand path. The V2 top bar uses contain sizing so the complete SRL mark and Gujarati/English name remain visible instead of being cropped into the circular frame.

## Verification

- Database: restaurant is on `free`, with six categories, 28 dishes and all three locale payloads.
- Size options: nine locho/khaman rows each expose four choices; internal IDs satisfy the menu option validator.
- Storage: 22 public image URLs checked (19 generated dish assets, two reused drink assets and the logo); all returned HTTP 200 WebP responses.
- Authentication: password sign-in succeeded with the generated owner account.
- Public smoke: the V2 guest URL returned HTTP 200.
- Credentials: `onboarding/customer-onboarding.csv` and `onboarding/customer-onboarding.xlsx` are ignored local files and contain the generated password.
