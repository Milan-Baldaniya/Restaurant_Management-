'use client';

import * as React from 'react';
import type { Plan } from '@/site/copy/hinglish';
import { Jelly } from '@/site/motion/Jelly';
import { motionAllowed } from '@/site/motion/wobble';
import { Chip } from './Chip';
import styles from './features.module.css';

// One card of the Features bento: a non-interactive <li> (nothing in it is a control) with a coloured surface and a small scene that PLAYS ONCE when 60 % of the
// card is on screen and REPLAYS when the mouse arrives, on a tap or when focus enters. The card is the jelly body (arrive by scroll, hover and press wobble, haptic
// `tick` on a tap, D4.41 J4); the jelly's slot never moves, so the hit area is static.
//
// Two small machines live here, and the stylesheets hold the other half of each.
//
// 1. The scene (featureScenes.module.css). The scene box carries `data-state`, written ONLY here and only when motion is allowed:
//   (none)  the server HTML, no script, Halka mode, reduced motion: every scene is drawn in its END state, text and all.
//   armed   the script has run and the card has not played yet: each moving part is in its START state.
//   play    the parts animate from the start state to the end state (CSS animations, `both` fill). A replay is armed -> reflow -> play, so the animations restart.
// `--lead` is a first-run delay (the card is still landing from its jelly arrival); a replay uses a short one. Halka mode is read by the CSS too, so a
// visitor who switches it on later sees the end state at once. Nothing hides text: a scene's start state is still a whole picture, and the title and
// line under it never move.
//
// 2. The colour fill (features.module.css). The `<li>` carries `data-hot`: "true" while a second colour should fill the card from its bottom edge, "false"
// otherwise. It follows (a) the mouse: on arriving, off on leaving (pointer enter and leave on the STATIC <li>, never on the wobbling body, so a squashed
// card does not flicker its own hover); (b) focus inside the card (none of its content is a control today, so this is a guard for later); (c) a tap on touch
// or pen: the first tap fills, a second tap on the same card, a tap on another card or a tap anywhere outside takes the colour back. Only one touch-filled
// card exists at a time (`touchFilled`). Without a script, in Halka mode and under reduced motion the card keeps its base colour (and where the script
// runs, the colour flips at once with no movement): the stylesheet decides, this file only writes the attribute. Both states are fully readable.

const REPLAY_GAP_MS = 900;
const FIRST_LEAD = '420ms';
const REPLAY_LEAD = '60ms';

/** The card that a finger filled, so the next tap on another card (or outside) can take it back. */
let touchFilled: (() => void) | null = null;

export interface FeatureCardProps {
  /** The scene's name: becomes `data-feature` (qr, rate, offers, tables, orders, waiter, bill, staff or language). */
  id: string;
  plan: Plan;
  title: string;
  line: string;
  /** Its place in the bento: the jelly arrival staggers by it (70 ms each, up to 5). */
  index: number;
  /** The scene (a server-rendered picture). */
  children: React.ReactNode;
}

export function FeatureCard({ id, plan, title, line, index, children }: FeatureCardProps) {
  const cardRef = React.useRef<HTMLLIElement>(null);
  const sceneRef = React.useRef<HTMLDivElement>(null);
  const played = React.useRef(false);
  const lastPlay = React.useRef(Number.NEGATIVE_INFINITY);
  const lastPointer = React.useRef('mouse');
  const byTouch = React.useRef(false);
  const [hot, setHot] = React.useState(false);

  const play = React.useCallback((first: boolean) => {
    const scene = sceneRef.current;
    if (!scene || !motionAllowed()) return;
    played.current = true;
    lastPlay.current = performance.now();
    scene.style.setProperty('--lead', first ? FIRST_LEAD : REPLAY_LEAD);
    scene.dataset.state = 'armed';
    // Reading the box flushes the start state, so the next write restarts every animation instead of being merged with the previous run.
    scene.getBoundingClientRect();
    scene.dataset.state = 'play';
  }, []);

  React.useEffect(() => {
    const card = cardRef.current;
    const scene = sceneRef.current;
    if (!card || !scene || !motionAllowed() || typeof IntersectionObserver === 'undefined') return;
    scene.dataset.state = 'armed';
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting || entry.intersectionRatio < 0.6) continue;
          observer.disconnect();
          if (!played.current) play(true);
        }
      },
      { threshold: [0.6] },
    );
    observer.observe(card);
    return () => {
      observer.disconnect();
      delete scene.dataset.state;
    };
  }, [play]);

  const release = React.useCallback(() => {
    byTouch.current = false;
    setHot(false);
  }, []);

  // A tap outside the card takes a touch-filled colour back (the next tap on another card does the same through `touchFilled`).
  React.useEffect(() => {
    if (!hot || !byTouch.current) return;
    const outside = (event: PointerEvent) => {
      if (cardRef.current && event.target instanceof Node && !cardRef.current.contains(event.target)) release();
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [hot, release]);

  React.useEffect(
    () => () => {
      if (touchFilled === release) touchFilled = null;
    },
    [release],
  );

  const tap = () => {
    if (byTouch.current) {
      if (touchFilled === release) touchFilled = null;
      release();
      return;
    }
    touchFilled?.();
    touchFilled = release;
    byTouch.current = true;
    setHot(true);
  };

  const replay = () => {
    if (performance.now() - lastPlay.current < REPLAY_GAP_MS) return;
    play(false);
  };

  return (
    <li
      ref={cardRef}
      className={`${styles.card} rise`}
      style={{ '--rise-i': index % 3 } as React.CSSProperties}
      data-testid="feature-card"
      data-feature={id}
      data-plan={plan}
      data-hot={hot ? 'true' : 'false'}
      onPointerEnter={(event) => {
        if (event.pointerType !== 'mouse') return;
        byTouch.current = false;
        setHot(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') release();
      }}
      onPointerDown={(event) => {
        lastPointer.current = event.pointerType;
      }}
      onClick={() => {
        if (lastPointer.current !== 'mouse') tap();
      }}
      onFocus={() => setHot(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setHot(false);
      }}
    >
      <Jelly haptic="tick" className={styles.jelly}>
        <div
          className={styles.surface}
          onPointerEnter={(event) => {
            if (event.pointerType === 'mouse') replay();
          }}
          onClick={replay}
          onFocus={replay}
        >
          <h3 className={`t-title ${styles.title}`}>{title}</h3>
          <div className={styles.chipBox}>
            <Chip plan={plan} />
          </div>
          <p className={`t-small ${styles.line}`}>{line}</p>
          <div ref={sceneRef} className={styles.scene} data-testid="feature-scene" aria-hidden="true">
            {children}
          </div>
        </div>
      </Jelly>
    </li>
  );
}
