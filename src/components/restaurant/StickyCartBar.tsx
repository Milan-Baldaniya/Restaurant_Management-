'use client';

import Link from 'next/link';
import { useLocale } from '@/i18n';

/**
 * Pinned to the bottom of the menu on phones and tablets once something is in the order: how many dishes, the total
 * including GST, and one way forward. On wide screens the same summary is a docked panel instead, so this hides there.
 * Sits above the safe area, and the page reserves matching space so the last dish is never covered.
 */
export function StickyCartBar({ href, count, total }: { href: string; count: number; total: number }) {
  const { t, currency } = useLocale();
  if (count === 0) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-sticky px-4 pb-[max(1rem,env(safe-area-inset-bottom))] m3-large:hidden">
      <Link
        href={href}
        data-testid="sticky-cart"
        className="md-state-layer mx-auto flex min-h-14 w-full max-w-3xl items-center justify-between gap-4 rounded-m3-lg bg-primary px-5 py-2 text-on-primary no-underline shadow-m3-3 hover:text-on-primary hover:no-underline"
      >
        <span className="text-m3-label-large font-medium">{count === 1 ? t('cart.itemOne') : t('cart.itemMany', { count })}</span>
        <span className="flex items-center gap-3">
          <span className="font-mono text-m3-title-medium tabular-nums">{currency(total)}</span>
          <span className="text-m3-label-large font-medium">{t('menu.viewCart')}</span>
        </span>
      </Link>
    </div>
  );
}
