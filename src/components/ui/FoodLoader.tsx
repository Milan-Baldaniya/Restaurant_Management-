'use client';

import { M3LoadingIndicator } from '@/design-system/src/communication/M3LoadingIndicator';

interface FoodLoaderProps {
  text?: string;
  fullScreen?: boolean;
  /** Kept so existing callers compile; the indicator keeps the Material 3 size (48dp) instead of scaling. */
  size?: number;
}

/**
 * The app's loading state: the kit-faithful Material 3 Expressive loading indicator (seven shapes morphing along real
 * paths while turning) with a short line of text. It replaced an amber plate-and-spoon animation, so every screen that still
 * calls FoodLoader (menu, orders, success, kitchen) now shows the system's own indicator.
 *
 * It keeps moving when the browser asks for reduced motion: a frozen indicator makes a loading screen look hung, and this
 * one is small and slow (about one turn per 3.5 s).
 */
export function FoodLoader({ text = 'Loading…', fullScreen = true }: FoodLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="food-loader"
      className={`flex flex-col items-center justify-center gap-4 px-4 text-on-surface ${
        fullScreen ? 'fixed inset-0 z-dialog min-h-[100dvh] w-full bg-surface' : 'w-full py-12'
      }`}
    >
      <M3LoadingIndicator label={text} reducedMotion={false} />
      <p className="text-m3-body-large text-on-surface-variant">{text}</p>
    </div>
  );
}
