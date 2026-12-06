// The production scroll timeline of the story stage ("Counter saaf": S2 Problems, S3 Solution, S4 How it works) as pure functions of progress p.
// p is 0 when the tall track's top reaches the top of the screen and 1 when the sticky stage lets go. Nothing in this file touches the DOM, so the
// e2e spec imports it and the thresholds it checks are the page's own.
//
// Every beat is written in VIEWPORTS OF PINNED SCROLL from the first state (the unit of design-system-site.md 6.5: holds and gaps are measured in
// screens, not in fractions). The beats below add up to 5.48 screens at the designed pace; the owner found that too long to scroll (D-40: "5 scroll me hi
// ho jaye"), so `PACE` shortens every beat at once (D-40: 0.73, then D-41: 0.58, another 20%): 3.2 screens of pinned scroll, a track of 4.2 screens. The beat numbers below stay in
// designed-pace screens; every p-fraction (AT) is independent of PACE.
//
//   S2 Problems    0.00 - 1.86   six scenes; the pile builds (card + onion, then slips, tray, bell); the owner weighs the price (a07) after the first
//                                scene; Table 7's calls 1, 2, 3 tick into the tally, each a beat sooner; at the third call the owner's eyes close (a08)
//   S3 Solution    1.86 - 3.64   "Pehle yeh tha. Ab yeh hai" over the closed eyes (T-1); the blank tent card lands with the one hero jelly (T-2);
//                                the saffron glow arrives (T-3, a12 -> a13); the owner's relief (a09); then the five Pehle -> Ab rows, the Free objects
//                                (menu card, onion) leaving with rows 1 and 2
//   S4 How         3.64 - 5.48   five chapters: Scan (the phone arrives), Order (the tray leaves), Kitchen (the slips leave), Serve (the bell leaves
//                                because the status shows, the five blocks light, the forearm rests, the fourth call never comes), Bill (the owner at ease,
//                                then the cleared counter with the lit tent card)
//
// The stage is a function of p alone: scrolling back puts everything back, and a page opened half way down shows the right frame at once.

export type PhaseIndex = 0 | 1 | 2;
export type ViewId = 'plate' | 'weigh' | 'limit' | 'macro' | 'relief' | 'forearm' | 'ease';

/**
 * The picture patches on the counter plate, in the order the five props of the Problems leave (menu card, onion, tray, slips, bell: the order of the
 * Pehle -> Ab rows and chapters), then the phone that arrives at Scan and the lit tent card. Index = the `data-patch` of the element.
 */
export const OBJ = { menuCard: 0, redOnion: 1, servingTray: 2, slipSpike: 3, serviceBell: 4, phone: 5, tentCard: 6 } as const;
export const OBJECT_COUNT = 7;
export const PROBLEM_OBJECT_COUNT = 5;

export const SCENES = 6;
export const ROWS = 5;
export const CHAPTERS = 5;

/** Scales every beat at once. 1 is the designed pace (a 6.48 screen track); 0.58 is the owner's "still shorter" (a 4.2 screen track, 3.2 pinned). */
export const PACE = 0.58;

// ---- The beats, in viewports of pinned scroll ------------------------------------------------------------------------------------------------
const VP = {
  scene: [0, 0.28, 0.49, 0.7, 0.91, 1.12],
  /** The menu card and the onion arrive on the empty counter (P-01). */
  cardOnion: 0.06,
  /** The pile builds: the slips (scene 4), the tray over the loose slip (scene 5), the bell (scene 6). */
  slips: 0.72,
  tray: 0.93,
  bell: 1.14,
  /** Table 7's calls. The gaps are 0.18 and 0.14: each a beat sooner. */
  call: [1.34, 1.52, 1.66],
  /** The owner's eyes close at the third call (P-08, a08); the picture stays through the headline (T-1). */
  limitIn: 1.66,
  solution: 1.86,
  /** The blank tent card lands (T-2: the one hero jelly), the glow arrives (T-3), the relief face, back to the counter. */
  macro: 2.04,
  glow: 2.24,
  relief: 2.44,
  plateBack: 2.6,
  /** The Pehle -> Ab rows. Rows 1 and 2 send the menu card and the onion off the counter. */
  row: [2.76, 2.94, 3.12, 3.29, 3.46],
  how: 3.64,
  /** Chapter starts: Scan, Order, Kitchen, Serve, Bill. Serve is the long one (the stepper, the forearm, the fourth call that never comes). */
  chapter: [3.64, 3.94, 4.24, 4.54, 5.22],
  phoneIn: 3.68,
  trayOut: 3.98,
  slipsOut: 4.28,
  bellOut: 4.58,
  /** The five status blocks (a continuous strip: it never counts as a mover). */
  status: [4.58, 4.64, 4.7, 4.76, 4.82],
  /** The forearm rests (the phone leaves behind the cut), then the empty fourth slot appears and says why. */
  forearmIn: 4.86,
  slot4: 4.98,
  billIn: 5.22,
  plateEnd: 5.36,
  total: 5.48,
} as const;

