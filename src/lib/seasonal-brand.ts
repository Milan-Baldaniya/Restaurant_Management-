// Shared by the product and public site. It contains no UI or theme dependency, so Node-side print/OG code can use the same campaign window.
export const BRAND_NAME = 'Restonu';

export interface BrandLogoAsset {
  /** File name inside public/brand/, used by Node-side readers such as OG and printable standees. */
  file: string;
  /** Browser URL for light surfaces. */
  light: string;
  /** Browser URL for dark surfaces. */
  dark: string;
  width: number;
  height: number;
  /** Seasonal artwork has a taller decorative lockup; scale it slightly so its festive details stay legible in regular placements. */
  displayScale: number;
}

export const LOGO: BrandLogoAsset = {
  file: 'restonu-logo.png',
  light: '/brand/restonu-logo.png',
  dark: '/brand/restonu-logo-dark.png',
  width: 1200,
  height: 424,
  displayScale: 1,
};

export const CHRISTMAS_LOGO: BrandLogoAsset = {
  file: 'restonu-logo-christmas.png',
  light: '/brand/restonu-logo-christmas.png',
  dark: '/brand/restonu-logo-christmas-dark.png',
  width: 1200,
  height: 540,
  displayScale: 1.5,
};

/** The owner's one-off Christmas campaign window, expressed in the product's India date. Both endpoints are included. */
export const CHRISTMAS_LOGO_FROM = '2026-12-17';
export const CHRISTMAS_LOGO_UNTIL = '2027-01-10';

export type PublicSiteTheme = 'regular' | 'christmas';

const INDIA_TIME_ZONE = 'Asia/Kolkata';

function indiaDateKey(now: Date): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: INDIA_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function isChristmasLogoActive(now: Date = new Date()): boolean {
  const day = indiaDateKey(now);
  return day >= CHRISTMAS_LOGO_FROM && day <= CHRISTMAS_LOGO_UNTIL;
}

export function getPublicSiteTheme(now: Date = new Date()): PublicSiteTheme {
  return isChristmasLogoActive(now) ? 'christmas' : 'regular';
}

/** Sets the public site's seasonal theme before its first paint, including when ISR served yesterday's HTML. */
export const PUBLIC_SITE_THEME_BOOT_SCRIPT = `(() => {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  const day = values.year + '-' + values.month + '-' + values.day;
  document.documentElement.dataset.siteTheme = day >= '${CHRISTMAS_LOGO_FROM}' && day <= '${CHRISTMAS_LOGO_UNTIL}' ? 'christmas' : 'regular';
})();`;

export function getActiveBrandLogo(now: Date = new Date()): BrandLogoAsset {
  return isChristmasLogoActive(now) ? CHRISTMAS_LOGO : LOGO;
}

/** Milliseconds until the next midnight in India; used by the client logo components for an open tab. */
export function millisecondsUntilNextIndiaMidnight(now: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: INDIA_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  const todayAtUtc = Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day));
  // India is UTC+05:30 year-round, so its next local midnight is this UTC date plus one day minus 5.5 hours.
  const nextMidnight = todayAtUtc + 24 * 60 * 60 * 1000 - 5.5 * 60 * 60 * 1000;
  return Math.max(1000, nextMidnight - now.getTime());
}
