// Product-facing re-export of the shared seasonal logo contract. Keeping this module preserves the existing brand imports.
export {
  BRAND_NAME,
  CHRISTMAS_LOGO,
  CHRISTMAS_LOGO_FROM,
  CHRISTMAS_LOGO_UNTIL,
  LOGO,
  getActiveBrandLogo,
  isChristmasLogoActive,
  millisecondsUntilNextIndiaMidnight,
} from '../../lib/seasonal-brand.ts';
export type { BrandLogoAsset } from '../../lib/seasonal-brand.ts';

export const ICON = {
  /** The icon alone: steam over an orange circle with the cloche. Orange and cream, so it reads on light and dark alike. */
  src: '/brand/restonu-icon.png',
  width: 402,
  height: 640,
} as const;