/** Pinned scroll in viewports at the designed pace, times PACE. */
export const TOTAL_VP = VP.total * PACE;
/** The track's height in screens: the stage is pinned for TOTAL_VP of them and lets go over the last one. */
export const TRACK_SVH = 1 + TOTAL_VP;

const at = (vp: number): number => vp / VP.total;

/** The same beats as fractions of p (they do not depend on PACE). */
export const AT = {
  scene: VP.scene.map(at) as readonly number[],
  cardOnion: at(VP.cardOnion),
  slips: at(VP.slips),
  tray: at(VP.tray),
  bell: at(VP.bell),
  call: VP.call.map(at) as readonly number[],
  limitIn: at(VP.limitIn),
  solution: at(VP.solution),
  macro: at(VP.macro),
  glow: at(VP.glow),
  relief: at(VP.relief),
  plateBack: at(VP.plateBack),
  row: VP.row.map(at) as readonly number[],
  how: at(VP.how),
  chapter: VP.chapter.map(at) as readonly number[],
  phoneIn: at(VP.phoneIn),
  trayOut: at(VP.trayOut),
  slipsOut: at(VP.slipsOut),
  bellOut: at(VP.bellOut),
  status: VP.status.map(at) as readonly number[],
  forearmIn: at(VP.forearmIn),
  slot4: at(VP.slot4),
  billIn: at(VP.billIn),
  plateEnd: at(VP.plateEnd),
};

/** When each patch appears on the counter, and when it leaves (null: it stays), by `OBJ` index. */
export const APPEAR_AT: readonly number[] = [AT.cardOnion, AT.cardOnion, AT.tray, AT.slips, AT.bell, AT.phoneIn, AT.relief];
export const LEAVE_AT: readonly (number | null)[] = [AT.row[0], AT.row[1], AT.trayOut, AT.slipsOut, AT.bellOut, AT.forearmIn, null];

/** The full-stage pictures, by the p at which each takes over. `plate` is the counter itself. */
const VIEW_AT: readonly { at: number; view: ViewId }[] = [
  { at: 0, view: 'plate' },
  { at: at(VP.scene[1]), view: 'weigh' },
  { at: at(VP.scene[2]), view: 'plate' },
  { at: at(VP.limitIn), view: 'limit' },
  { at: at(VP.macro), view: 'macro' },
  { at: at(VP.relief), view: 'relief' },
  { at: at(VP.plateBack), view: 'plate' },
  { at: at(VP.forearmIn), view: 'forearm' },
  { at: at(VP.billIn), view: 'ease' },
  { at: at(VP.plateEnd), view: 'plate' },
];

/** The five chapter sentinels' p ranges for the order tracker: chapter k owns [from, to), the last one runs to the end. */
export const CHAPTER_RANGES: readonly { from: number; to: number }[] = AT.chapter.map((from, i) => ({ from, to: i + 1 < AT.chapter.length ? AT.chapter[i + 1] : 1 }));

// ---- The state -------------------------------------------------------------------------------------------------------------------------------

export interface StoryState {
  phase: PhaseIndex;
  /** 0 to 5 while the Problems run, otherwise -1. */
  scene: number;
  /** The group of the scene: 0 for the menu-card problems, 1 for the order problems, otherwise -1. */
  group: number;
  /** 0 to 4 while a Pehle -> Ab row is on show; -1 before the first row (the headline alone) and outside the Solution. */
  row: number;
  /** 0 to 4 while a chapter is on show, otherwise -1. */
  chapter: number;
  /** The full-stage picture on show. */
  view: ViewId;
  /** The tent card's glow (a13 over a12) has arrived. */
  glow: boolean;
  /** The blank tent card has landed (the hero jelly plays on the false -> true step). */
  landed: boolean;
  /** Table 7's calls shown in the tally, 0 to 3. */
  tally: number;
  /** The empty fourth slot (and its caption) is on show. */
  slot4: boolean;
  /** Status blocks lit, 0 to 5. */
  status: number;
  /** Bit i set: patch i has appeared on the counter (`data-on`). */
  on: number;
  /** Bit i set: patch i has left the counter (`data-gone`). */
  gone: number;
  /** The set is a half step cooler through the Problems. */
  cool: boolean;
}

