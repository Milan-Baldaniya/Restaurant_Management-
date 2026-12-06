import type { ReactNode } from 'react';
import { COPY, type Plan } from '@/site/copy/hinglish';
import type { ViewId } from './timeline';

// The data of the story stage: which picture goes where, and the words. No React and no DOM here, so the server component (Story.tsx), the live stage,
// the static sequence and the e2e spec all read the same numbers.
//
// WORDS. Every Hinglish line comes from COPY (src/site/copy/hinglish.ts, the approved copy), plus ONE line written for the build: SLOT4_CAPTION
// (marked NEW, it waits for the owner's nod). "Pehle" and "Ab", the two labels of a card, are the first words of the approved headline beats; "Table 7"
// is the noun of the approved lines.

/** NEW: the caption of the empty fourth slot of the tally (Serve). The owner wrote the idea; the wording is his, in the brief of this build. */
export const SLOT4_CAPTION = 'Chauthi call kabhi nahi aati: order ka status guest ke phone par dikhta hai';

export const PROBLEMS = COPY.problems;
export const SOLUTION = COPY.solution;
export const HOW = COPY.how;
export const TABLE_LABEL = 'Table 7';
/** "Pehle" and "Ab": the first words of "Pehle yeh tha." and "Ab yeh hai". */
export const PEHLE_LABEL = COPY.solution.headline[0].split(' ')[0];
export const AB_LABEL = COPY.solution.headline[1].split(' ')[0];

/** The plan of each chapter, from the approved plan facts: the table QR is Free; order, kitchen screen, status and bill are Pro. */
export const CHAPTER_PLAN: readonly Plan[] = ['Free', 'Pro', 'Pro', 'Pro', 'Pro'];

// ---- The art -----------------------------------------------------------------------------------------------------------------------------------

/** The pictures the stage draws, by role. `forearm` takes the first of its slots that has a file (the arm resting, else the arm raised). */
export type ArtKey =
  | 'base'
  | 'cardOnion'
  | 'slips'
  | 'bell'
  | 'tray'
  | 'phone'
  | 'tentBlank'
  | 'tentGlow'
  | 'weigh'
  | 'limit'
  | 'relief'
  | 'ease'
  | 'forearm';

/** Slot ids: the lower-cased file stems of the owner's pictures (public/site/art/manifest.json). */
export const ART_SLOTS: Readonly<Record<ArtKey, readonly string[]>> = {
  base: ['a11_plate_empty'],
  cardOnion: ['a14_plate_card_onion'],
  slips: ['a15_plate_slips'],
  bell: ['a16_plate_bell'],
  tray: ['a17_plate_glasses'],
  phone: ['a18_plate_phone'],
  tentBlank: ['a12_tent_blank'],
  tentGlow: ['a13_tent_glow'],
  weigh: ['a07_owner_state_weighing'],
  limit: ['a08_owner_state_limit'],
  relief: ['a09_owner_state_relief'],
  ease: ['a10_owner_state_ease'],
  forearm: ['a20b_table7_forearm_down', 'a20_table7_forearm'],
};

export const ART_KEYS = Object.keys(ART_SLOTS) as readonly ArtKey[];

/** What the server hands the client: a rendered picture for each role that has a file, nothing for the roles that still show their stand-in. */
export type ArtMap = Partial<Record<ArtKey, ReactNode>>;

/** `sizes` of every picture: a window of at most 560 px beside the words from 900 px, the full width of a phone below. */
export const ART_SIZES = '(min-width: 900px) 600px, 100vw';

// ---- The counter plate: where each object sits ---------------------------------------------------------------------------------------------------
// Percent of the 9:16 plate (docs/website/design/film-script.md 4.2 and the EDIT lines of prompt-pack-n0.md N0-14 to N0-18: the counter top is at 60% of
// the height; card and onion at 5 to 36% of the width, spike and loose slip at 38 to 54, bell at 56 to 70, tray across the front at 36 to 72, phone at 40
// to 56, the tent card on the small round table at 72 to 80). The heights are estimates until the owner's plates exist: they are the one thing to tune
// on the first real plate (look at ?dev=1 and scroll to each exit).

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type ObjectId = 'menuCard' | 'redOnion' | 'servingTray' | 'slipSpike' | 'serviceBell' | 'phone' | 'tentCard';

export interface ObjectSpec {
  id: ObjectId;
  /** The picture the patch is cut from. */
  art: ArtKey;
  /** Where the patch sits on the plate. */
  region: Rect;
  /** The part of the source picture it is cut from. The same as `region` for the props that are edits of the empty plate. */
  crop: Rect;
  /** An optional CSS clip-path (percent of the patch) that cuts away what the source picture shows around the object. */
  clip?: string;
  /** The width of the feathered edge of the mask, percent of the patch. A technical mask: it only hides the seam against the empty plate. */
  feather: number;
  /** Percent of its own box it slides toward frame right when it leaves (D4.42: the direction the journey runs), 200 ms, plain. */
  exit: number;
  /** Percent of its own box it starts from when it arrives (0: a plain fade). */
  enter: number;
  /** One of the five props of the Problems (they carry `data-object` and `data-exit`, the spike's attributes). */
  problem: boolean;
  /** Not on the counter in the full-counter picture (the phone and the lit tent card come after the turn). */
  late: boolean;
}

