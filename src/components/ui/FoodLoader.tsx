'use client';

import { BrandLoader, LOADER_CAPTION_ROOM, loaderSteamRoom } from '@/components/brand/BrandLoader';

interface FoodLoaderProps {
  text?: string;
  fullScreen?: boolean;
  /** Kept so existing callers compile; the loader has two fixed sizes (a full screen gets the large one, a page area the small one). */
  size?: number;
}

/**
 * The app's loading state: the Material 3 Expressive loading indicator (a shape that morphs through seven forms while it turns) with the
 * Restonu icon on it, and a short line of text below. On a screen of its own the disc is at the exact centre; inside a page it sits in the
 * flow, with room left above it for the steam and below it for the line.
 *
 * It keeps moving when the browser asks for reduced motion: a frozen loader makes a loading screen look hung, and this one is small and slow.
 */
export function FoodLoader({ text = 'Loading…', fullScreen = true }: FoodLoaderProps) {
  const size = fullScreen ? 'lg' : 'sm';
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="food-loader"
      className={`flex items-center justify-center px-4 text-on-surface ${
        fullScreen ? 'fixed inset-0 z-dialog min-h-[100dvh] w-full bg-surface' : 'w-full'
      }`}
      style={fullScreen ? undefined : { paddingTop: loaderSteamRoom(size) + 24, paddingBottom: LOADER_CAPTION_ROOM + 40 }}
    >
      <BrandLoader label={text} caption={text} size={size} />
    </div>
  );
}
