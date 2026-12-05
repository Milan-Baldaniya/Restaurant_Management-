// The words the closing band (Cta.tsx, ContactFacts.tsx) and the footer (Footer.tsx) add on top of the approved copy. Everything in THIS file is NEW and still waits for the
// owner's nod; the approved lines are never spelled again here (the closing headline is COPY.cta.headline, the footer's tagline is COPY.hero.headline, the footer's two
// "who is it for" lines are the first two of COPY.plans.facts, the menu column's labels are NAV_LINKS in src/site/shell/nav.ts). Nothing here may promise a time, a saving, a
// count or a percentage, name office hours, an address or a person, or say "GST compliant" (docs/website/design/copy-spine.md "Claims register").
//
// Keys are camelCase on purpose: `npm run icons:check` reads every quoted lowercase word as a possible Material icon name (the values below are capitalised or have spaces).

/** The labels over the contact facts of the closing band. Each fact is drawn only when the company really has that number or address (CONTACT in @/lib/site). NEW. */
export const CONTACT_LABELS = {
  whatsapp: 'WhatsApp',
  call: 'Call',
  email: 'Email',
} as const;

/** The footer's column headings and the menu column's landmark name (the top bar's own landmark is called "Menu", so this one needs another name). NEW. */
export const FOOTER_NEW = {
  menuLabel: 'Is page ke hisse',
  forWhom: 'Kiske liye',
  reach: 'Baat kijiye',
} as const;