const reached = (marks: readonly number[], p: number): number => marks.filter((mark) => p >= mark).length;
const lastReached = (marks: readonly number[], p: number): number => reached(marks, p) - 1;

function viewAt(p: number): ViewId {
  let view: ViewId = 'plate';
  for (const segment of VIEW_AT) if (p >= segment.at) view = segment.view;
  return view;
}

export function stateAt(p: number): StoryState {
  const phase: PhaseIndex = p < AT.solution ? 0 : p < AT.how ? 1 : 2;
  let on = 0;
  let gone = 0;
  for (let i = 0; i < OBJECT_COUNT; i += 1) {
    if (p >= APPEAR_AT[i]) on |= 1 << i;
    const leave = LEAVE_AT[i];
    if (leave !== null && p >= leave) gone |= 1 << i;
  }
  const scene = phase === 0 ? Math.max(0, lastReached(AT.scene, p)) : -1;
  return {
    phase,
    scene,
    group: scene < 0 ? -1 : scene < SCENES / 2 ? 0 : 1,
    row: phase === 1 ? lastReached(AT.row, p) : -1,
    chapter: phase === 2 ? Math.max(0, lastReached(AT.chapter, p)) : -1,
    view: viewAt(p),
    glow: p >= AT.glow,
    landed: p >= AT.macro,
    tally: reached(AT.call, p),
    slot4: p >= AT.slot4,
    status: reached(AT.status, p),
    on,
    gone,
    cool: p < AT.glow,
  };
}

export function sameState(a: StoryState, b: StoryState): boolean {
  return (
    a.phase === b.phase &&
    a.scene === b.scene &&
    a.group === b.group &&
    a.row === b.row &&
    a.chapter === b.chapter &&
    a.view === b.view &&
    a.glow === b.glow &&
    a.landed === b.landed &&
    a.tally === b.tally &&
    a.slot4 === b.slot4 &&
    a.status === b.status &&
    a.on === b.on &&
    a.gone === b.gone &&
    a.cool === b.cool
  );
}

/** The number of different moments at which the patches in `changed` arrive or leave (the card and the onion arrive in the same moment: one event). */
function objectEvents(before: StoryState, next: StoryState): number {
  const moments = new Set<number>();
  for (let i = 0; i < OBJECT_COUNT; i += 1) {
    const bit = 1 << i;
    if ((before.on ^ next.on) & bit) moments.add(APPEAR_AT[i]);
    // A leaving moment never equals an arriving one, so it is told apart by the sign.
    if ((before.gone ^ next.gone) & bit) moments.add(-1 - (LEAVE_AT[i] ?? 0));
  }
  return moments.size;
}

/**
 * How many "movers" a step from `before` to `next` starts: an object leaving or arriving on the counter, a tally mark, the landing, the glow, the
 * fourth slot, a row's card arriving. Cuts to another picture and the stepper's blocks are not movers (a cut is a crossfade of the whole stage, the
 * stepper is one continuous strip), and an object that changes behind a picture that covers the counter is not seen, so it does not count either.
 * The stage obeys design-system-site.md 6.5 item 1 with this number: more than one mover in a step, or a mover less than 320 ms after the last one,
 * and the step is applied with no animation ("skip, never stack").
 */
export function movers(before: StoryState, next: StoryState): number {
  const objects = next.view === 'plate' ? objectEvents(before, next) : 0;
  let count = objects;
  count += Math.abs(next.tally - before.tally);
  if (before.landed !== next.landed) count += 1;
  if (before.glow !== next.glow) count += 1;
  if (before.slot4 !== next.slot4) count += 1;
  // A row whose card arrives with an object leaving is one event; a row on its own (rows 3 to 5) is the card's arrival.
  if (before.row !== next.row && next.row >= 0 && objects === 0) count += 1;
  return count;
}

const PHASE_NAMES = ['problems', 'solution', 'how'] as const;

/** A short name of the beat for the dev overlay, for example `solution row 2 / plate`. */
export function describe(state: StoryState): string {
  const where = state.scene >= 0 ? `scene ${state.scene + 1}` : state.row >= 0 ? `row ${state.row + 1}` : state.chapter >= 0 ? `chapter ${state.chapter + 1}` : 'headline';
  return `${PHASE_NAMES[state.phase]} ${where} / ${state.view}`;
}
