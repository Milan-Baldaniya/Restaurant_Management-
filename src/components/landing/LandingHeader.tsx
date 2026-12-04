'use client';

import Link from 'next/link';
import { LanguageSwitcher } from '@/components/restaurant/LanguageSwitcher';
import { ThemeToggle } from '@/components/restaurant/ThemeToggle';
import { Wordmark } from '@/components/ui/Wordmark';
import { useLocale } from '@/i18n';
import { useLandingCopy } from './copy';

const ANCHOR_CLASS =
  'md-state-layer inline-flex min-h-11 items-center rounded-m3-full px-4 text-m3-label-large text-on-surface-variant no-underline hover:text-on-surface hover:no-underline';

/**
 * The top bar: the company's logo, the sections of the page, the language and theme, and a quiet sign-in link (a sign-in is not a
 * second call to action). On a phone the language drops to its own full-width row so a longer translation is never squeezed, and the
 * bar scrolls away with the page (a sticky two-row bar would eat a fifth of a small screen); from a tablet up it stays.
 */
export function LandingHeader() {
  const { t } = useLocale();
  const c = useLandingCopy();
  const sections = [
    ['how', c.nav.how],
    ['owners', c.nav.owners],
    ['plans', c.nav.plans],
    ['faq', c.nav.faq],
  ] as const;

  return (
    <header className="z-sticky border-b border-outline-variant bg-surface m3-medium:sticky m3-medium:top-0" data-testid="landing-header">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 m3-medium:px-6">
        <div className="mr-auto">
          <Wordmark priority />
        </div>
        <nav aria-label={c.nav.label} className="hidden items-center gap-1 m3-large:flex">
          {sections.map(([id, label]) => (
            <a key={id} href={`#${id}`} className={ANCHOR_CLASS}>
              {label}
            </a>
          ))}
        </nav>
        <div className="hidden m3-medium:block">
          <LanguageSwitcher />
        </div>
        <ThemeToggle />
        <Link
          href="/admin/login"
          prefetch={false}
          data-testid="site-sign-in"
          className="md-state-layer inline-flex min-h-11 items-center rounded-m3-full px-4 text-m3-label-large font-medium text-primary no-underline hover:text-primary hover:no-underline"
        >
          {t('common.signIn')}
        </Link>
        <div className="w-full m3-medium:hidden">
          <LanguageSwitcher fullWidth />
        </div>
      </div>
    </header>
  );
}
