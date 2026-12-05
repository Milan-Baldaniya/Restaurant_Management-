'use client';

import * as React from 'react';
import { Jelly } from '@/site/motion/Jelly';
import {
  AI_LINE,
  EXIT_INDEX,
  OBJECT_NOTES,
  OWNER_LABEL,
  PROBLEMS_HEADING,
  PROBLEM_GROUPS,
  SERVE_HEADING,
  SERVE_LABEL,
  SERVE_LINE,
  SLOT4_CAPTION,
  SOLUTION_HEADING,
  SOLUTION_ROWS,
  TABLE_LABEL,
  TENT_LABEL,
  type ObjectId,
} from './copy';
import styles from './counter.module.css';

// The pieces of the stand-in art, shared by the live stage (CounterStage) and the static pair (StaticPair). Everything is flat CSS shapes in the
// site's neutrals on purpose: this spike is about how the scroll FEELS, the real art comes later (docs/website/design/storyboard-counter-saaf.md).
// The live stage changes `data-*` flags on these elements straight from the scroll handler (no React state per frame): data-active (copy),
// data-gone (objects), data-on (tally marks, owner blocks, the cool wall), data-lit (status blocks), data-shown (the fourth slot and its caption).

/** Which counter a plate draws: the live one (scroll drives it), the full one (before) or the cleared one (after, the tent card lit). */
export type PlateMode = 'live' | 'full' | 'cleared';

const flag = (on: boolean) => (on ? 'true' : 'false');

// ---- The five objects ------------------------------------------------------------------------------------------------------------------------

function MenuCardShape() {
  return (
    <span className={styles.menuCard}>
      <span className={styles.menuLines} />
      <span className={styles.menuPrice}>
        <span className={styles.menuStrike} />
      </span>
    </span>
  );
}

function OnionShape() {
  return (
    <span className={styles.onion}>
      <span className={styles.onionTip} />
    </span>
  );
}

function TrayShape() {
  return (
    <span className={styles.tray}>
      <span className={`${styles.glass} ${styles.glassOne}`} />
      <span className={`${styles.glass} ${styles.glassTwo}`} />
    </span>
  );
}

function SpikeShape() {
  return (
    <span className={styles.spike}>
      <span className={styles.spikeStick} />
      <span className={`${styles.slip} ${styles.slipOne}`} />
      <span className={`${styles.slip} ${styles.slipTwo}`} />
      <span className={`${styles.slip} ${styles.slipThree}`} />
      <span className={styles.spikeBase} />
    </span>
  );
}

function BellShape() {
  return (
    <span className={styles.bell}>
      <span className={styles.bellKnob} />
      <span className={styles.bellDome} />
      <span className={styles.bellBase} />
    </span>
  );
}

const SHAPES: Record<ObjectId, React.ReactNode> = {
  menuCard: <MenuCardShape />,
  redOnion: <OnionShape />,
  servingTray: <TrayShape />,
  slipSpike: <SpikeShape />,
  serviceBell: <BellShape />,
};

function CounterObject({ id, gone, labelled }: { id: ObjectId; gone: boolean; labelled: boolean }) {
  const index = EXIT_INDEX[id];
  const note = OBJECT_NOTES[index];
  return (
    <div className={styles.obj} data-testid="counter-object" data-object={id} data-exit={index} data-gone={flag(gone)}>
      <div className={styles.objShape} aria-hidden="true">
        {SHAPES[id]}
      </div>
      {labelled ? (
        <span className={styles.objLabel} lang="en" data-testid="object-label">
          {note.label}
        </span>
      ) : null}
    </div>
  );
}

// ---- The blank tent card (the hero) -----------------------------------------------------------------------------------------------------------

export interface TentHandle {
  /** Puts the blank tent card on the counter (it lands with the hero jelly) or takes it off again. */
  land: (on: boolean) => void;
}

function TentCard() {
  return (
    <div className={styles.tent} data-testid="tent-card">
      <span className={styles.tentFold} aria-hidden="true" />
      <span className={styles.tentLabel} lang="en">
        {TENT_LABEL}
      </span>
    </div>
  );
}

