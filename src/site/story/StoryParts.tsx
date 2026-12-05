'use client';

import * as React from 'react';
import type { HowStep, Plan } from '@/site/copy/hinglish';
import { Jelly } from '@/site/motion/Jelly';
import {
  AB_LABEL,
  AI_LINE,
  CHAPTER_PLAN,
  CUTINS,
  HOW,
  MACRO_ANCHOR,
  OBJECTS,
  PEHLE_LABEL,
  PROBLEMS,
  SLOT4_CAPTION,
  SOLUTION,
  TABLE_LABEL,
  type ArtMap,
  type ObjectId,
  type ObjectSpec,
} from './data';
import type { StoryState, ViewId } from './timeline';
import styles from './story.module.css';

// The pieces of the story stage, shared by the live stage (LiveStage: the scroll flips `data-*` flags on these elements, no React state per frame) and the
// static sequence (StaticStory: the same pieces drawn once, in the state of one beat). The flags a script writes are: data-active (copy blocks), data-on
// and data-gone (patches on the counter, tally marks, cut-in pictures, the glow, the grade), data-state and data-lit (status blocks), data-shown (the
// fourth slot and its caption). The first render writes them from `state`; React never touches them again, so the scroll's writes stay.

const flag = (on: boolean): 'true' | 'false' => (on ? 'true' : 'false');
const cssVars = (vars: Record<string, string | number>) => vars as React.CSSProperties;

// ---- Chip ------------------------------------------------------------------------------------------------------------------------------------

/** The Free / Pro chip (D4 7.2): a word in a ring, never colour alone. */
export function Chip({ plan }: { plan: Plan }) {
  return (
    <span className={`t-chip ${styles.chip}`} data-plan={plan} data-testid="plan-chip">
      {plan}
    </span>
  );
}

// ---- The counter, drawn when the art is not there yet -------------------------------------------------------------------------------------------

// Flat shapes in the site's neutrals, placed by the same percentages as the real patches. They are what a visitor sees before the owner's plates exist
// (a slot without a file in the art manifest), and they keep the whole stage working. The English labels are dev notes, never launch copy.

const ROOM: readonly { x: number; w: number; h: number }[] = [
  { x: 6, w: 9, h: 11 },
  { x: 19, w: 8, h: 8 },
  { x: 31, w: 10, h: 13 },
  { x: 47, w: 9, h: 9 },
  { x: 60, w: 9, h: 12 },
  { x: 75, w: 8, h: 8 },
  { x: 87, w: 9, h: 11 },
];

/** The dev labels of the stand-ins are drawn in development and under ?dev=1 only (the art pipeline's own rule); a stand-in that survives to production is a flat block. */
const DEV_LABELS = process.env.NODE_ENV !== 'production';

function StandInBase() {
  return (
    <div className={styles.sBase} aria-hidden="true" data-testid="stand-in-base" data-art-standin="base">
      <span className={styles.sWall} />
      <span className={styles.sRoom} data-testid="room">
        {ROOM.map((blob) => (
          <span key={blob.x} className={styles.sBlob} data-testid="room-blob" style={cssVars({ '--bx': blob.x, '--bw': blob.w, '--bh': blob.h })} />
        ))}
      </span>
      <span className={styles.sSlab} />
      <span className={styles.sTable} />
    </div>
  );
}

function StandInObject({ id }: { id: ObjectId }) {
  switch (id) {
    case 'menuCard':
      return (
        <span className={styles.sMenu} aria-hidden="true">
          <span className={styles.sMenuLine} />
          <span className={`${styles.sMenuLine} ${styles.sMenuLineShort}`} />
          <span className={styles.sMenuPrice}>
            <span className={styles.sStrike} />
          </span>
        </span>
      );
    case 'redOnion':
      return (
        <span className={styles.sOnion} aria-hidden="true">
          <span className={styles.sOnionTip} />
        </span>
      );
    case 'servingTray':
      return (
        <span className={styles.sTray} aria-hidden="true">
          <span className={`${styles.sGlass} ${styles.sGlassOne}`} />
          <span className={`${styles.sGlass} ${styles.sGlassTwo}`} />
          <span className={`${styles.sGlass} ${styles.sGlassThree}`} />
        </span>
      );
    case 'slipSpike':
      return (
        <span className={styles.sSpike} aria-hidden="true">
          <span className={styles.sStick} />
          <span className={`${styles.sSlip} ${styles.sSlipOne}`} />
          <span className={`${styles.sSlip} ${styles.sSlipTwo}`} />
          <span className={`${styles.sSlip} ${styles.sSlipThree}`} />
          <span className={styles.sSpikeBase} />
        </span>
      );
    case 'serviceBell':
      return (
        <span className={styles.sBell} aria-hidden="true">
          <span className={styles.sKnob} />
          <span className={styles.sDome} />
          <span className={styles.sBellBase} />
        </span>
      );
    case 'phone':
      return (
        <span className={styles.sPhone} aria-hidden="true">
          <span className={styles.sScreen} />
        </span>
      );
    case 'tentCard':
      return <span className={styles.sTent} aria-hidden="true" />;
  }
}

