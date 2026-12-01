'use client';

import * as React from 'react';
import { useLocale } from '@/i18n';
import type { RestaurantInfo } from '@/lib/services/types';
import { LanguageSwitcher } from '@/components/restaurant/LanguageSwitcher';
import { RestaurantBrand } from '@/components/restaurant/RestaurantBrand';
import { ThemeToggle } from '@/components/restaurant/ThemeToggle';
import { useRestaurantTheming } from './useRestaurantTheming';

/**
 * Frame for every screen a guest sees after scanning a table QR code. The header carries the restaurant's own logo and
 * name (never the platform's), plus language and theme; there is no sign-in here, because guests are not staff.
 * When the restaurant is not known the brand slot stays empty rather than showing anything generic.
 */
export function GuestShell({ restaurant, children }: { restaurant: RestaurantInfo | null; children: React.ReactNode }) {
  const { t } = useLocale();
  useRestaurantTheming(restaurant);

  return (
    <div className="flex min-h-dvh flex-col bg-surface text-on-surface">
      <a
        href="#main"
        className="absolute left-4 top-2 z-snackbar -translate-y-20 rounded-m3-sm bg-inverse-surface px-4 py-3 text-m3-label-large text-inverse-on-surface focus:translate-y-0"
      >
        {t('common.skipToContent')}
      </a>

      <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 m3-medium:px-6">
        <div className="mr-auto min-h-11">{restaurant ? <RestaurantBrand name={restaurant.name} logoUrl={restaurant.logoUrl} /> : null}</div>
        <div className="hidden m3-medium:block">
          <LanguageSwitcher />
        </div>
        <ThemeToggle />
        <div className="w-full m3-medium:hidden">
          <LanguageSwitcher fullWidth />
        </div>
      </header>

      <main id="main" className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 pb-16 m3-medium:px-6">
        {children}
      </main>
    </div>
  );
}
