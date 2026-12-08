'use client';

import { EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import type { Nudge } from '@/lib/ordering/offer-text';
import { scopeNames } from '@/components/restaurant/OfferChips';

/**
 * "Add 1 more Butter naan to get 1 free": the buy-get offer the guest is one or two dishes away from. The sentence has three shapes (any dish, named dishes,
 * a category) so that Hindi and Gujarati can place the dish name where their grammar wants it; no word depends on the number being one or many.
 */
export function OfferNudge({ nudge }: { nudge: Nudge }) {
  const { t, locale, number } = useLocale();
  const count = number(nudge.units);
  const free = number(nudge.free);
  const reward =
    nudge.percent >= 100
      ? t(nudge.more ? 'guestPortal.rewardFreeMore' : 'guestPortal.rewardFree', { count: free })
      : t(nudge.more ? 'guestPortal.rewardPercentMore' : 'guestPortal.rewardPercent', { count: free, percent: number(nudge.percent) });
  // Several dishes read as alternatives ("Paneer tikka / Corn chaat"), since any one of them counts.
  const names = scopeNames(nudge.scope, locale, number, ' / ');

  let text: string;
  if (nudge.scope?.kind === 'dishes' && nudge.scope.more === 0 && names) text = t('guestPortal.nudgeDish', { count, reward, names });
  else if (nudge.scope?.kind === 'category' && names) text = t('guestPortal.nudgeCategory', { count, reward, names });
  else text = t('guestPortal.nudgeAll', { count, reward });

  return (
    <p className="m-0 flex items-start gap-3 rounded-m3-md bg-tertiary-container px-4 py-3 text-m3-body-large text-on-tertiary-container" data-testid="offer-nudge">
      <EntIcon name="sell" size={24} className="mt-0.5" />
      <span className="min-w-0 break-words">{text}</span>
    </p>
  );
}
