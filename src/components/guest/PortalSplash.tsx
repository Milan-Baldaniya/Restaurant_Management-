'use client';

import { BrandLoader } from '@/components/brand/BrandLoader';
import { useLocale } from '@/i18n';

/**
 * Shown for the moment between scanning a QR code and the menu being ready: the Restonu icon in the middle of a turning ring, exactly at the
 * centre of the screen, with a line below saying what is happening. (It is the company's own mark: the restaurant's logo is not known yet.)
 */
export function PortalSplash() {
  const { t } = useLocale();
  return (
    <div className="grid min-h-dvh place-items-center bg-surface px-4 text-on-surface" data-testid="portal-splash">
      <div role="status" aria-label={t('entry.opening')}>
        <BrandLoader label={t('entry.opening')} caption={t('entry.opening')} />
      </div>
    </div>
  );
}
