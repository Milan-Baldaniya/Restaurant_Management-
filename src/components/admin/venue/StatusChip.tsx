'use client';

import { EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import type { OrderStatus } from '@/lib/services/types';
import { STATUS_ICON } from '@/components/restaurant/OrderStatusStepper';

// Whole class names, so Tailwind can see them. Colour only reinforces the icon and the word.
const TONE: Record<OrderStatus, string> = {
  pending: 'bg-tertiary-container text-on-tertiary-container',
  accepted: 'bg-secondary-container text-on-secondary-container',
  preparing: 'bg-secondary-container text-on-secondary-container',
  ready: 'bg-primary-container text-on-primary-container',
  completed: 'bg-surface-container-highest text-on-surface',
  cancelled: 'bg-error-container text-on-error-container',
};

/** An order's state as an icon and a word. */
export function StatusChip({ status }: { status: OrderStatus }) {
  const { t } = useLocale();
  return (
    <span data-testid="status-chip" data-status={status} className={`inline-flex items-center gap-1 rounded-m3-sm px-2 py-1 text-m3-label-medium ${TONE[status]}`}>
      <EntIcon name={STATUS_ICON[status]} size={18} />
      {t(`order.status.${status}`)}
    </span>
  );
}
