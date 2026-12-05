import type { Plan } from '@/site/copy/hinglish';

// The words of the Features section (S-features: the bento of eight cards). Every string here is NEW (written for the build, waiting for the owner's nod):
// the section has no approved line of its own. The facts behind them are the verified ones of copy-spine.md "Claims register" and src/lib/platform/plans.ts:
//   Free = the guest menu in a browser (no app), the menu and offers editor, tables with printable QR codes, activity, settings (logo, colour);
//   Pro adds ordering (cart, order status), the kitchen screen with live tickets, call waiter, staff logins (owner, manager, cook), invoices;
//   the guest screens exist in English, Hindi and Gujarati; payment is at the counter; this is not a delivery app.
// Latin script only (D-03). Voice: aap and -iye, short, no hype, no exclamation, no emoji. The sample dishes, numbers and table numbers drawn inside the
// scenes are sample content (the product has no price in the approved copy; these numbers only show a number changing).
//
// The ids are object keys (not quoted strings) on purpose: `npm run icons:check` reads every quoted lowercase word (in a comment too) as a possible
// Material icon name, and the id of the last card is one.

export interface FeatureCopy {
  plan: Plan;
  title: string;
  line: string;
}

/** The cards, in reading order. */
export const FEATURE_CARDS = {
  qr: { plan: 'Free', title: 'QR menu', line: 'Guest ke phone ke browser mein menu khulta hai. Koi app nahi.' },
  rate: { plan: 'Free', title: 'Rate badliye', line: 'Aap rate badliye; guest ko naya hi dikhta hai.' },
  offers: { plan: 'Free', title: 'Offers', line: 'Offer lagaiye, dish ke saath tag dikhta hai.' },
  tables: { plan: 'Free', title: 'Table ke QR', line: 'Har table ka apna QR, print karke rakhiye.' },
  orders: { plan: 'Pro', title: 'Order aur kitchen screen', line: 'Parchi nahi, screen par live ticket.' },
  waiter: { plan: 'Pro', title: 'Call waiter aur status', line: 'Guest table se waiter ko bulata hai aur order ka status dekhta hai.' },
  staff: { plan: 'Pro', title: 'Staff login', line: 'Owner, manager aur cook ka alag login.' },
  language: { plan: 'Free', title: 'Guest ki bhasha', line: 'Guest ke screen English, Hindi aur Gujarati mein.' },
} as const satisfies Record<string, FeatureCopy>;

export type FeatureId = keyof typeof FEATURE_CARDS;

export const FEATURES_COPY = {
  headline: 'Aapko aur guest ko kya milta hai',
  lead: 'Aap menu sambhaliye, guest apne phone par dekhta hai. Har card par Free ya Pro likha hai.',
} as const;

/** Sample content drawn inside the scenes (never a claim): dishes, numbers and labels of a made-up menu. */
export const SCENE_SAMPLE = {
  menu: 'Menu',
  dishes: [
    { name: 'Paneer tikka', price: '180', newPrice: '200' },
    { name: 'Dal makhani', price: '220' },
    { name: 'Masala dosa', price: '140' },
  ],
  rate: 'Rate',
  offer: 'Offer',
  table: 'Table 7',
  kitchen: 'Kitchen',
  send: 'Bhej dijiye',
  cart: ['Dal ×2', 'Dosa ×1'],
  ticket: 'Dal ×2, Dosa ×1',
  roles: ['owner', 'manager', 'cook'],
  languages: ['Hindi', 'Gujarati', 'English'],
} as const;
