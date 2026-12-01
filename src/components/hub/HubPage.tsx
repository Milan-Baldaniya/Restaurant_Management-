'use client';

import Link from 'next/link';
import { EntButton, EntIcon } from '@/design-system/ent';
import { resolveLocalizedText, useLocale } from '@/i18n';
import { DEMO_MENU, DEMO_MENU_SLUG } from '@/lib/services/mock/demo-data';
import { KitchenTicket, type TicketLine } from '@/components/restaurant/KitchenTicket';
import { SiteHeader } from '@/components/ui/SiteHeader';
import styles from './hub.module.css';

const DEMO_MENU_HREF = '/r/demo/menu?table=5';
// The Free plan's guest page: the same kitchen, with the menu and nothing else.
const MENU_ONLY_HREF = `/r/${DEMO_MENU_SLUG}?table=5`;
const DISHES = new Map(DEMO_MENU.flatMap((category) => category.items).map((item) => [item.id, item]));

const px44 = (theme: any) => theme.spacing(11);
const px56 = (theme: any) => theme.spacing(14);

export function HubPage() {
  const { t, locale } = useLocale();

  const line = (id: string, quantity: number): TicketLine => {
    const dish = DISHES.get(id);
    return { id, quantity, dietary: dish?.dietary ?? null, name: dish ? resolveLocalizedText(dish.name, locale) : id };
  };

  const entries = [
    { href: DEMO_MENU_HREF, icon: 'qr_code_scanner', title: t('hub.guests'), text: t('hub.guestsText'), id: 'guests' },
    { href: MENU_ONLY_HREF, icon: 'menu_book', title: t('guestPortal.hubMenuOnly'), text: t('guestPortal.hubMenuOnlyText'), id: 'menu-only' },
    { href: '/kitchen', icon: 'restaurant', title: t('hub.kitchen'), text: t('hub.kitchenText'), id: 'kitchen' },
    { href: '/admin/login', icon: 'storefront', title: t('hub.backOffice'), text: t('hub.backOfficeText'), id: 'back-office' },
  ];

  return (
    <div className="min-h-dvh bg-surface text-on-surface">
      <a
        href="#main"
        className="absolute left-4 top-2 z-snackbar -translate-y-20 rounded-m3-sm bg-inverse-surface px-4 py-3 text-m3-label-large text-inverse-on-surface focus:translate-y-0"
      >
        {t('common.skipToContent')}
      </a>

      <SiteHeader />

      <main id="main" className="mx-auto w-full max-w-6xl px-4 pb-16 m3-medium:px-6">
        <section className="grid items-center gap-10 py-8 m3-medium:py-12 m3-expanded:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] m3-expanded:gap-12 m3-expanded:py-16">
          <div className={`${styles.enter} flex max-w-xl flex-col gap-6`}>
            <h1 className={`${styles.headline} text-m3-headline-large m3-medium:text-m3-display-medium m3-large:text-m3-display-large`}>
              {t('hub.headline')}
            </h1>
            <p className="max-w-[36rem] text-m3-body-large text-on-surface-variant">{t('hub.lead')}</p>
            <div className="flex flex-col gap-3 m3-medium:flex-row">
              <EntButton component={Link} href={DEMO_MENU_HREF}
                  size="medium"
                  icon="menu_book"
                  data-testid="hub-primary"
                  sx={{ width: { compact: '100%', medium: 'auto' }, height: 'auto', minHeight: px56, whiteSpace: 'normal', textAlign: 'center' }}
                >
                  {t('hub.primary')}
                </EntButton>
              <EntButton component={Link} href="/kitchen"
                  variant="outlined"
                  size="medium"
                  data-testid="hub-secondary"
                  sx={{ width: { compact: '100%', medium: 'auto' }, height: 'auto', minHeight: px56, whiteSpace: 'normal', textAlign: 'center' }}
                >
                  {t('hub.secondary')}
                </EntButton>
            </div>
          </div>

          <figure className={`${styles.enter} ${styles.delay1} m-0 flex flex-col gap-4 rounded-m3-xl bg-surface-container p-4 m3-medium:p-6`}>
            <div className="grid items-start gap-4 m3-medium:grid-cols-2">
              <KitchenTicket
                tableLabel={t('ticket.table', { n: 5 })}
                orderNumber="1024"
                status="preparing"
                startSeconds={252}
                lines={[line('paneer-tikka', 2), line('chicken-tikka', 1), line('butter-naan', 4)]}
                note={t('ticket.lessSpicy')}
              />
              <KitchenTicket
                className="hidden m3-medium:block"
                tableLabel={t('ticket.parcel')}
                orderNumber="1025"
                status="new"
                startSeconds={48}
                lines={[line('veg-biryani', 1), line('masala-chaas', 2)]}
              />
            </div>
            <figcaption className="px-1 text-m3-body-small text-on-surface-variant">{t('hub.ticketCaption')}</figcaption>
          </figure>
        </section>

        <section aria-labelledby="entries-title" className={`${styles.enter} ${styles.delay2} mt-8 m3-medium:mt-12`}>
          <h2 id="entries-title" className="mb-2 text-m3-title-large">
            {t('hub.entriesTitle')}
          </h2>
          <ul className="m-0 flex list-none flex-col p-0">
            {entries.map((entry) => (
              <li key={entry.id} className="border-t border-outline-variant first:border-t-0">
                <Link
                  href={entry.href}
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
        </section>
      </main>

      <footer className="border-t border-outline-variant">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-3 m3-medium:px-6">
          <p className="text-m3-body-small text-on-surface-variant">{t('hub.demoNote')}</p>
          <Link
            href="/design-system"
            className="md-state-layer inline-flex min-h-11 items-center rounded-m3-full px-4 text-m3-label-large text-on-surface-variant no-underline hover:text-on-surface hover:no-underline"
          >
            {t('hub.designSystem')}
          </Link>
        </div>
      </footer>
    </div>
  );
}
