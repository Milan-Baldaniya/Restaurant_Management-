'use client';

import * as React from 'react';
import Link from 'next/link';
import { EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { DEMO_MENU_ONLY_HREF, DEMO_ORDERING_HREF } from '@/lib/site';
import { useLandingCopy } from '../copy';
import styles from '../landing.module.css';

/**
 * Every way into the real product, with demo data: the guest's ordering menu, the free menu-only page, the kitchen and the back
 * office (those two open on the sign-in page, which has a demo account button). `qr` is the scannable code of the demo restaurant,
 * drawn on the server so the QR library never reaches a visitor's phone.
 */
export function TryItLive({ qr }: { qr: React.ReactNode }) {
  const { t } = useLocale();
  const c = useLandingCopy();

  const entries = [
    { href: DEMO_ORDERING_HREF, icon: 'qr_code_scanner', title: t('hub.guests'), text: t('hub.guestsText'), id: 'guests' },
    { href: DEMO_MENU_ONLY_HREF, icon: 'menu_book', title: t('guestPortal.hubMenuOnly'), text: t('guestPortal.hubMenuOnlyText'), id: 'menu-only' },
    { href: '/kitchen', icon: 'restaurant', title: t('hub.kitchen'), text: t('hub.kitchenText'), id: 'kitchen' },
    { href: '/admin/login', icon: 'storefront', title: t('hub.backOffice'), text: t('hub.backOfficeText'), id: 'back-office' },
  ];

  return (
    <section id="live" aria-labelledby="live-title" className={`${styles.anchor} mx-auto w-full max-w-6xl px-4 py-12 m3-medium:px-6 m3-medium:py-16`}>
      <h2 id="live-title" className="m-0 max-w-3xl text-m3-headline-medium m3-medium:text-m3-headline-large">
        {c.live.title}
      </h2>
      <p className="m-0 mb-6 mt-2 max-w-2xl text-m3-body-large text-on-surface-variant">{c.live.lead}</p>

      <div className="grid items-start gap-8 m3-large:grid-cols-[minmax(0,1fr)_220px] m3-large:gap-12">
        <div className="min-w-0">
          <ul className={`${styles.rows} m-0 flex list-none flex-col p-0`}>
            {entries.map((entry) => (
              <li key={entry.id}>
                <Link
                  href={entry.href}
                  prefetch={false}
                  data-testid={`entry-${entry.id}`}
                  className="md-state-layer grid min-h-[72px] grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 rounded-m3-lg px-2 py-3 text-on-surface no-underline hover:text-on-surface hover:no-underline m3-expanded:grid-cols-[48px_200px_minmax(0,1fr)_auto]"
                >
                  <span className="row-span-2 flex h-12 w-12 items-center justify-center rounded-m3-lg bg-secondary-container text-on-secondary-container m3-expanded:row-span-1">
                    <EntIcon name={entry.icon} size={24} />
                  </span>
                  <span className="text-m3-title-medium font-medium">{entry.title}</span>
                  <span className="col-start-2 text-m3-body-medium text-on-surface-variant m3-expanded:col-start-3">{entry.text}</span>
                  <EntIcon name="arrow_forward" size={24} className="col-start-3 row-span-2 row-start-1 text-on-surface-variant m3-expanded:col-start-4 m3-expanded:row-span-1" />
                </Link>
              </li>
            ))}
          </ul>
          <p className="mb-0 mt-4 max-w-2xl text-m3-body-medium text-on-surface-variant">{c.live.signInNote}</p>
        </div>

        <figure className="m-0 flex max-w-[220px] flex-col gap-3" data-testid="live-qr">
          <div role="img" aria-label={c.live.qrCaption} className="rounded-m3-lg bg-surface-container-lowest p-3">
            {qr}
          </div>
          <figcaption className="text-m3-body-small text-on-surface-variant">{c.live.qrCaption}</figcaption>
        </figure>
      </div>
    </section>
  );
}
