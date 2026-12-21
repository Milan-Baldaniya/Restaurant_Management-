'use client';

import * as React from 'react';
import { useLocale } from '@/i18n';
import { StarRating } from '@/components/reviews/StarRating';
import { FOCUS_RING, PAGE_X } from './layout';
import { MenuButton } from './MenuButton';
import type { GuestReview } from './useGuestReview';

/**
 * The last card of the menu: "How was your meal?" with five stars (docs/13-guest-reviews.md). It sits at the end of the page, after the dishes, never as a floating button
 * (that would sit on the cart bar), and it is the same raised panel as the docked order panel. A tapped star opens the sheet with that rating chosen. Once this device
 * has rated, it says so and offers Google (and a way to change the rating).
 */
export function ReviewCard({ review }: { review: GuestReview }) {
  const { t } = useLocale();
  const { stored } = review;
  const titleId = React.useId();

  return (
    <section aria-labelledby={titleId} className={`${PAGE_X} mt-10`} data-testid="review-card">
      <div className="mx-auto max-w-[1100px]">
        <div className="flex flex-col gap-4 rounded-m3-xl bg-[var(--menu-ground-raised)] p-5 text-[color:var(--menu-ink)] m3-medium:flex-row m3-medium:items-center m3-medium:justify-between">
          {stored ? (
            <>
              <div className="flex min-w-0 flex-col gap-2">
                <h2 id={titleId} className="m-0 break-words text-m3-title-large">
                  {t('guestReview.card.rated', { count: stored.rating })}
                </h2>
                <StarRating value={stored.rating} label={t('guestReview.card.star', { count: stored.rating })} size={28} testId="review-card-stars" />
                {stored.googlePosted ? (
                  <p className="m-0 text-m3-body-medium text-[color:var(--menu-ink-muted)]" data-testid="review-card-posted">
                    {t('guestReview.card.posted')}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {review.googleUrl && !stored.googlePosted ? (
                  <MenuButton onClick={() => void review.openGoogle()} data-testid="review-card-google">
                    {t('guestReview.done.google')}
                  </MenuButton>
                ) : null}
                <button
                  type="button"
                  onClick={() => review.start()}
                  className={`md-state-layer inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent px-4 text-m3-label-large text-[color:var(--menu-ink)] underline ${FOCUS_RING}`}
                  data-testid="review-card-change"
                >
                  {t('guestReview.card.change')}
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="flex min-w-0 flex-col gap-1">
                <h2 id={titleId} className="m-0 break-words font-[family-name:var(--md-ref-typeface-brand)] text-m3-title-large">
                  {t('guestReview.card.title')}
                </h2>
                <p className="m-0 text-m3-body-medium text-[color:var(--menu-ink-muted)]">{t('guestReview.card.hint')}</p>
              </div>
              <StarRating
                value={0}
                onChange={(n) => review.start(n)}
                label={t('guestReview.card.starsGroup')}
                starLabel={(n) => t('guestReview.card.star', { count: n })}
                size={32}
                large
                testId="review-card-stars"
              />
            </>
          )}
        </div>
      </div>
    </section>
  );
}
