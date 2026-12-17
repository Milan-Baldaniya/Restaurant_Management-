'use client';

import Image from 'next/image';
import { CHRISTMAS_LOGO } from '@/lib/seasonal-brand';
import { useActiveBrandLogo } from '@/lib/useActiveBrandLogo';

/** The light-surface full logo used by the public site and other non-theme-aware brand placements. */
export function SeasonalBrandImage({
  alt,
  className,
  priority = false,
  sizes,
}: {
  alt: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
}) {
  const logo = useActiveBrandLogo();
  const source = logo.file === CHRISTMAS_LOGO.file ? logo.dark : logo.light;
  return (
    <Image
      className={className}
      src={source}
      alt={alt}
      width={logo.width}
      height={logo.height}
      sizes={sizes}
      priority={priority}
      unoptimized
      style={{ transform: logo.displayScale === 1 ? undefined : `scale(${logo.displayScale})`, transformOrigin: 'left center' }}
      data-brand-logo={logo.file}
    />
  );
}
