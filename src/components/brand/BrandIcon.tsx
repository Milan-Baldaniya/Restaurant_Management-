import Image from 'next/image';
import { BRAND_NAME, ICON } from './brand';

/**
 * The Restonu icon on its own, set by its height (it is 0.63 as wide as it is tall: the steam stands above the circle). Decorative unless
 * `named`, because wherever it appears the name or a label is written beside it.
 */
export function BrandIcon({ height = 40, named = false, priority = false, className = '' }: { height?: number; named?: boolean; priority?: boolean; className?: string }) {
  const width = Math.round((height * ICON.width) / ICON.height);
  return (
    <Image
      src={ICON.src}
      alt={named ? BRAND_NAME : ''}
      aria-hidden={named ? undefined : true}
      width={width}
      height={height}
      unoptimized
      priority={priority}
      className={`shrink-0 ${className}`}
      data-testid="brand-icon"
    />
  );
}