/** A full-stage picture drawn flat: in development the label says which still goes here. `data-art-standin` is for the launch QA, as in src/site/art. */
function StandInBlock({ id, label, labelled, lit = false }: { id: string; label: string; labelled: boolean; lit?: boolean }) {
  return (
    <div className={styles.sBlock} data-lit={flag(lit)} data-art-standin={id} aria-hidden="true">
      {labelled ? (
        <span className={styles.sBlockLabel} lang="en">
          {label}
        </span>
      ) : null}
    </div>
  );
}

// ---- The picture window ----------------------------------------------------------------------------------------------------------------------------

function Patch({ spec, index, art, on, gone }: { spec: ObjectSpec; index: number; art: ArtMap; on: boolean; gone: boolean }) {
  const picture = art[spec.art];
  const { region: r, crop: c } = spec;
  const testId = spec.problem ? 'counter-object' : spec.id === 'phone' ? 'phone-patch' : 'tent-patch';
  return (
    <div
      className={styles.patch}
      data-patch={index}
      data-object={spec.problem ? spec.id : undefined}
      data-exit={spec.problem ? index : undefined}
      data-late={spec.late ? 'true' : undefined}
      data-art-standin={picture ? undefined : spec.art}
      data-testid={testId}
      data-on={flag(on)}
      data-gone={flag(gone)}
      style={{
        ...cssVars({ '--x': r.x, '--y': r.y, '--w': r.w, '--h': r.h, '--cx': c.x, '--cy': c.y, '--cw': c.w, '--ch': c.h, '--f': spec.feather, '--exit': spec.exit, '--enter': spec.enter }),
        ...(spec.clip ? { clipPath: spec.clip } : null),
      }}
    >
      {picture ? <div className={styles.patchInner}>{picture}</div> : <StandInObject id={spec.id} />}
    </div>
  );
}

function CutIn({ id, art, on, labelled }: { id: Exclude<ViewId, 'plate' | 'macro'>; art: ArtMap; on: boolean; labelled: boolean }) {
  const spec = CUTINS[id];
  const picture = art[spec.art];
  return (
    <div className={styles.cutin} data-view={id} data-on={flag(on)} style={cssVars({ '--anchor': spec.anchor })}>
      <div className={styles.box}>{picture ?? <StandInBlock id={spec.art} label={spec.label} labelled={labelled} />}</div>
    </div>
  );
}

/** The blank tent card (a12) landing, and its glow (a13) crossfading over it: the one hero object. `data-landing` is what the hero jelly plays on. */
function Macro({ art, on, glow, labelled }: { art: ArtMap; on: boolean; glow: boolean; labelled: boolean }) {
  return (
    <div className={styles.cutin} data-view="macro" data-on={flag(on)} data-testid="tent-card" style={cssVars({ '--anchor': MACRO_ANCHOR })}>
      <div className={styles.landing} data-landing>
        <div className={`${styles.box} ${styles.big}`}>{art.tentBlank ?? <StandInBlock id="tentBlank" label="Tent card (blank) (a12)" labelled={labelled} />}</div>
        <div className={styles.glowLayer} data-glow data-on={flag(glow)}>
          <div className={`${styles.box} ${styles.big}`}>{art.tentGlow ?? <StandInBlock id="tentGlow" label="Tent card (glowing) (a13)" labelled={labelled} lit />}</div>
        </div>
      </div>
    </div>
  );
}

export interface FrameProps {
  art: ArtMap;
  state: StoryState;
  /** `live`: every layer is drawn and the scroll flips their flags. `still`: only what `state` shows is drawn (the static sequence). */
  mode: 'live' | 'still';
  /** Laid over the picture at the top left (the tally). */
  hud?: React.ReactNode;
  /** The persistent AI line, bottom left. */
  aiLine?: boolean;
  /** Name the stand-ins (?dev=1), also in production; in development they are always named. */
  labels?: boolean;
  testId?: string;
  className?: string;
}

