'use client';

import { EntIcon, type EntIconProps } from '@/design-system/ent';

/**
 * A thin line icon of the new guest menu: `EntIcon` with its `light` face (weight 300, never filled). Only the glyphs of the thin font draw (the category icons in
 * `src/lib/menu/category-icons.ts`, and add, arrow_back, arrow_forward, close, more_vert, remove, search, shopping_bag, shopping_cart, star); any other name would
 * show as raw text. `EntIcon`'s type declaration does not list `light` yet, so it is passed through here, once.
 */
export function ThinIcon(props: EntIconProps) {
  const thin = { ...props, light: true } as EntIconProps;
  return <EntIcon {...thin} />;
}
