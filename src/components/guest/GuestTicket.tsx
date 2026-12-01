'use client';

import { EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { TicketShell, TicketTear } from '@/components/restaurant/TicketShell';

/**
 * The order slip being started: it fills in as the guest types, so the form has something real to feed.
 * It mirrors the inputs, so it is hidden from assistive technology rather than read twice.
 */
export function GuestTicket({ tableLabel, restaurantName, name, mobile }: { tableLabel: string; restaurantName: string; name: string; mobile: string }) {
  const { t } = useLocale();
  const empty = <span className="text-on-surface-variant">—</span>;

  return (
    <div aria-hidden="true">
      <TicketShell
        testId="guest-ticket"
        label={t('customer.ticketLabel', { table: tableLabel })}
        tone="bg-secondary-container text-on-secondary-container"
        header={
          <>
            <div className="min-w-0">
              <p className="text-m3-title-large">{tableLabel}</p>
              <p className="line-clamp-1 text-m3-label-large">{restaurantName}</p>
            </div>
            <p className="flex shrink-0 items-center gap-1 text-m3-label-large font-medium">
              <EntIcon name="receipt_long" size={20} />
              <span>{t('customer.ticketStatus')}</span>
            </p>
          </>
        }
      >
        <dl className="m-0 flex flex-col gap-3 px-4 py-4">
          <div>
            <dt className="text-m3-label-medium text-on-surface-variant">{t('customer.name')}</dt>
            <dd data-testid="guest-ticket-name" className="m-0 line-clamp-2 break-words text-m3-title-medium">
              {name.trim() || empty}
            </dd>
          </div>
          <div>
            <dt className="text-m3-label-medium text-on-surface-variant">{t('customer.mobile')}</dt>
            <dd data-testid="guest-ticket-mobile" className="m-0 font-mono text-m3-title-medium tabular-nums">
              {mobile || empty}
            </dd>
          </div>
        </dl>
        <TicketTear className="hidden items-start gap-2 m3-medium:flex">
          <EntIcon name="restaurant_menu" size={20} className="mt-0.5" />
          <p className="text-m3-title-small">{t('customer.ticketNext')}</p>
        </TicketTear>
      </TicketShell>
    </div>
  );
}
