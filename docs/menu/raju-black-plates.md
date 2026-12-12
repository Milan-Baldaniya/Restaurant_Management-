# Raju black-plate image manifest

Generated 2026-12-12 for `raju@gmail.com`. These are illustrative menu images: one dish per image, generated in the same visual style and uploaded as WebP to the existing restaurant media bucket. The guest menu keeps its existing “Photos are for representation” disclosure.

## Locked prompt

```text
Top-down 1:1 food photograph of [DISH] served in a matte black ceramic plate or bowl, centered and filling most of the frame, appetizing realistic Indian food, consistent soft diffused light from the upper left, subtle natural shadow, dark charcoal-brown background, no props, no cutlery, no hands, no text, no logo, no watermark, one dish only, square composition.
```

Masala Dosa was generated first and used as the visual style lock. The source PNGs stay outside version control; the ignored working copies are in `tmp/raju-black-plates/`. The migration converts each source to a 900×900 WebP at quality 84 and uploads it to:

```text
<restaurant-id>/dishes/raju-black-plates/<asset-key>.webp
```

## Asset manifest

| Category | Dish | Asset key | Availability |
|---|---|---|---|
| Farsan and street food | Kutchi dabeli | `kutchi-dabeli` | available |
| Farsan and street food | Pav bhaji | `pav-bhaji` | available |
| Farsan and street food | Samosa (2 pieces) | `samosa-2-pieces` | available |
| Farsan and street food | Khaman dhokla | `khaman-dhokla` | available |
| Farsan and street food | Pani puri | `pani-puri` | available |
| Starters | Paneer tikka | `paneer-tikka` | available |
| Starters | Hara bhara kabab | `hara-bhara-kabab` | available |
| Starters | Crispy corn | `crispy-corn` | available |
| South Indian | Masala dosa | `masala-dosa` | available |
| South Indian | Idli sambar | `idli-sambar` | available |
| Main course | Dal tadka | `dal-tadka` | available |
| Main course | Paneer butter masala | `paneer-butter-masala` | available |
| Main course | Chole bhature | `chole-bhature` | available |
| Main course | Veg thali | `veg-thali` | available |
| Breads and rice | Garlic naan | `garlic-naan` | available |
| Breads and rice | Tandoori roti | `tandoori-roti` | available |
| Breads and rice | Veg biryani | `veg-biryani` | available |
| Breads and rice | Jeera rice | `jeera-rice` | available |
| Desserts | Gulab jamun (2 pieces) | `gulab-jamun-2-pieces` | available |
| Desserts | Jalebi | `jalebi` | available |
| Desserts | Shrikhand | `shrikhand` | sold out |
| Drinks | Masala chai | `masala-chai` | available |
| Drinks | Mango lassi | `mango-lassi` | available |
| Drinks | Fresh lime soda | `fresh-lime-soda` | available |
| Drinks | Cold coffee | `cold-coffee` | available |

The source-to-live mapping is executable and kept in `scripts/replace-raju-menu.mjs`; it is deliberately not a second database schema or a committed binary asset library.
