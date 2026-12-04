// The Restonu brand images (public/brand/, made from the originals in brand/source/ by scripts/gen-brand-assets.mjs) and their pixel sizes,
// so a logo can be placed at any height without the page moving when it loads.
export const BRAND_NAME = 'Restonu';

export const LOGO = {
  /** The full logo with its black wordmark, for light surfaces. */
  light: '/brand/restonu-logo.png',
  /** The same logo with the wordmark in the logo's own cream, for dark surfaces. */
  dark: '/brand/restonu-logo-dark.png',
  width: 1200,
  height: 424,
} as const;

export const ICON = {
  /** The icon alone: steam over an orange circle with the cloche. Orange and cream, so it reads on light and dark alike. */
  src: '/brand/restonu-icon.png',
  width: 402,
  height: 640,
} as const;
