// The scroll timeline of the counter stage as one pure function of progress p (0 at the top of the tall section, 1 when the sticky stage lets go).
// The section is about six viewports tall, so the stage is pinned for five of them and 0.2 of p is one viewport of scrolling.
//
//   0.00 - 0.35  Problems   six scenes (three lines of "Menu card purana, rate naya", three of "Order likhna, parchi, aur rush"); Table 7's three
//                           calls pop into the tally at 0.19, 0.27 and 0.32: each gap is shorter than the last, "each a beat sooner"
//   0.35 - 0.65  Solution   five Pehle -> Ab rows of 0.06 each; the object that belongs to a row leaves at the row's start (plain 200 ms slide)
//   0.65 - 1.00  Serve      the fourth tally slot appears and stays empty, the five status blocks light one by one, and at 0.91 the blank tent
//                           card lands (the one hero jelly, the haptic `success`)
//
// The stage is a function of p alone: scrolling back up puts everything back, and a page opened half way down shows the right frame at once.

/** End of the Problems and start of the Pehle -> Ab rows. */
export const PROBLEMS_END = 0.35;
/** Number of problem scenes (three per slot). */
export const SCENES = 6;
export const ROWS = 5;
export const ROW_LEN = 0.06;
/** End of the rows and start of Serve. */
export const SERVE_FROM = 0.65;

/** Table 7's calls: 1, 2, 3. The gaps are 0.08 then 0.05. */
export const TALLY_AT: readonly number[] = [0.19, 0.27, 0.32];
/** One object leaves at the start of each row, in the order of OBJECT_NOTES. */
export const GONE_AT: readonly number[] = [0.35, 0.41, 0.47, 0.53, 0.59];
/** The five blank status blocks light one by one. */
export const STATUS_AT: readonly number[] = [0.69, 0.74, 0.79, 0.84, 0.89];
/** The blank tent card lands, the end "Owner (still)" block shows, `success` fires. */
export const LAND_AT = 0.91;
/** The start "Owner (still)" block goes away. */
export const OWNER_START_UNTIL = 0.5;

export type PhaseIndex = 0 | 1 | 2;

export interface CounterState {
  phase: PhaseIndex;
  /** 0 to 5 while the Problems run, otherwise -1. */
  scene: number;
  /** 0 to 4 while the rows run, otherwise -1. */
  row: number;
  /** Marks popped into the tally, 0 to 3. */
  tally: number;
  /** Objects that have left the counter, 0 to 5. */
  gone: number;
  /** The empty fourth slot (and its caption) is on show. */
  slot4: boolean;
  /** Status blocks lit, 0 to 5. */
  status: number;
  landed: boolean;
  ownerStart: boolean;
  ownerEnd: boolean;
  /** The set is a half step cooler through the Problems. */
  cool: boolean;
}

const reached = (marks: readonly number[], p: number) => marks.filter((mark) => p >= mark).length;

/** The scene's group: 0 for the menu-card slot, 1 for the order slot, -1 when no scene is on show. */
export function groupOf(scene: number): number {
  if (scene < 0) return -1;
  return scene < SCENES / 2 ? 0 : 1;
}

export function stateAt(p: number): CounterState {
  const phase: PhaseIndex = p < PROBLEMS_END ? 0 : p < SERVE_FROM ? 1 : 2;
  return {
    phase,
    scene: phase === 0 ? Math.min(SCENES - 1, Math.floor((p / PROBLEMS_END) * SCENES)) : -1,
    row: phase === 1 ? Math.min(ROWS - 1, Math.floor((p - PROBLEMS_END) / ROW_LEN)) : -1,
    tally: reached(TALLY_AT, p),
    gone: reached(GONE_AT, p),
    slot4: p >= SERVE_FROM,
    status: reached(STATUS_AT, p),
    landed: p >= LAND_AT,
    ownerStart: p < OWNER_START_UNTIL,
    ownerEnd: p >= LAND_AT,
    cool: p < PROBLEMS_END,
  };
}

export function sameState(a: CounterState, b: CounterState): boolean {
  return (
    a.phase === b.phase &&
    a.scene === b.scene &&
    a.row === b.row &&
    a.tally === b.tally &&
    a.gone === b.gone &&
    a.slot4 === b.slot4 &&
    a.status === b.status &&
    a.landed === b.landed &&
    a.ownerStart === b.ownerStart &&
    a.ownerEnd === b.ownerEnd &&
    a.cool === b.cool
  );
}