/** In `OBJ` order: the five props in the order they leave (menu card, onion, tray, slips, bell), then the phone and the lit tent card. */
export const OBJECTS: readonly ObjectSpec[] = [
  // Measured on the real a14 (941 x 1672): the card is x 6-47, y 51-64 and the onion x 46-60, y 50-63 (peel flakes to 62.5), both on the counter top (y 42-67).
  { id: 'menuCard', art: 'cardOnion', region: { x: 4, y: 48, w: 44, h: 19 }, crop: { x: 4, y: 48, w: 44, h: 19 }, feather: 12, exit: 110, enter: 0, problem: true, late: false },
  { id: 'redOnion', art: 'cardOnion', region: { x: 45.5, y: 47.5, w: 17, h: 17 }, crop: { x: 45.5, y: 47.5, w: 17, h: 17 }, feather: 14, exit: 110, enter: 0, problem: true, late: false },
  // The five props were generated one at a time on the empty plate (a14-a18) and do not all fit where they stand there (the tray alone is 55 % of the counter's width and sits
  // on top of where the spike and the bell stand), so each is CUT from its own picture and SET at a new place and a smaller scale: the spike back-left, the bell back-centre,
  // the card and the onion front-left, the tray front-right. The rectangles do not overlap each other's objects. Measured on 941 x 1672 sources (percent of the plate).
  { id: 'servingTray', art: 'tray', region: { x: 62, y: 50, w: 36, h: 12.1 }, crop: { x: 24, y: 43, w: 58, h: 19.5 }, feather: 12, exit: 110, enter: -25, problem: true, late: false },
  { id: 'slipSpike', art: 'slips', region: { x: 3, y: 31.3, w: 22.1, h: 17.6 }, crop: { x: 32.5, y: 36, w: 27, h: 21.5 }, feather: 16, exit: 110, enter: 0, problem: true, late: false },
  { id: 'serviceBell', art: 'bell', region: { x: 26, y: 40.6, w: 20, h: 10 }, crop: { x: 53.5, y: 46.5, w: 25, h: 12.5 }, feather: 16, exit: 110, enter: 0, problem: true, late: false },
  { id: 'phone', art: 'phone', region: { x: 34, y: 55.5, w: 28, h: 11.5 }, crop: { x: 34, y: 55.5, w: 28, h: 11.5 }, feather: 16, exit: 110, enter: -120, problem: false, late: true },
  // The lit tent card is cut from the macro (a13: card x 3-96, y 29-71) and set on the small round table at the right end of the counter, left of the
  // tumbler. `clip` cuts away what the macro shows around the card (the cane chair at the left, the steel cup behind its right edge).
  {
    id: 'tentCard',
    art: 'tentGlow',
    region: { x: 64.5, y: 68.4, w: 15.5, h: 7.4 },
    crop: { x: 2, y: 27, w: 96, h: 46 },
    clip: 'polygon(12% 4%, 87.5% 4%, 91% 29%, 100% 29%, 100% 100%, 0 100%, 0 66%, 5% 66%)',
    feather: 6,
    exit: 0,
    enter: 0,
    problem: false,
    late: true,
  },
];

// ---- The full-stage pictures (cut-ins) -----------------------------------------------------------------------------------------------------------

export interface CutInSpec {
  art: ArtKey;
  /** Where the 9:16 picture sits in a window that shows only part of it: 0 shows its top, 1 its bottom. The faces are close-ups: the middle. */
  anchor: number;
  /** The dev label of the stand-in (English, never launch copy). */
  label: string;
}

export const CUTINS: Readonly<Record<Exclude<ViewId, 'plate' | 'macro'>, CutInSpec>> = {
  weigh: { art: 'weigh', anchor: 0.4, label: 'Owner: weighing the price (a07)' },
  limit: { art: 'limit', anchor: 0.4, label: 'Owner: at the limit, eyes closed (a08)' },
  relief: { art: 'relief', anchor: 0.4, label: 'Owner: relief (a09)' },
  forearm: { art: 'forearm', anchor: 0.35, label: 'Serve: the waiter sets the thali down (a46 clip)' },
  ease: { art: 'ease', anchor: 0.4, label: 'Owner: at ease (a10)' },
};

/** The tent card macro (a12 blank, a13 glowing) is a cut-in of its own: it lands with the one hero jelly. */
export const MACRO_ANCHOR = 0.45;
