'use client';

import Link from 'next/link';
import { useLocale } from '@/i18n';
import { LanguageSwitcher } from '@/components/restaurant/LanguageSwitcher';
import { ThemeToggle } from '@/components/restaurant/ThemeToggle';
import { Wordmark } from '@/components/ui/Wordmark';

/**
 * Top bar for public pages: wordmark, language, theme and a quiet sign-in link. On a phone the language control drops to
 * its own full-width row so nothing is squeezed or clipped in a longer translation.
 */
export function SiteHeader() {
  const { t } = useLocale();
  return (
    <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 m3-medium:px-6">
      <div className="mr-auto">
        <Wordmark />
      </div>
      <div className="hidden m3-medium:block">
        <LanguageSwitcher />
      </div>
      <ThemeToggle />
      <Link
        href="/admin/login"
        data-testid="site-sign-in"
        className="md-state-layer inline-flex min-h-11 items-center rounded-m3-full px-4 text-m3-label-large font-medium text-primary no-underline hover:text-primary hover:no-underline"
      >
        {t('common.signIn')}
      </Link>
      <div className="w-full m3-medium:hidden">
        <LanguageSwitcher fullWidth />
      </div>
    </header>
  );
}