/**
 * The spot on the counter where the blank tent card stands. It always draws a faint outline (so the layout never moves), and on the live stage
 * the card itself is mounted when the scroll reaches the landing and arrives inside the ONE hero <Jelly>: the rise and the settling wobble are
 * played by the Jelly's own arrival, the moment it mounts. The cleared counter of the static pair shows the card without any motion.
 */
export const TentSlot = React.forwardRef<TentHandle, { mode: PlateMode }>(function TentSlot({ mode }, ref) {
  const [landed, setLanded] = React.useState(false);
  React.useImperativeHandle(ref, () => ({ land: (on: boolean) => setLanded(on) }), []);
  return (
    <div className={styles.tentCell}>
      <span className={styles.tentGhost} aria-hidden="true" />
      {mode === 'cleared' ? (
        <span className={styles.tentFill}>
          <TentCard />
        </span>
      ) : null}
      {mode === 'live' && landed ? (
        <Jelly className={styles.tentJelly} arriveNow arrive={0}>
          <TentCard />
        </Jelly>
      ) : null}
    </div>
  );
});

// ---- The counter plate -----------------------------------------------------------------------------------------------------------------------

const SHELF: readonly ObjectId[] = ['menuCard', 'redOnion', 'slipSpike', 'serviceBell'];

/** The flat counter plate: four objects on the shelf, the tray in front, the tent card's spot beside it. */
export function Plate({ mode, tentRef, labelled = true }: { mode: PlateMode; tentRef?: React.Ref<TentHandle>; labelled?: boolean }) {
  const gone = mode === 'cleared';
  return (
    <div className={styles.plate} data-mode={mode}>
      <div className={styles.shelf}>
        {SHELF.map((id) => (
          <CounterObject key={id} id={id} gone={gone} labelled={labelled} />
        ))}
      </div>
      <div className={styles.front}>
        <CounterObject id="servingTray" gone={gone} labelled={labelled} />
        <TentSlot ref={tentRef} mode={mode} />
      </div>
    </div>
  );
}

// ---- The room behind the counter -------------------------------------------------------------------------------------------------------------

// Seven soft background people (no faces). They are plain, static shapes: the room must be as full at the end as at the start, so nothing here
// is ever driven by the scroll.
const ROOM: readonly { w: number; h: number }[] = [
  { w: 40, h: 0.8 },
  { w: 34, h: 0.62 },
  { w: 44, h: 1 },
  { w: 36, h: 0.7 },
  { w: 42, h: 0.9 },
  { w: 34, h: 0.66 },
  { w: 40, h: 0.84 },
];

function OwnerBlock({ which, on }: { which: 'start' | 'end'; on: boolean }) {
  return (
    <div className={styles.owner} data-testid={`owner-${which}`} data-owner={which} data-on={flag(on)} lang="en">
      {OWNER_LABEL}
    </div>
  );
}

/** The wall behind the counter: the two "Owner (still)" blocks (start and end) and the room. */
export function Back({ mode }: { mode: PlateMode }) {
  return (
    <div className={styles.back}>
      <div className={styles.ownerSlot}>
        {mode !== 'cleared' ? <OwnerBlock which="start" on /> : null}
        {mode !== 'full' ? <OwnerBlock which="end" on={mode === 'cleared'} /> : null}
      </div>
      <div className={styles.room} aria-hidden="true" data-testid="room">
        {ROOM.map((blob, i) => (
          <span key={i} className={styles.blob} data-testid="room-blob" style={{ '--bw': `${blob.w}px`, '--bh': blob.h } as React.CSSProperties} />
        ))}
      </div>
    </div>
  );
}

/** The set is a half step cooler through the Problems: a cool layer over the warm wall that fades out at the turn (opacity only). */
export function Wall({ cool }: { cool: boolean }) {
  return <span className={styles.wallCool} data-wall data-on={flag(cool)} aria-hidden="true" />;
}

export function AiLine() {
  return (
    <p className={styles.aiLine} data-testid="ai-line">
      {AI_LINE}
    </p>
  );
}

// ---- Table 7's three calls ------------------------------------------------------------------------------------------------------------------

