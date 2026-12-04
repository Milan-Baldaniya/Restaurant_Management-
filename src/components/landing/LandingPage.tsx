'use client';

import * as React from 'react';
import { useLocale } from '@/i18n';
import { LandingHeader } from './LandingHeader';
import { Faq } from './sections/Faq';
import { Fit } from './sections/Fit';
import { Footer } from './sections/Footer';
import { Hero } from './sections/Hero';
import { Owners } from './sections/Owners';
import { Plans } from './sections/Plans';
import { Story } from './sections/Story';
import { TryItLive } from './sections/TryItLive';

/**
 * Restonu's own page for restaurant owners: what the product does, a look at it, who it suits, what Free and Pro hold, the way into
 * every real part of the product, and the questions owners ask. `qr` is the demo restaurant's scannable code, drawn on the server.
 */
export function LandingPage({ qr }: { qr: React.ReactNode }) {
  const { t } = useLocale();
  return (
    <div className="min-h-dvh bg-surface text-on-surface">
      <a
        href="#main"
        className="absolute left-4 top-2 z-snackbar -translate-y-20 rounded-m3-sm bg-inverse-surface px-4 py-3 text-m3-label-large text-inverse-on-surface focus:translate-y-0"
      >
        {t('common.skipToContent')}
      </a>
      <LandingHeader />
      <main id="main">
        <Hero qr={qr} />
        <Story />
        <Owners />
        <Fit />
        <Plans />
        <TryItLive qr={qr} />
        <Faq />
      </main>
      <Footer />
    </div>
  );
}
