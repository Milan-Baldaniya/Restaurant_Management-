// The shared words for each dish tag (`menu.badges.*`, written once in en/hi/gu for the guest menu and the admin). Kept apart from the editor so the
// activity log's sentences can name a tag without pulling in the editor's code. Type-only imports, so any test can load it.
import type { MessageKey } from '../../i18n';
import type { DishBadge } from '../services/types';

export const BADGE_KEY: Record<DishBadge, MessageKey> = {
  best_seller: 'menu.badges.bestSeller',
  chef_special: 'menu.badges.chefSpecial',
  must_try: 'menu.badges.mustTry',
  todays_special: 'menu.badges.todaysSpecial',
  new: 'menu.badges.new',
  combo: 'menu.badges.combo',
  thali: 'menu.badges.thali',
};
