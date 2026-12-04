'use client';

import * as React from 'react';
import Link from 'next/link';
import { EntButton, EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { TicketShell, TicketTear } from '@/components/restaurant/TicketShell';
import { GuestShell } from '@/components/guest/GuestShell';
import { useRestaurantFromPath } from './useRestaurantFromPath';
import styles from '@/components/hub/hub.module.css';

const px56 = (theme: any) => theme.spacing(14);

/** The ticket reads like the kitchen's own: the unknown link is the order, and the steps are what to do next. */
function NotFoundTicket({ path }: { path: string }) {
  const { t } = useLocale();
  const steps = [t('notFound.stepScan'), t('notFound.stepAsk'), t('notFound.stepCheck')];

  return (
    <TicketShell
      testId="not-found-ticket"
      label={t('notFound.ticketLabel', { path })}
      tone="bg-error-container text-on-error-container"
      header={
        <>
          <div className="min-w-0">
            <p className="text-m3-title-large">{t('notFound.ticketTitle')}</p>
            <p className="font-mono text-m3-label-large tabular-nums">#404</p>
          </div>
          <p className="flex shrink-0 items-center gap-1 text-m3-label-large font-medium">
            <EntIcon name="search_off" size={20} />
            <span>{t('notFound.status')}</span>
          </p>
        </>
      }
    >
      <div className="px-4 py-4">
        <p className="text-m3-label-medium text-on-surface-variant">{t('notFound.requested')}</p>
        <p data-testid="not-found-path" className="line-clamp-3 break-all font-mono text-m3-body-medium">
          {path}
        </p>
      </div>
      <TicketTear>
        <p className="mb-2 text-m3-title-small text-on-surface-variant">{t('notFound.tryTitle')}</p>
        <ol className="m-0 flex list-none flex-col gap-2 p-0">
          {steps.map((step, index) => (
            <li key={step} className="flex items-start gap-3">
              <span className="w-4 shrink-0 text-right font-mono text-m3-title-small tabular-nums text-on-surface-variant">{index + 1}</span>
              <span className="min-w-0 flex-1 text-m3-title-small">{step}</span>
            </li>
          ))}
        </ol>
      </TicketTear>
    </TicketShell>
  );
}

const never = () => () => {};

/**
 * The address the visitor asked for. The 404 page is prerendered once for every unknown link, and on the server its path is the internal
 * "/_not-found", so the page can only learn the real one in the browser. Reading it with a server value of its own ('' here) keeps the
 * first browser render identical to the server's, then shows the real address: `usePathname()` gave the server one text and the browser
 * another, which React reports as a hydration error (#418) and answers by throwing the server's HTML away.
 */
function useRequestedPath(): string {
  return React.useSyncExternalStore(never, () => window.location.pathname, () => '') || '/';
}

export function NotFoundPage() {
  const { t } = useLocale();
  const pathname = useRequestedPath();
  // Guests land here from a table QR code, so there is no sign-in and no platform branding: when the link belongs to a
  // restaurant, that restaurant's own logo, name, colour and languages are shown, and the way back is its menu.
  const restaurant = useRestaurantFromPath(pathname);
  const backHref = restaurant ? `/r/${restaurant.slug}/menu` : '/';

  return (
    <GuestShell restaurant={restaurant}>
      <section className="grid w-full items-center gap-10 py-8 m3-expanded:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] m3-expanded:gap-12">
        <div className={`${styles.enter} flex max-w-xl flex-col gap-6`}>
          <h1 className={`${styles.headline} text-m3-headline-large m3-medium:text-m3-display-small m3-large:text-m3-display-medium`}>
            {t('notFound.title')}
          </h1>
          <p className="max-w-[36rem] text-m3-body-large text-on-surface-variant">{t('notFound.body')}</p>
          <div>
            <EntButton component={Link} href={backHref}
                size="medium"
                icon={restaurant ? 'menu_book' : 'home'}
                data-testid="not-found-home"
                sx={{ width: { compact: '100%', medium: 'auto' }, height: 'auto', minHeight: px56, whiteSpace: 'normal', textAlign: 'center' }}
              >
                {restaurant ? t('notFound.openMenu') : t('notFound.home')}
              </EntButton>
          </div>
        </div>

        <div className={`${styles.enter} ${styles.delay1} rounded-m3-xl bg-surface-container p-4 m3-medium:p-6`}>
          <div className="mx-auto w-full max-w-sm">
            <NotFoundTicket path={pathname} />
          </div>
        </div>
      </section>
    </GuestShell>
  );
}
