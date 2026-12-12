// The company portal wears the product's own colour, the orange of the Restonu logo, so the portal and the logo in its corner agree. It is a
// seed for the theme generator (every colour on screen is still a token role); the brand seed is the one seed built to keep that exact
// orange (see hct.ts), where every other seed contributes only its hue.
import { BRAND_SEED, MONOCHROME_SEED, SEED_PRESETS } from '@/design-system/theme/seed-presets';

export const PLATFORM_SEED = BRAND_SEED;

/**
 * The colour themes a company staff member can choose for the portal: black and white first, then the brand's own orange (the default),
 * then the rest of the ready-made colours (all checked for readable text by scripts/check-presets.mjs). The id is the name the strings are
 * looked up by.
 */
export const PLATFORM_COLOURS: { id: string; hex: string }[] = [
  { id: 'mono', hex: MONOCHROME_SEED },
  ...SEED_PRESETS.filter((p) => p.id === 'brand'),
  ...SEED_PRESETS.filter((p) => p.id !== 'brand'),
].map(({ id, hex }) => ({ id, hex }));

/** The address guests scan for a restaurant. V2 is explicit so a remembered V1 rollback cannot change a new guest QR. */
export const guestPath = (slug: string) => `/r/${slug}?menu=v2`;
