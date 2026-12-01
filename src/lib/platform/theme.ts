// The portal has its own brand seed so it reads as the company's place and never as one of its customers'. It is a seed for the
// theme generator (every colour on screen is still a token role), taken from the design system's own presets by their stable id
// rather than written here. The generator reads only the seed's hue, so the choice is a hue: a calm ink blue, apart from the
// restaurants' default purple.
import { DEFAULT_SEED, MONOCHROME_SEED, SEED_PRESETS } from '@/design-system/theme/seed-presets';

export const PLATFORM_SEED = SEED_PRESETS.find((preset) => preset.id === 'ocean')?.hex ?? DEFAULT_SEED;

/**
 * The colour themes a company staff member can choose for the portal: black and white first, then the app's own purple, then the rest of the
 * ready-made colours (all checked for readable text by scripts/check-presets.mjs). The id is the name the strings are looked up by.
 */
export const PLATFORM_COLOURS: { id: string; hex: string }[] = [
  { id: 'mono', hex: MONOCHROME_SEED },
  ...SEED_PRESETS.filter((p) => p.id === 'purple'),
  ...SEED_PRESETS.filter((p) => p.id !== 'purple'),
].map(({ id, hex }) => ({ id, hex }));

/** The address guests scan for a restaurant. */
export const guestPath = (slug: string) => `/r/${slug}`;
