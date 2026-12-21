'use client';

import * as React from 'react';
import { EntButton } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import type { GuestEntry } from '@/lib/guest-session';
import { ReviewSheet } from './ReviewSheet';
import { useGuestReview } from './useGuestReview';

/**
 * "Enjoyed your meal? Rate us" on the page of a finished order. The review is linked to that order, so the owner knows it came from a real one. It shows nothing when the
 * restaurant has no reviews, when the guest did not scan a table, or once this device has already rated (the menu's own card then says so).
 */
export function OrderReviewPrompt({ entry, orderId }: { entry: GuestEntry; orderId: string }) {
  const { t } = useLocale();
  const review = useGuestReview(entry, orderId);
  if (!review.available) return null;
  return (
    <>
      {review.stored ? null : (
        <div className="flex flex-wrap items-center gap-3 rounded-m3-lg bg-surface-container p-4" data-testid="order-review-prompt">
          <p className="m-0 min-w-0 flex-1 basis-40 text-m3-title-small">{t('guestReview.success.title')}</p>
          <EntButton variant="tonal" icon="star" onClick={() => review.start()} sx={{ minHeight: (theme: any) => theme.spacing(11) }} data-testid="order-review-start">
            {t('guestReview.success.action')}
          </EntButton>
        </div>
      )}
      <ReviewSheet review={review} restaurantName={entry.restaurant.name} />
    </>
  );
}
