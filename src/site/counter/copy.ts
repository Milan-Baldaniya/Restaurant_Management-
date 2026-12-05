// The words of the "Counter saaf" stage (spike S2). Every Hinglish line is the APPROVED COPY of docs/website/design/copy-spine.md (D-21), verbatim:
// changing one needs the owner. The English strings (object labels, captions, "Owner (still)") are dev notes of the stand-in art and never launch copy,
// except SLOT4_CAPTION, which the owner wrote himself for the empty fourth tally slot.
//
// Object ids are camelCase on purpose: `npm run icons:check` reads every quoted lowercase word as a possible Material icon name.

export const PROBLEMS_HEADING = 'Roz ki wahi dikkatein';

export interface ProblemGroup {
  title: string;
  lines: readonly string[];
}

/** Slots 3 and 4 of the approved spine: a title and three scenes each. */
export const PROBLEM_GROUPS: readonly ProblemGroup[] = [
  {
    title: 'Menu card purana, rate naya',
    lines: ['Pyaaz ka bhaav badha. Menu card ka kya?', 'Ek rate badla, poora menu dobara chhapna.', 'Ek ghisa hua card sab table par ghoomta hai.'],
  },
  {
    title: 'Order likhna, parchi, aur rush',
    lines: ['Waiter ne likha, kitchen ne padha, beech mein kuch kho gaya.', 'Rush mein parchi dab gayi.', 'Table 7 teesri baar waiter ko bula raha hai.'],
  },
];

export const SOLUTION_HEADING = 'Pehle yeh tha. Ab yeh hai';

export type Plan = 'Free' | 'Pro';

export interface SolutionRow {
  before: string;
  after: string;
  plan: Plan;
}

/** The five Pehle -> Ab rows of slot 5, with their plan tags. */
export const SOLUTION_ROWS: readonly SolutionRow[] = [
  { before: 'Ek ghisa hua card, sab table par', after: 'Har guest ke phone par apna menu, table ke QR se', plan: 'Free' },
  { before: 'Rate badla, menu dobara chhapa', after: 'Aap menu mein rate badliye; guest jab menu kholta hai, naya hi dikhta hai', plan: 'Free' },
  { before: 'Waiter ne likha, kitchen ne padha', after: 'Guest dish chunke khud order bhejta hai', plan: 'Pro' },
  { before: 'Parchi dab gayi, kho gayi', after: 'Parchi ki jagah kitchen screen par live ticket', plan: 'Pro' },
  { before: 'Table 7 phir waiter ko bula raha hai', after: 'Guest table se hi waiter ko bula sakta hai aur order ka status dekh sakta hai', plan: 'Pro' },
];

/** Slot 6 to 10: the lead and the Serve chapter (the one chapter this spike shows). */
export const SERVE_HEADING = 'Table 7 ka ek order, QR se bill tak';
export const SERVE_LABEL = 'Serve.';
export const SERVE_LINE = 'Plate nikli, status badla, guest ke phone par dikhta hai';

export const TABLE_LABEL = 'Table 7';

/** The persistent AI line (copy-spine microcopy kit; the storyboard writes it without the closing full stop). */
export const AI_LINE = 'Kuch visuals AI se bane hain aur sirf samjhane ke liye hain';

/** The skip link of the microcopy kit. */
export const SKIP_LINK = 'Story chhodo, seedha baat karo';

/** Slot 12: the headline over the two buttons that close the page. */
export const CTA_HEADING = 'Ek message bhejiye. Baaki hum dekh lenge';

/** Dev caption of the empty fourth tally slot (written by the owner). */
export const SLOT4_CAPTION = 'chauthi call kabhi nahi aati: status guest ke phone par';

export type ObjectId = 'menuCard' | 'redOnion' | 'servingTray' | 'slipSpike' | 'serviceBell';

export interface ObjectNote {
  id: ObjectId;
  /** The small dev label drawn under the shape on the live stage. */
  label: string;
  /** The DOM caption of the static pair (one per object). */
  caption: string;
}

/**
 * The five objects in the order they leave the counter, one per Pehle -> Ab row: the menu card (and the struck-out price drawn on it) and the
 * onion with the two Free rows, the tray with the third row, the slips at Kitchen (row 4), the bell at Serve (row 5).
 */
export const OBJECT_NOTES: readonly ObjectNote[] = [
  { id: 'menuCard', label: 'Menu card', caption: 'Menu card with a struck-out price (Free, row 1)' },
  { id: 'redOnion', label: 'Red onion', caption: 'Red onion, the price driver (Free, row 2)' },
  { id: 'servingTray', label: 'Tray', caption: 'Serving tray, the rush (Pro, row 3)' },
  { id: 'slipSpike', label: 'Slip spike', caption: 'Order-slip spike (Pro, row 4, Kitchen)' },
  { id: 'serviceBell', label: 'Bell', caption: 'Service bell (Pro, row 5, Serve)' },
];

/** Where each object stands in the exit order (0 to 4). */
export const EXIT_INDEX: Readonly<Record<ObjectId, number>> = {
  menuCard: 0,
  redOnion: 1,
  servingTray: 2,
  slipSpike: 3,
  serviceBell: 4,
};

export const OWNER_LABEL = 'Owner (still)';
export const TENT_LABEL = 'Tent card (blank)';
