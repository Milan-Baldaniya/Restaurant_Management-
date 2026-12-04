'use client';

import Link from 'next/link';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { useLocale } from '@/i18n';

/** The company's full logo as a link home, for the public pages (the hub, sign-in, not-found). Its name is "Restonu, home". */
export function Wordmark({ href = '/', height = 44, priority = false }: { href?: string; height?: number; priority?: boolean }) {
  const { t } = useLocale();
  return (
    <Link
      href={href}
      aria-label={t('common.appHome')}
      className="inline-flex min-h-11 items-center rounded-m3-sm text-on-surface no-underline hover:text-on-surface hover:no-underline focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-secondary"
    >
      <BrandLogo height={height} priority={priority} />
    </Link>
  );
}
