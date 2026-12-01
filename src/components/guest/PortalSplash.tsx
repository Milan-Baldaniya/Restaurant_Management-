'use client';

// Imported from its own file, not the @/design-system barrel: the splash is the first thing a guest sees, so it must not
// pull the whole component library into that route.
import { M3LoadingIndicator } from '@/design-system/src/communication/M3LoadingIndicator';
import { useLocale } from '@/i18n';

/**
 * Shown for the moment between scanning a QR code and the menu being ready. The indicator is the kit-faithful Material 3
 * Expressive one: the seven shapes morph into each other along real paths while the whole shape turns. (EntLoadingIndicator
 * is only an approximation, one square changing its corners, so it is not used for this.)
 */
export function PortalSplash() {
  const { t } = useLocale();
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-surface px-4 text-on-surface" data-testid="portal-splash">
      {/* reducedMotion={false}: the component's default is to hold one static shape when the browser asks for reduced motion,
          which makes a loading screen look hung. This is a small (48dp), slow (about one turn per 3.5 s) activity indicator,
          the essential kind of motion, so it keeps moving for everyone. */}
      <M3LoadingIndicator label={t('entry.opening')} reducedMotion={false} />
      <p role="status" className="text-m3-body-large text-on-surface-variant">
        {t('entry.opening')}
      </p>
    </div>
  );
}
