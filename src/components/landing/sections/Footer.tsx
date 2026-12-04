'use client';

import Link from 'next/link';
import { Wordmark } from '@/components/ui/Wordmark';
import { useLocale } from '@/i18n';
import { DEMO_ORDERING_HREF } from '@/lib/site';
import { useLandingCopy } from '../copy';

const LINK_CLASS =
  'md-state-layer inline-flex min-h-11 items-center rounded-m3-full px-4 text-m3-label-large text-on-surface-variant no-underline hover:text-on-surface hover:no-underline';

export function Footer() {
  const { t } = useLocale();
  const c = useLandingCopy();
  return (
    <footer className="border-t border-outline-variant">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-6 m3-medium:px-6">
        <div className="flex flex-col gap-1">
          <Wordmark height={36} />
          <p className="m-0 text-m3-body-small text-on-surface-variant">{c.footer.tagline}</p>
        </div>
        <nav aria-label={t('hub.entriesTitle')} className="flex flex-wrap items-center gap-1">
          <Link href={DEMO_ORDERING_HREF} prefetch={false} className={LINK_CLASS}>
            {c.nav.demo}
          </Link>
          <Link href="/kitchen" prefetch={false} className={LINK_CLASS}>
            {t('hub.kitchen')}
          </Link>
          <Link href="/admin/login" prefetch={false} className={LINK_CLASS}>
            {t('hub.backOffice')}
          </Link>
        </nav>
        <p className="m-0 w-full text-m3-body-small text-on-surface-variant">{t('hub.demoNote')}</p>
      </div>
    </footer>
  );
}
