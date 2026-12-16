# Mr. JK Chole Kulcha onboarding

Published 2026-12-15 as a free food-court stall at the shared Surat address.

- Guest menu: `https://www.restonu.in/r/mr-jk-chole-kulcha?menu=v2`
- Slug: `mr-jk-chole-kulcha`
- Languages: English, Hindi, Gujarati; Gujarati is the default.
- Catalog: 14 dishes in `Chole Kulcha` and `Drinks`.
- Footer note from the printed menu: every item is prepared in Amul butter.
- Credentials are stored in the ignored `onboarding/customer-onboarding.csv` and `onboarding/customer-onboarding.xlsx` files.

## Asset manifest

The generated cutouts use one top-down square composition per distinct dish asset. Each asset is a complete matte-black ceramic plate or bowl with a transparent alpha background, soft upper-left light, no card border, no cream background and no watermark. The upload script converts each PNG once to a 960px WebP and reuses the same URL when two menu rows share the same visual.

| Menu use | Storage asset | Reuse rule |
|---|---|---|
| Plain Chole Kulcha (Single) | `plain-chole-kulcha.webp` | unique |
| Butter / Jain Butter Chole Kulcha | `butter-chole-kulcha.webp` | shared by both rows |
| Masala Chole Kulcha | `masala-chole-kulcha.webp` | unique |
| Cheese Chole Kulcha | `cheese-chole-kulcha.webp` | unique |
| Cheese Masala Chole Kulcha | `cheese-masala-chole-kulcha.webp` | unique |
| Paneer Pieces Chole Kulcha | `paneer-chole-kulcha.webp` | unique |
| Extra Chole Dish | `extra-chole.webp` | unique |
| Extra Butter Kulcha | `extra-butter-kulcha.webp` | unique |
| Extra Cheese Kulcha | `extra-cheese-kulcha.webp` | unique |
| Extra Masala Kulcha | `extra-masala-kulcha.webp` | unique |
| Extra Cheese Masala Kulcha | `extra-cheese-masala-kulcha.webp` | unique |
| Cold Drink / Chhas | existing Ghughra shared assets | referenced; not copied |

Image prompt lock: “Photorealistic top-down 1:1 food cutout on a complete matte-black ceramic plate or bowl, centered and fully visible, soft upper-left diffused light, genuine transparent alpha background, no cream/white halo, no outside shadow, no props, text, logo, watermark, collage, border or glow; match the locked black-ceramic Chole Kulcha style.”

The clean logo was generated from the attached Mr. JK sign reference and uploaded as `brand/logo.webp`; `TopBar` uses contain sizing so the full mark remains visible.
