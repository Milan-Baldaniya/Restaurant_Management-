'use client';

import * as React from 'react';
import { EntIcon } from '@/design-system/ent';
import { useLocale, type MessageKey } from '@/i18n';
import type { OfferStatus } from './catalog-utils';

// Whole class names, so Tailwind can see them. The colour only reinforces the icon and the word.
const LOOK: Record<OfferStatus, { icon: string; tone: string; word: MessageKey }> = {
  active: { icon: 'check_circle', tone: 'bg-success-container text-on-success-container', word: 'adminCatalog.offers.statusActive' },
  scheduled: { icon: 'event_upcoming', tone: 'bg-info-container text-on-info-container', word: 'adminCatalog.offers.statusScheduled' },
  expired: { icon: 'event_busy', tone: 'bg-surface-container-highest text-on-surface-variant', word: 'adminCatalog.offers.statusExpired' },
  paused: { icon: 'pause_circle', tone: 'bg-warning-container text-on-warning-container', word: 'adminCatalog.offers.statusPaused' },
  'used-up': { icon: 'block', tone: 'bg-surface-container-highest text-on-surface', word: 'adminCatalog.offers.statusUsedUp' },
};

/** Where an offer stands, as an icon and a word. */
export function OfferStatusChip({ status }: { status: OfferStatus }) {
  const { t } = useLocale();
  const look = LOOK[status];
  return (
    <span data-testid="offer-status" data-status={status} className={`inline-flex items-center gap-1 rounded-m3-sm px-2 py-1 text-m3-label-medium ${look.tone}`}>
      <EntIcon name={look.icon} size={18} />
      {t(look.word)}
    </span>
  );
}
