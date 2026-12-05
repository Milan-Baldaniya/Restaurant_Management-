import * as React from 'react';
import { HOW, TABLE_LABEL, type ArtMap } from './data';
import { ChapterCopy, Frame, Hud, ProblemsCopy, SolutionCopy } from './StoryParts';
import { AT, stateAt, type StoryState } from './timeline';
import styles from './story.module.css';

// The static tier of the story: what a visitor gets with "Halka mode" (html[data-motion='static']) and with prefers-reduced-motion. A designed sequence,
// not the stage with the motion switched off: no scroll handler, no pin, no transition, nothing hidden. Per D4 6.6 it is the full counter (the Problems,
// the tally printed), the counter after the turn (the Solution: the card and the onion gone, the tent card lit), one frame per chapter with its caption
// and its chip, and the cleared counter with the room as full as it was. Every picture is the same <Frame> the live stage draws, in the state of one beat
// (read from the same timeline), so the two tiers can never disagree about what the counter looks like at a beat.
//
// It has no state and no effect of its own. Its chapter frames carry the same `id` and `data-chapter` the live stage's sentinels do, so the shell's
// order tracker follows them in the flow.

/** The counter at the end of the Problems: all five props on it, the room behind. */
const FULL: StoryState = stateAt(AT.limitIn - 0.0005);
/** After the turn: the card and the onion gone with rows 1 and 2, the tent card lit; the slips, the tray and the bell still there. */
const TURNED: StoryState = stateAt(AT.row[1] + 0.0005);
/** One state per chapter, taken a hair after its object has left (or arrived). Serve is the arm at rest; Bill is the owner at ease. */
const CHAPTER_STATES: readonly StoryState[] = [
  stateAt(AT.phoneIn + 0.0005),
  stateAt(AT.trayOut + 0.0005),
  stateAt(AT.slipsOut + 0.0005),
  stateAt(AT.slot4 + 0.0005),
  { ...stateAt(1), view: 'ease' },
];
/** The end of the story: the cleared counter and the lit tent card, the room still full. */
const CLEARED: StoryState = stateAt(1);

/** "1 - 2 - 3" printed beside the full counter. The real tally (with its empty fourth slot and its caption) is laid over the Serve frame. */
function PrintedTally() {
  return (
    <p className={styles.printed} data-testid="static-tally" aria-hidden="true">
      <span className="t-small">{TABLE_LABEL}</span>
      <span className={styles.printedNumbers}>
        <span className={styles.num}>1</span>
        <span className={styles.dash}>-</span>
        <span className={styles.num}>2</span>
        <span className={styles.dash}>-</span>
        <span className={styles.num}>3</span>
      </span>
    </p>
  );
}

export function StaticStory({ art }: { art: ArtMap }) {
  return (
    <div className={`${styles.root} ${styles.static}`} data-testid="static-pair" lang="hi-Latn">
      <section className={`${styles.sSection} ${styles.sCool}`}>
        <div className={styles.sPair}>
          <figure className={styles.sFigure} data-testid="static-full">
            <Frame art={art} state={FULL} mode="still" className={styles.sFrame} />
          </figure>
          <div className={styles.sWords}>
            <ProblemsCopy state={FULL} />
            <PrintedTally />
          </div>
        </div>
      </section>

      <section className={styles.sSection}>
        <div className={styles.sPair}>
          <figure className={styles.sFigure} data-testid="static-cleared">
            <Frame art={art} state={TURNED} mode="still" aiLine={false} className={styles.sFrame} />
          </figure>
          <div className={styles.sWords}>
            <SolutionCopy state={TURNED} />
          </div>
        </div>
      </section>

      <section className={styles.sSection}>
        <h2 className={`t-headline ${styles.h2} ${styles.sLead}`} data-tracker-start>
          {HOW.lead}
        </h2>
        <div className={styles.sChapters}>
          {HOW.steps.map((step, i) => {
            const state = CHAPTER_STATES[i];
            return (
              <article key={step.key} id={step.key} data-chapter={step.key} className={styles.sChapter} data-testid="static-chapter">
                <figure className={styles.sFigure}>
                  <Frame art={art} state={state} mode="still" aiLine={false} className={styles.sFrame} hud={i === 3 ? <Hud state={state} /> : undefined} />
                </figure>
                <div className={styles.sWords}>
                  <ChapterCopy step={step} index={i} state={state} active />
                </div>
              </article>
            );
          })}
        </div>
        <figure className={`${styles.sFigure} ${styles.sEnd}`} data-testid="static-end">
          <Frame art={art} state={CLEARED} mode="still" aiLine={false} className={styles.sFrame} />
        </figure>
      </section>
    </div>
  );
}