/**
 * The tally "1 - 2 - 3": three marks that pop in one by one (each with a `tick` haptic on a phone, the pop is its visual twin) and a fourth,
 * empty slot that never fills: after Serve the fourth call does not come, because the status is on the guest's phone.
 */
export function Tally({ on = 0, slot4 = false }: { on?: number; slot4?: boolean }) {
  return (
    <div className={styles.tally} data-testid="tally" role="group" aria-label={TABLE_LABEL}>
      <span className={styles.tallyLabel}>{TABLE_LABEL}</span>
      <div className={styles.marks}>
        {[1, 2, 3].map((n) => (
          <span key={n} className={`${styles.mark} ${styles.pop}`} data-testid="tally-mark" data-mark data-n={n} data-on={flag(n <= on)}>
            {n > 1 ? (
              <span className={styles.dash} aria-hidden="true">
                -
              </span>
            ) : null}
            <span className={styles.markBox} data-testid="tally-num">
              {n}
            </span>
          </span>
        ))}
        <span className={`${styles.mark} ${styles.pop}`} data-slot4 data-shown={flag(slot4)}>
          <span className={styles.dash} aria-hidden="true">
            -
          </span>
          <span className={styles.slotBox} data-testid="tally-slot-4" data-on="false" data-empty="true" />
        </span>
      </div>
      <p className={styles.devNote} data-testid="slot4-caption" data-slot4-note data-shown={flag(slot4)}>
        {SLOT4_CAPTION}
      </p>
    </div>
  );
}

// ---- The words ------------------------------------------------------------------------------------------------------------------------------

/** Five blank blocks (Pro): the order status on the guest's phone, lit one by one. */
export function StatusStrip({ lit = 0 }: { lit?: number }) {
  return (
    <div className={styles.statusRow}>
      <ol className={styles.status} data-testid="status-strip" aria-label="Order status, five steps">
        {[0, 1, 2, 3, 4].map((i) => (
          <li key={i} className={styles.statusBlock} data-testid="status-block" data-block data-lit={flag(i < lit)} />
        ))}
      </ol>
      <span className={styles.chip} data-plan="Pro">
        Pro
      </span>
    </div>
  );
}

/**
 * All the approved lines. On the live stage the scenes are stacked and one shows at a time (data-active, written by the scroll handler); without
 * the script, in the static tier and for reduced motion they simply flow, one after the other, so nothing is ever hidden.
 */
export function CounterCopy({ statusLit = 0 }: { statusLit?: number }) {
  return (
    <div className={styles.copy} data-testid="counter-copy" lang="hi-Latn">
      <div className={styles.phase} data-phase-block="problems" data-active="true">
        <h2 className={styles.h2}>{PROBLEMS_HEADING}</h2>
        <div className={styles.groups}>
          {PROBLEM_GROUPS.map((group, g) => (
            <section key={group.title} className={styles.group} data-group={g} data-active={flag(g === 0)}>
              <h3 className={styles.h3}>{group.title}</h3>
              <div className={styles.scenes}>
                {group.lines.map((line, i) => (
                  <p key={line} className={styles.scene} data-scene={g * group.lines.length + i} data-active={flag(g === 0 && i === 0)}>
                    {line}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>

      <div className={styles.phase} data-phase-block="solution" data-active="false">
        <h2 className={styles.h2}>{SOLUTION_HEADING}</h2>
        <ol className={styles.rows} role="list">
          {SOLUTION_ROWS.map((row, i) => (
            <li key={row.before} className={styles.row} data-row={i} data-active="false">
              <p className={styles.before}>{row.before}</p>
              <p className={styles.after}>{row.after}</p>
              <span className={styles.chip} data-plan={row.plan} data-testid="plan-chip">
                {row.plan}
              </span>
            </li>
          ))}
        </ol>
      </div>

      <div className={styles.phase} data-phase-block="serve" data-active="false">
        <h2 className={styles.h2}>{SERVE_HEADING}</h2>
        <p className={styles.serveLine}>
          <strong>{SERVE_LABEL}</strong> {SERVE_LINE}
        </p>
        <StatusStrip lit={statusLit} />
      </div>
    </div>
  );
}
