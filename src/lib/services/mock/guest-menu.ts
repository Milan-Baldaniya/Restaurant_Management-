// The demo's guest menu: what the live `guest_menu` function sends (supabase/migrations/20261211120000_menu_combos.sql, section 6) made from the demo database's
// menu. PURE, so tests/unit/mock-combos.test.mjs runs it in node.
//   - A dish with `isListed === false` is left out (it can still be a combo part). The flag itself is not sent: the live function does not send it either.
//   - Every linked choice of every dish is returned resolved against the demo's own dishes (`optionsWithLinks`, the twin of the SQL `app.options_with_links`):
//     the dish's live names in every language, its picture and dietary mark, the count, and `available` = the stored flag AND the dish exists AND is on sale.
//     A dish that is gone leaves the cached name and an unavailable choice. A typed choice is sent as it is.
//   - A dish's own `isAvailable` is sent as stored: a combo whose required group has nothing on sale shows as sold out through `isOrderable` on the guest side, the
//     way it does on a live restaurant (the server refuses its order as `unavailable`).
//   - A category's `icon` (the owner's choice for its tab) is sent when the category has one: the name, or null for "Automatic". A category the owner never touched has
//     no icon key at all, like a live function that does not send it yet; `categoryIconOf` reads both as "from the name".
import { isLinked, optionsWithLinks } from '@/lib/menu/links';
import type { MenuCategory, MenuItem } from '../types';

export function guestMenu(menu: readonly MenuCategory[]): MenuCategory[] {
  const dishes = new Map(menu.flatMap((category) => category.items ?? []).map((dish) => [dish.id, dish] as const));
  const dishOf = (id: string) => dishes.get(id);
  return menu.map((category) => ({
    ...category,
    ...('icon' in category ? { icon: typeof category.icon === 'string' ? category.icon : null } : {}),
    items: (category.items ?? [])
      .filter((dish) => dish.isListed !== false)
      .map((dish): MenuItem => {
        const { isListed: _isListed, ...shown } = dish;
        // A resolved choice carries the dish's own `name` object; it is copied, so nothing a screen does to the menu it was given reaches the stored dish.
        const options = optionsWithLinks(dish.options ?? [], dishOf).map((group) => ({ ...group, choices: group.choices.map((choice) => (isLinked(choice) ? { ...choice, name: { ...choice.name } } : choice)) }));
        return { ...shown, options };
      }),
  }));
}
