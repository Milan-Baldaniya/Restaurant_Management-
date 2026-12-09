// The glyphs that are also drawn in the thin icon font (Material Symbols Rounded at weight 300, the light prop of EntIcon), besides the category icons
// (src/lib/menu/category-icons.ts, all of which are thin). The new guest menu uses thin line icons (docs/menu/guest-v2-spec.md); "npm run icons"
// builds public/fonts/material-symbols-rounded-light.woff2 with exactly these glyphs, and "npm run icons:check" fails when one is missing.
export const LIGHT_ICON_EXTRAS = [
  'add',
  'arrow_back',
  'arrow_forward',
  'close',
  'more_vert',
  'remove',
  'search',
  'shopping_bag',
  'shopping_cart',
  'star',
];
