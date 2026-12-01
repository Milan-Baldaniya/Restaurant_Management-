'use client';

import Link from 'next/link';
import { EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';

/** The product name in the interface face, with a flat service-bell mark in one solid colour. */
export function Wordmark({ href = '/' }: { href?: string }) {
  const { t } = useLocale();
  return (
    <Link
      href={href}
      aria-label={t('common.appHome')}
      className="flex min-h-11 items-center gap-3 rounded-m3-sm text-on-surface no-underline hover:text-on-surface hover:no-underline focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-secondary"
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-m3-md bg-primary text-on-primary">
        <EntIcon name="room_service" size={24} />
      </span>
      <span className="text-m3-title-medium font-medium">{t('common.appName')}</span>
    </Link>
  );
}
