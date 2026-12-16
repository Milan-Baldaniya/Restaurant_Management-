# Dev Cheese Aloopuri onboarding

Published 2026-12-15 as a free Surat food-court stall at the shared address.

- Guest menu: `https://www.restonu.in/r/dev-cheese-aloopuri?menu=v2`
- Slug: `dev-cheese-aloopuri`
- Login ID: `7698403484` (the generated password is in the ignored onboarding workbook)
- Plan: Free
- Languages: English, Hindi and Gujarati; Gujarati is the default.
- Catalog: 34 dishes in six categories: Aloopuri, Momos, Bombay Bhel, Khavsa, Puff and Drinks.
- Address: BRTS station, Vesu Canal Rd, near Setubandh Hills, Hight, Yoginagar Society, Puna, Surat, Gujarat 395011.
- Board identity: `દેવ ચીઝ આલુપુરી` / Dev Cheese Aloopuri.

## Menu data preserved from the boards

The first board's Aloopuri rows use Small/Large prices: Plain 30/40, Cheese 60/70, Papdi 35/45, Sev Papdi Mayo 40/50, Sev Papdi Cheese 70/80, Special Chocolate 90/100, Creamy 40/50, Cheese Creamy 70/80, White Chutney 40/50, Cheese White Chutney 70/80 and Cheese Creamy Papdi 60/80.

Momos use Half/Full prices: Steam 40/80, Cheese 80/100, Fried 60/80, Fried Cheese 100/120, Peri Peri 100/110, Kurkuri 90/120 and Cheese Kurkuri 120/140. Bombay Bhel uses Small/Large prices: Plain 30/50 and Cheese 60/80.

The second board's fixed-price rows are Khavsa 40, Sevjan Khavsa 50, Cheese Khavsa 50, Khavsa Papdi 45, Special Grill Khavsa 60; Mayonnaise Sevjan Puff 50, Cheese Sevjan Puff 50, Masala Puff 30, Butter Puff 25, Plain Puff 20 and Chinese Puff 30; Cold Drink 20 and Chhas 20. Water Bottle uses Small/Large 10/20.

## Food analysis and image direction

The supplied boards show Gujarati street-food portions rather than plated restaurant tasting portions. Aloopuri is treated as a wet potato-and-chutney chaat with crisp puri/papdi, sev, onion and coriander. Cheese and creamy variants add a visible topping without hiding the potato base; the chocolate row is kept as the board's fusion item. Momos are split by cooking method: steamed ones stay pale and pleated, fried and kurkuri versions have a real golden crust, and peri-peri has a red spice coating. Khavsa is represented as creamy coconut curry with noodles, sev, peanuts, fried garlic and coriander. Puffs are flaky, browned bakery pastries with the specified toppings. Water is a separate transparent bottle asset; Cold Drink and Chhas reuse existing shared drink images.

Locked prompt for the generated food assets: “Photorealistic top-down 1:1 food cutout on one complete matte-black ceramic plate or bowl, centered and fully visible, natural street-food texture and realistic portion, soft upper-left diffused light, genuine transparent alpha background, no cream/white background, no halo, no outside shadow, no props, no text, no logo, no watermark, no collage, no border or glow.”

The generated logo is a transparent cleanup of the supplied `દેવ ચીઝ આલુપુરી` board mark. Every PNG is converted once to a 960 px WebP; the guest card controls crop and spacing, so no white border or generated background is baked into any source. The Water Bottle asset was corrected after review to include the same complete matte-black dish as the other cards; its existing storage object was overwritten and cache-busted, not duplicated.

## Asset manifest

Thirty-two generated dish/drink assets were uploaded once. Repeated size and portion choices reuse the same URL; Cold Drink and Chhas reference the existing shared Ghughra assets.

| Group | Generated assets |
|---|---|
| Aloopuri | `plain-aloopuri`, `cheese-aloopuri`, `papdi-aloopuri`, `sev-papdi-mayo-aloopuri`, `sev-papdi-cheese-aloopuri`, `special-chocolate-aloopuri`, `creamy-aloopuri`, `cheese-creamy-aloopuri`, `white-chutney-aloopuri`, `cheese-white-chutney-aloopuri`, `cheese-creamy-papdi` |
| Momos | `steam-momos`, `cheese-momos`, `fried-momos`, `fried-cheese-momos`, `peri-peri-momos`, `kurkuri-momos`, `cheese-kurkuri-momos` |
| Bombay Bhel | `plain-bombay-bhel`, `cheese-bombay-bhel` |
| Khavsa | `khavsa`, `sevjan-khavsa`, `cheese-khavsa`, `khavsa-papdi`, `special-grill-khavsa` |
| Puff | `mayonnaise-sevjan-puff`, `cheese-sevjan-puff`, `masala-puff`, `butter-puff`, `plain-puff`, `chinese-puff` |
| Drinks | `water-bottle`; Cold Drink and Chhas use shared existing WebPs |

The transparent logo is stored separately at the restaurant brand path and is displayed with contain sizing so the full Gujarati mark fits the V2 top bar.

## Verification

- Database: free restaurant, six categories, 34 dishes and all three locale payloads.
- Options: 21 rows preserve Small/Large or Half/Full pricing; all option IDs pass the menu validator.
- Storage: 35 public image URLs checked (32 generated dish assets, two reused drink assets and the logo); all returned HTTP 200 WebP responses.
- Authentication: password sign-in succeeded with the generated owner account.
- Public smoke: the V2 guest URL returned HTTP 200 and included the slug.
- Credentials: `onboarding/customer-onboarding.csv` and `onboarding/customer-onboarding.xlsx` contain the generated password and are ignored local files.
