// The icon on a category's tab in the guest menu (docs/menu/guest-v2-spec.md). An owner picks one from this list in the category editor, or leaves it on "Automatic":
// then it is chosen from the category's name. PURE: only a type import, so the unit tests run it with node's type stripping. Every name here is a Material Symbols
// glyph that `npm run icons` puts in the icon font subset; the app never draws a name that is not in this list (a stored name it does not know is treated as none).
import type { LocalizedText } from '../../i18n/types';

/** The icons an owner can choose for a category, in the order the picker shows them. */
export const CATEGORY_ICONS = [
  'restaurant',
  'restaurant_menu',
  'ramen_dining',
  'lunch_dining',
  'dinner_dining',
  'brunch_dining',
  'breakfast_dining',
  'bakery_dining',
  'local_pizza',
  'kebab_dining',
  'set_meal',
  'rice_bowl',
  'soup_kitchen',
  'tapas',
  'fastfood',
  'egg_alt',
  'icecream',
  'cake',
  'cookie',
  'local_cafe',
  'emoji_food_beverage',
  'local_bar',
  'nutrition',
  'takeout_dining',
] as const;

export type CategoryIcon = (typeof CATEGORY_ICONS)[number];

/** What a category with no icon and no recognisable name gets. */
export const DEFAULT_CATEGORY_ICON: CategoryIcon = 'restaurant';

export const isCategoryIcon = (value: unknown): value is CategoryIcon => typeof value === 'string' && (CATEGORY_ICONS as readonly string[]).includes(value);

/**
 * The glyph for a category: the one the owner chose, else one picked from its name, else the default. The name part is a first version (a few common words);
 * the category-icons lane of phase A replaces `iconFromName` with the full keyword table, in English, Hindi and Gujarati, and tests it.
 */
export function categoryIconOf(category: { icon?: string | null; name?: LocalizedText }): CategoryIcon {
  if (isCategoryIcon(category.icon)) return category.icon;
  return category.name ? iconFromName(category.name) : DEFAULT_CATEGORY_ICON;
}

/** A category's icon chosen from its name alone (every language it is written in). */
export function iconFromName(name: LocalizedText): CategoryIcon {
  const text = Object.values(name).join(' ').toLowerCase();
  if (/bread|naan|roti|kulcha|paratha|bakery/.test(text)) return 'bakery_dining';
  if (/dessert|sweet|mithai|ice ?cream|kulfi/.test(text)) return 'icecream';
  if (/drink|beverage|juice|lassi|chaas|shake|soda|mocktail/.test(text)) return 'local_bar';
  if (/tea|coffee|chai/.test(text)) return 'local_cafe';
  if (/soup/.test(text)) return 'soup_kitchen';
  if (/rice|biryani|pulao/.test(text)) return 'rice_bowl';
  if (/pizza/.test(text)) return 'local_pizza';
  if (/burger|sandwich|fast ?food/.test(text)) return 'fastfood';
  if (/noodle|chinese|manchurian|ramen/.test(text)) return 'ramen_dining';
  return DEFAULT_CATEGORY_ICON;
}
