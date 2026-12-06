// The ONE source of the website's approved Hinglish copy (D-21, docs/website/design/copy-spine.md "APPROVED COPY" and "Microcopy kit"). Every section
// imports its words from here; no component spells a line of its own. Changing an approved line needs the owner. The form's and the buttons' words
// live in src/site/cta/copy.ts. Words marked NEW were written for the build and still wait for the owner's nod (listed in the progress log).

export type Plan = 'Free' | 'Pro';

export interface ProblemCard {
  title: string;
  scenes: readonly string[];
}

export interface SolutionRow {
  before: string;
  after: string;
  plan: Plan;
}

export interface HowStep {
  key: 'scan' | 'order' | 'kitchen' | 'serve' | 'bill';
  label: string;
  line: string;
}

export const COPY = {
  hero: {
    headline: 'Restaurant ke liye QR menu, order aur POS system',
    line: 'Full restaurant management POS system: order guest ke QR se ya staff ke POS se, ticket kitchen screen par, aur GST compliant bill printer par ya WhatsApp par.',
  },
  problems: {
    headline: 'Roz ki wahi dikkatein',
    cards: [
      {
        title: 'Menu card purana, rate naya',
        scenes: ['Pyaaz ka bhaav badha. Menu card ka kya?', 'Ek rate badla, poora menu dobara chhapna.', 'Ek ghisa hua card sab table par ghoomta hai.'],
      },
      {
        title: 'Order likhna, parchi, aur rush',
        scenes: ['Waiter ne likha, kitchen ne padha, beech mein kuch kho gaya.', 'Rush mein parchi dab gayi.', 'Table 7 teesri baar waiter ko bula raha hai.'],
      },
    ] as readonly ProblemCard[],
  },
  solution: {
    /** Two beats: the first in light weight, the second in the one heavier weight (design-system-site.md D4.6). */
    headline: ['Pehle yeh tha.', 'Ab yeh hai'] as const,
    rows: [
      { before: 'Ek ghisa hua card, sab table par', after: 'Har guest ke phone par apna menu, table ke QR se', plan: 'Free' },
      { before: 'Rate badla, menu dobara chhapa', after: 'Aap menu mein rate badliye; guest jab menu kholta hai, naya hi dikhta hai', plan: 'Free' },
      { before: 'Waiter ne likha, kitchen ne padha', after: 'Guest dish chunke khud order bhejta hai', plan: 'Pro' },
      { before: 'Parchi dab gayi, kho gayi', after: 'Parchi ki jagah kitchen screen par live ticket', plan: 'Pro' },
      { before: 'Table 7 phir waiter ko bula raha hai', after: 'Guest table se hi waiter ko bula sakta hai aur order ka status dekh sakta hai', plan: 'Pro' },
    ] as readonly SolutionRow[],
  },
  how: {
    lead: 'Table 7 ka ek order, QR se bill tak',
    steps: [
      { key: 'scan', label: 'Scan', line: 'Table ke QR par phone, bas' },
      { key: 'order', label: 'Order', line: 'Dish chuniye, bhej dijiye' },
      { key: 'kitchen', label: 'Kitchen', line: 'Parchi nahi, screen par ticket' },
      { key: 'serve', label: 'Serve', line: 'Plate nikli, status badla, guest ke phone par dikhta hai' },
      { key: 'bill', label: 'Bill', line: 'Receipt phone par, payment counter par: Cash ya UPI' },
    ] as readonly HowStep[],
  },
  plans: {
    facts: [
      'Dine-in restaurants ke liye bana hai',
      'Yeh delivery app nahi hai',
      'Free mein: table ka QR, menu, offers, apna logo aur colour. Order nahi',
      'Pro mein Free ka sab kuch, aur order, kitchen screen, call waiter, staff POS, GST compliant bill, printer aur WhatsApp bill',
      'Payment counter par hota hai: Cash ya UPI. Online kuch charge nahi hota',
      'Staff ke liye alag login: owner, manager, cook',
      'Plan ka daam: WhatsApp par baat karke batate hain',
    ] as readonly string[],
  },
  cta: {
    headline: 'Ek message bhejiye. Baaki hum dekh lenge',
  },
  micro: {
    skip: 'Story chhodo, seedha baat karo',
    halka: 'Halka mode (animation kam)',
    sound: 'Awaaz chalu',
    loader: 'Table sajaa rahe hain',
    notFound: 'Yeh parchi kahin kho gayi. Wapas chaliye?',
  },
} as const;
