// The three dishes on the sample kitchen ticket beside the staff sign-in form. They are the demo menu's own dishes (same ids, names and
// diet mark), copied here so that the sign-in page does not load the whole demo menu for three lines of text.
// tests/unit/demo-neutral.test.mjs holds this table to the demo menu, so the two cannot drift apart.
import type { LocalizedText } from '@/i18n/types';
import type { Dietary } from '@/lib/services/types';

export const SIGN_IN_TICKET_DISHES: Record<string, { dietary: Dietary; name: LocalizedText }> = {
  'dal-makhani': { dietary: 'veg', name: { en: 'Dal makhani', hi: 'दाल मखनी', gu: 'દાલ મખની' } },
  'garlic-naan': { dietary: 'veg', name: { en: 'Garlic naan', hi: 'लहसुन नान', gu: 'લસણ નાન' } },
  'sweet-lassi': { dietary: 'veg', name: { en: 'Sweet lassi', hi: 'मीठी लस्सी', gu: 'મીઠી લસ્સી' } },
};
