// The words the sections add on top of the approved copy (src/site/copy/hinglish.ts, the ONE source of the approved lines). Everything in THIS file is NEW and
// still waits for the owner's nod: each group is marked "NEW: needs the owner's nod". The approved lines are never spelled again here; a section imports
// COPY for them. Nothing in this file may promise a time, a saving, a count or a percentage, mention online UPI or name a competitor (the owner LIFTED the ban on "POS", printer, WhatsApp bill and "GST compliant" on 2026-12-06, D-34: they are product promises that must be true by launch)
// (docs/website/design/copy-spine.md "Claims register"; docs/website/research/v1-carryover.md).
//
// Ids and keys are hyphenated or camelCase on purpose: `npm run icons:check` reads every quoted lowercase word as a possible Material icon name.

// ---- The hero's two pictures: alt text. design-system-site.md section 8: alt describes the beat, in one short Hinglish line. ----
// NEW: needs the owner's nod.
export const HERO_ALT = {
  object: 'Table par rakha khaali tent card',
  owner: 'Restaurant ka maalik, bhare hue restaurant ke beech shaant',
} as const;

// ---- The FAQ. Only true answers, drawn from the claims register (copy-spine.md), v1-carryover.md and the code (src/lib/platform/plans.ts). ----
// Left out on purpose until the owner or his CA supplies the wording: what happens when the internet drops (nothing is claimed about offline use), the GST
// invoice, who sets up the menu for the owner (the answer says only what the product does: the owner edits his menu in the back office), any price.
// NEW: needs the owner's nod (the heading, every question and every answer).

export interface FaqLink {
  href: string;
  text: string;
}
/** An answer is text and links in order; the links are plain internal links or anchors. */
export type FaqPart = string | FaqLink;
export interface FaqItem {
  id: string;
  q: string;
  a: readonly FaqPart[];
}

export const FAQ_HEADING = 'Aksar pooche jaane wale sawaal';

/** The last question depends on whether the WhatsApp button is drawn (it is not while the company has no number): the answer never names a button that is not there. */
export function faqItems(hasWhatsapp: boolean): readonly FaqItem[] {
  return [
    {
      id: 'free-pro-fark',
      q: 'Free aur Pro mein kya fark hai?',
      a: [
        'Free plan menu dikhane ke liye hai: guest QR se menu dekhta hai, par order nahi bhej sakta. Pro mein guest order bhejta hai, order kitchen screen par aata hai, aur guest table se hi waiter ko bula sakta hai.',
      ],
    },
    {
      id: 'pos-system',
      q: 'Kya Restonu POS system bhi hai?',
      a: ['Haan. Restonu restaurant management POS system hai: order guest ke QR se aata hai ya staff counter ke POS se daalta hai, ticket kitchen screen par aata hai, aur GST compliant bill printer par print hota hai ya WhatsApp par jaata hai. Free plan menu ke liye hai; POS ke hisse Pro plan mein hain.'],
    },
    {
      id: 'menu-kaun-badalta',
      q: 'Menu mein dish aur rate kaun badalta hai?',
      a: ['Aap khud, apne back office mein: dish, rate aur offers. Guest jab menu kholta hai, tab naya hi dikhta hai.'],
    },
    {
      id: 'app-download',
      q: 'Kya guest ko app download karni padti hai?',
      a: ['Nahi. Guest table ke QR se menu seedha apne phone ke browser mein kholta hai.'],
    },
    {
      id: 'payment',
      q: 'Payment kaise hota hai?',
      a: ['Pro mein guest ko receipt phone par milti hai, par payment aap counter par lete hain: Cash ya UPI. Restonu online kuch charge nahi karta.'],
    },
    {
      id: 'staff-login',
      q: 'Staff ke login kaise hote hain?',
      a: ['Owner, manager aur cook ke login alag-alag hote hain. Staff login Pro plan mein milte hain.'],
    },
    {
      id: 'bhasha',
      q: 'Guest menu kin bhashaon mein hai?',
      a: ['Hindi, Gujarati aur English.'],
    },
    {
      id: 'delivery',
      q: 'Kya yeh delivery app hai?',
      a: ['Nahi. Restonu dine-in restaurants ke liye bana hai, jahan guest table par baithkar order karta hai.'],
    },
    {
      id: 'data',
      q: 'Call-back ke liye diya hua data kaise rakha jaata hai?',
      a: [
        'Naam, restaurant ka naam, shehar aur mobile number sirf aapko jawaab dene ke liye 12 mahine tak rakhe jaate hain. Poori jaankari ',
        { href: '/privacy', text: 'Privacy' },
        ' page par hai.',
      ],
    },
    {
      id: 'shuru-kaise',
      q: 'Baat kaise shuru hoti hai?',
      a: [
        hasWhatsapp ? 'WhatsApp par poochiye ya call-back chahiye: dono button is page par hain. ' : 'Call-back chahiye wala button is page par hai. ',
        { href: '#cta', text: 'Buttons par jaaiye' },
      ],
    },
  ];
}

// ---- The footer. NEW: needs the owner's nod. ----
export const FOOTER_COPY = {
  privacy: 'Privacy',
  navLabel: 'Privacy',
  rights: '© Restonu',
} as const;
