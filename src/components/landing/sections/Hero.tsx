'use client';

import * as React from 'react';
import { EntButton } from '@/design-system/ent';
import { DEMO_ORDERING_HREF } from '@/lib/site';
import { NoPrefetchLink } from '../NoPrefetchLink';
import { useLandingCopy } from '../copy';
import styles from '../landing.module.css';
import { HeroStage } from './HeroStage';

const px56 = (theme: any) => theme.spacing(14);
const CTA_SX = { width: { compact: '100%', medium: 'auto' }, height: 'auto', minHeight: px56, whiteSpace: 'normal', textAlign: 'center' } as const;

/**
 * The first screen: what it is in one line, two ways in, and the product itself working (the stage). The text is in the server's HTML
 * and there is no hidden starting state, so the first paint is the real page. Below 1200px the stage sits under the words, full width;
 * it needs about 560px to lay the phone, the ticket and the QR card side by side.
 */
export function Hero({ qr }: { qr: React.ReactNode }) {
  const c = useLandingCopy();
  return (
    <section aria-labelledby="hero-title" className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-8 m3-medium:px-6 m3-medium:py-12 m3-large:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] m3-large:gap-12 m3-large:py-16">
      <div className="flex max-w-xl flex-col gap-6">
        <p className="m-0 text-m3-label-large text-primary">{c.hero.eyebrow}</p>
        <h1 id="hero-title" className={`${styles.headline} m-0 text-m3-headline-large m3-medium:text-m3-display-medium`}>
          {c.hero.title}
        </h1>
        {c.hero.punchline ? (
          <p lang="hi-Latn" className="m-0 text-m3-title-medium text-on-surface-variant">
            {c.hero.punchline}
          </p>
        ) : null}
        <p className="m-0 max-w-[36rem] text-m3-body-large text-on-surface-variant">{c.hero.lead}</p>
        <div className="flex flex-col gap-3 m3-medium:flex-row">
          <EntButton component={NoPrefetchLink} href={DEMO_ORDERING_HREF} size="medium" icon="menu_book" data-testid="hub-primary" sx={CTA_SX}>
            {c.hero.primary}
          </EntButton>
          <EntButton component={NoPrefetchLink} href="/kitchen" variant="outlined" size="medium" data-testid="hub-secondary" sx={CTA_SX}>
            {c.hero.secondary}
          </EntButton>
        </div>
      </div>

      <HeroStage qr={qr} />
    </section>
  );
}