/**
 * The picture window: the empty counter plate with the props patched on, and the full-stage pictures (the owner's face, the arm, the tent card macro)
 * that cut in over it. The window shows part of a 9:16 picture (cover, anchored), so everything inside is placed in percent of the picture.
 */
export function Frame({ art, state, mode, hud, aiLine = true, labels = false, testId, className }: FrameProps) {
  const labelled = labels || DEV_LABELS;
  const still = mode === 'still';
  const showPlate = !still || state.view === 'plate';
  return (
    <div className={[styles.frame, className].filter(Boolean).join(' ')} data-testid={testId} data-showing={state.view}>
      {showPlate ? (
        <div className={`${styles.box} ${styles.plateBox}`} style={cssVars({ '--anchor': 1 })} data-testid="plate-box">
          <div className={styles.baseLayer}>{art.base ?? <StandInBase />}</div>
          {OBJECTS.map((spec, index) => {
            const on = (state.on & (1 << index)) !== 0;
            const gone = (state.gone & (1 << index)) !== 0;
            if (still && (!on || gone)) return null;
            return <Patch key={spec.id} spec={spec} index={index} art={art} on={on} gone={gone} />;
          })}
          <div className={styles.grade} data-wall data-on={flag(state.cool)} aria-hidden="true" />
        </div>
      ) : null}
      {(Object.keys(CUTINS) as (keyof typeof CUTINS)[]).map((id) => (still && state.view !== id ? null : <CutIn key={id} id={id} art={art} on={state.view === id} labelled={labelled} />))}
      {!still || state.view === 'macro' ? <Macro art={art} on={state.view === 'macro'} glow={state.glow} labelled={labelled} /> : null}
      {hud}
      {aiLine ? (
        <p className={`t-small ${styles.aiLine}`} data-testid="ai-line">
          {AI_LINE}
        </p>
      ) : null}
    </div>
  );
}

// ---- Table 7's three calls ------------------------------------------------------------------------------------------------------------------

/**
 * The tally "1 - 2 - 3" (D4 7.4): three marks that arrive one by one (each with a `tick` on a phone: the numeral arriving is its visual twin) and a
 * fourth, empty slot that never fills. After Serve the slot is shown, dashed and empty, and the chapter says why. aria-hidden: the approved sentence
 * beside it, "Table 7 teesri baar waiter ko bula raha hai.", already says it.
 */
export function Tally({ on = 0, slot4 = false }: { on?: number; slot4?: boolean }) {
  return (
    <div className={styles.tally} data-testid="tally" aria-hidden="true">
      <span className={`t-small ${styles.tallyLabel}`}>{TABLE_LABEL}</span>
      <span className={styles.marks}>
        {[1, 2, 3].map((n) => (
          <span key={n} className={`${styles.mark} ${styles.pop}`} data-testid="tally-mark" data-mark data-n={n} data-on={flag(n <= on)}>
            {n > 1 ? <span className={styles.dash}>-</span> : null}
            <span className={styles.num} data-testid="tally-num">
              {n}
            </span>
          </span>
        ))}
        <span className={`${styles.mark} ${styles.pop}`} data-slot4 data-shown={flag(slot4)}>
          <span className={styles.dash}>-</span>
          <span className={styles.slotBox} data-testid="tally-slot-4" data-on="false" data-empty="true" />
        </span>
      </span>
    </div>
  );
}

/** The caption of the empty fourth slot (NEW): the payoff line of the story, a paper pill under the tally. It appears with the slot. */
function SlotCaption({ shown }: { shown: boolean }) {
  return (
    <p className={`t-small ${styles.slot4Note}`} data-testid="slot4-caption" data-slot4-note data-shown={flag(shown)}>
      {SLOT4_CAPTION}
    </p>
  );
}

/** The tally and, once the fourth slot is on show, its caption, laid over the picture at the top left; it appears with the first call. */
export function Hud({ state }: { state: StoryState }) {
  return (
    <div className={styles.hud} data-hud data-on={flag(state.tally > 0)}>
      <Tally on={state.tally} slot4={state.slot4} />
      <SlotCaption shown={state.slot4} />
    </div>
  );
}

// ---- The status stepper ----------------------------------------------------------------------------------------------------------------------

