'use client';

import { BrandLoader, LOADER_CAPTION_ROOM } from '@/components/brand/BrandLoader';

interface FoodLoaderProps {
  text?: string;
  fullScreen?: boolean;
  /** Kept so existing callers compile; the loader has two fixed sizes (a full screen gets the large one, a page area the small one). */
  size?: number;
}

/**
 * The app's loading state: the Restonu icon in the middle of a turning ring (the Material 3 circular progress), with a short line of text
 * below. On a screen of its own the icon is at the exact centre; inside a page it sits in the flow, with room left for the line.
 *
 * It keeps moving when the browser asks for reduced motion: a frozen loader makes a loading screen look hung, and this one is small and
 * slow. (It replaced the Material 3 Expressive shape indicator, which has no room for a logo, and before that an amber plate-and-spoon.)
 */
export function FoodLoader({ text = 'Loading…', fullScreen = true }: FoodLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="food-loader"
      className={`flex items-center justify-center px-4 text-on-surface ${
        fullScreen ? 'fixed inset-0 z-dialog min-h-[100dvh] w-full bg-surface' : 'w-full py-10'
      }`}
      style={fullScreen ? undefined : { paddingBottom: LOADER_CAPTION_ROOM + 40 }}
    >
      <BrandLoader label={text} caption={text} size={fullScreen ? 'lg' : 'sm'} />
    </div>
  );
}
