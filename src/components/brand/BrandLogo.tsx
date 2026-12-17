'use client';

import Image from 'next/image';
import { BRAND_NAME } from './brand';
import { useActiveBrandLogo } from '@/lib/useActiveBrandLogo';

/**
 * The full Restonu logo, set by its height. The wordmark is black, which would vanish on a dark surface, so there are two images (black
 * and cream wordmark, same orange mark) and the style sheet shows the one that suits the active theme (`.brand-logo-*` in globals.css,
 * keyed on `data-theme`, the attribute the theme switch already sets). Only one of them is ever painted, and the hidden one is never
 * fetched. The images are already optimised, so Next's image service is not used.
 *
 * It is the company's logo: restaurants keep their own (RestaurantBrand) on the guest menu. Both images carry the name: the one that is not shown is `display: none`, so
 * it is not in the accessibility tree and the name is still read once; in a dark theme the dark image is the one that gives a link around the logo its name.
 */
export function BrandLogo({ height = 48, priority = false, className = '' }: { height?: number; priority?: boolean; className?: string }) {
  const logo = useActiveBrandLogo();
  const width = Math.round((height * logo.width) / logo.height);
  return (
    <span
      className={`inline-flex shrink-0 ${className}`}
      style={{ width, height, transform: logo.displayScale === 1 ? undefined : `scale(${logo.displayScale})`, transformOrigin: 'left center' }}
      data-testid="brand-logo"
    >
      <Image src={logo.light} alt={BRAND_NAME} width={width} height={height} unoptimized priority={priority} className="brand-logo-light h-full w-full" data-brand-logo={logo.file} />
      <Image src={logo.dark} alt={BRAND_NAME} width={width} height={height} unoptimized className="brand-logo-dark h-full w-full" data-brand-logo={logo.file} />
    </span>
  );
}