/** Five numbered blocks (D4 7.5): todo = an outline, current = saffron inside the ring, done = ink with a check. `aria-hidden`: it illustrates the Serve sentence. */
export function StatusStrip({ status = 0 }: { status?: number }) {
  return (
    <ol className={styles.stepper} data-testid="status-strip" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <li key={i} className={styles.block} data-testid="status-block" data-block data-lit={flag(i < status)} data-state={i < status - 1 ? 'done' : i === status - 1 ? 'current' : 'todo'}>
          <span className={styles.blockNum}>{i + 1}</span>
          <svg className={styles.blockCheck} viewBox="0 0 24 24" focusable="false">
            <path d="M5.5 12.5l4.5 4.5 8.5-9.5" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </li>
      ))}
    </ol>
  );
}

// ---- The words -------------------------------------------------------------------------------------------------------------------------------

export function ProblemsCopy({ state }: { state: StoryState }) {
  return (
    <div className={styles.phase} data-phase-block data-active={flag(state.phase === 0)}>
      <h2 className={`t-headline ${styles.h2}`}>{PROBLEMS.headline}</h2>
      <div className={styles.groups}>
        {PROBLEMS.cards.map((card, g) => (
          <div key={card.title} className={styles.group} data-group={g} data-active={flag(state.group === g)}>
            <h3 className={`t-title ${styles.h3}`}>{card.title}</h3>
            <div className={styles.scenes}>
              {card.scenes.map((line, i) => (
                <p key={line} className={`t-body ${styles.scene}`} data-scene={g * card.scenes.length + i} data-active={flag(state.scene === g * card.scenes.length + i)}>
                  {line}
                </p>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** The arrow on the seam of a card: 20 px, ink, no glyph (neither face has an arrow). */
function SeamArrow() {
  return (
    <svg className={styles.arrow} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function SolutionCopy({ state }: { state: StoryState }) {
  return (
    <div className={styles.phase} data-phase-block data-active={flag(state.phase === 1)}>
      <h2 className={`t-headline ${styles.h2}`}>
        <span>{SOLUTION.headline[0]}</span> <span className={styles.heavy}>{SOLUTION.headline[1]}</span>
      </h2>
      <ol className={styles.rows} role="list">
        {SOLUTION.rows.map((row, i) => (
          <li key={row.before} className={styles.row} data-row={i} data-active={flag(state.row === i)}>
            <Jelly haptic="tick" className={styles.cardSlot}>
              <div className={styles.card} data-card-body>
                <div className={styles.pehle}>
                  <span className={`t-small ${styles.label} ${styles.pehleLabel}`}>{PEHLE_LABEL}</span>
                  <p className={`t-body ${styles.pehleLine}`}>{row.before}</p>
                </div>
                <div className={styles.ab}>
                  <SeamArrow />
                  <div className={styles.abHead}>
                    <span className={`t-small ${styles.label}`}>{AB_LABEL}</span>
                    <Chip plan={row.plan} />
                  </div>
                  <p className={`t-lead ${styles.abLine}`}>{row.after}</p>
                </div>
              </div>
            </Jelly>
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * One chapter of S4: the chapter word (h3, its period kept as approved), its Free or Pro chip, the approved line. Serve also carries the status strip in
 * its head row (the caption of the empty fourth slot is laid over the picture: see `Hud`). On the live stage the five are stacked and one shows at a
 * time; in the static sequence each sits beside its own picture.
 */
export function ChapterCopy({ step, index, state, active }: { step: HowStep; index: number; state: StoryState; active?: boolean }) {
  return (
    <div className={styles.chapter} data-chapter-block={index} data-active={flag(active ?? state.chapter === index)}>
      <div className={styles.chapterHead}>
        <h3 className={`t-chapter ${styles.chapterWord}`}>{step.label}.</h3>
        <Chip plan={CHAPTER_PLAN[index]} />
        {index === 3 ? <StatusStrip status={state.status} /> : null}
      </div>
      <p className={`t-lead ${styles.chapterLine}`}>{step.line}</p>
    </div>
  );
}

export function HowCopy({ state }: { state: StoryState }) {
  return (
    <div className={`${styles.phase} ${styles.how}`} data-phase-block data-active={flag(state.phase === 2)}>
      <h2 className={`t-headline ${styles.h2}`}>{HOW.lead}</h2>
      <div className={styles.chapters}>
        {HOW.steps.map((step, i) => (
          <ChapterCopy key={step.key} step={step} index={i} state={state} />
        ))}
      </div>
    </div>
  );
}
