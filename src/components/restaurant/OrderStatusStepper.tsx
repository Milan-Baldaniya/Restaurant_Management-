'use client';

import { EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import type { OrderStatus } from '@/lib/services/types';

export const STATUS_ICON: Record<OrderStatus, string> = {
  pending: 'receipt_long',
  accepted: 'task_alt',
  preparing: 'skillet',
  ready: 'notifications_active',
  completed: 'check_circle',
  cancelled: 'cancel',
};

const FLOW: OrderStatus[] = ['pending', 'accepted', 'preparing', 'ready', 'completed'];

// Tailwind needs whole class names to see them, so the progress fill is a lookup, not string building. The fill grows
// downward on a phone (a vertical timeline) and rightward from the medium window size up (a horizontal one).
const FILL = [
  'h-0 w-full m3-medium:h-full m3-medium:w-0',
  'h-1/4 w-full m3-medium:h-full m3-medium:w-1/4',
  'h-1/2 w-full m3-medium:h-full m3-medium:w-1/2',
  'h-3/4 w-full m3-medium:h-full m3-medium:w-3/4',
  'h-full w-full m3-medium:h-full m3-medium:w-full',
];

/**
 * The six order states: five steps (placed, accepted, preparing, ready, served) and a cancelled branch. Every step is an
 * icon plus a word; colour only reinforces it. The current step carries aria-current, and the sentence under the steps
 * (a polite live region) says what is happening in plain words.
 */
export function OrderStatusStepper({ status }: { status: OrderStatus }) {
  const { t } = useLocale();

  if (status === 'cancelled') {
    return (
      <div data-testid="order-status" data-status={status} className="flex items-start gap-3 rounded-m3-md bg-error-container p-4 text-on-error-container">
        <EntIcon name={STATUS_ICON.cancelled} size={24} />
        <div>
          <p className="m-0 text-m3-title-medium font-medium">{t('order.status.cancelled')}</p>
          <p role="status" className="m-0 text-m3-body-medium">{t('order.statusText.cancelled')}</p>
        </div>
      </div>
    );
  }

  const current = FLOW.indexOf(status);

  return (
    <div data-testid="order-status" data-status={status} className="flex flex-col gap-4">
      <ol aria-label={t('order.progress')} className="relative m-0 flex list-none flex-col gap-6 p-0 m3-medium:flex-row m3-medium:gap-0">
        {/* Track and fill, behind the step circles. */}
        <div aria-hidden="true" className="absolute bottom-5 left-5 top-5 w-0.5 overflow-hidden bg-outline-variant m3-medium:bottom-auto m3-medium:left-[10%] m3-medium:right-[10%] m3-medium:h-0.5 m3-medium:w-auto">
          <div className={`bg-primary ${FILL[current]}`} />
        </div>

        {FLOW.map((step, index) => {
          const state = index < current ? 'done' : index === current ? 'current' : 'upcoming';
          return (
            <li
              key={step}
              data-state={state}
              aria-current={state === 'current' ? 'step' : undefined}
              className="relative z-10 flex items-center gap-4 m3-medium:flex-1 m3-medium:flex-col m3-medium:gap-2 m3-medium:text-center"
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                  state === 'done'
                    ? 'bg-primary text-on-primary'
                    : state === 'current'
                      ? 'border-2 border-primary bg-primary-container text-on-primary-container'
                      : 'bg-surface-container-highest text-on-surface-variant'
                }`}
              >
                <EntIcon name={state === 'done' ? 'check' : STATUS_ICON[step]} size={20} />
              </span>
              <span className={state === 'current' ? 'text-m3-title-small font-medium' : 'text-m3-label-large text-on-surface-variant'}>
                {t(`order.status.${step}`)}
              </span>
            </li>
          );
        })}
      </ol>
      <p role="status" className="m-0 text-m3-title-medium">{t(`order.statusText.${status}`)}</p>
    </div>
  );
}
