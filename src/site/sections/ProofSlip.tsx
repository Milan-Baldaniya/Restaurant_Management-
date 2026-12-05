'use client';

import * as React from 'react';
import { useHaptics } from '@/lib/useHaptics';
import { motionAllowed } from '@/site/motion/wobble';
import { DROP, SWAY, SWING_HOVER, SWING_PRESS, dropFrames, swingFrames, type Pendulum, type SlipFrame } from './proofSwing';
import styles from './proof.module.css';

// One hanging order slip of the "hum hi bana ke denge" block (Proof.tsx): the list item, the clip that pinches it to the rail, and the slip itself, which swings from that
// clip. The slip's resting angle and how far lower it hangs are plain CSS (`rotate: var(--rest)`, `--hang`), so with no script, with reduced motion and in Halka mode the
// slips are simply there, tilted, and nothing is hidden.
//
//   arrival   only when motion is allowed and the slip is still below the fold: it starts hidden above its clip (a data attribute the stylesheet reads), and when it
//             scrolls into view it falls from behind the rail, settles with a small overshoot (480 ms, `springValue`, staggered 120 ms a slip) and sways once. A shape that
//             is on screen when the page opens, or already scrolled past, does not arrive. If nothing has revealed it after 10 s it appears anyway.
//   swing     the mouse arriving swings it a little, a press or a tap swings it fully, once, 600 ms, about the clip (src/site/sections/proofSwing.ts). The haptic `tick` fires on
//             the click (never on touch-down); the swing is its visual twin. A touch that turns into a scroll cancels the swing.
//
// The slot never moves: it takes the pointer, so the mouse stays "on" the slip while the slip swings. The data attribute's value is a word that is no Material icon name:
// `npm run icons:check` reads every quoted lowercase word in a .tsx file.

const STAGGER_MS = 120;
const HOVER_COOLDOWN_MS = 350;
const REVEAL_ANYWAY_MS = 10000;

export interface ProofSlipProps {
  /** 0-based place on the rail: the stagger, the swing direction and the test id. */
  index: number;
  /** The resting angle, in degrees. */
  rest: number;
  /** How many px lower than the first slip it hangs from a laptop up (on a phone every slip has its own rail and hangs level). */
  hang: number;
  children: React.ReactNode;
}

export function ProofSlip({ index, rest, hang, children }: ProofSlipProps) {
  const itemRef = React.useRef<HTMLLIElement>(null);
  const hangRef = React.useRef<HTMLDivElement>(null);
  const running = React.useRef<{ animation: Animation; kind: 'drop' | 'swing' } | null>(null);
  const lastHover = React.useRef(Number.NEGATIVE_INFINITY);
  const { fire } = useHaptics();
  const direction: 1 | -1 = index % 2 === 0 ? 1 : -1;

  const play = React.useCallback((frames: SlipFrame[], seconds: number, kind: 'drop' | 'swing', delayMs = 0) => {
    const element = hangRef.current;
    if (!element || typeof element.animate !== 'function') return;
    running.current?.animation.cancel();
    const animation = element.animate(frames.map((frame) => ({ ...frame })), { duration: seconds * 1000, easing: 'linear', delay: delayMs, fill: 'backwards' });
    running.current = { animation, kind };
    const forget = () => {
      if (running.current?.animation === animation) running.current = null;
    };
    animation.addEventListener('finish', forget, { once: true });
    animation.addEventListener('cancel', forget, { once: true });
  }, []);

  const swing = (pendulum: Pendulum) => play(swingFrames(rest, direction, pendulum), pendulum.seconds, 'swing');
  const isWaiting = () => hangRef.current?.dataset.drop === 'waiting';

  const onPointerEnter = (event: React.PointerEvent) => {
    if (event.pointerType !== 'mouse' || !motionAllowed() || isWaiting() || running.current?.kind === 'drop') return;
    const now = performance.now();
    if (now - lastHover.current < HOVER_COOLDOWN_MS) return;
    lastHover.current = now;
    swing(SWING_HOVER);
  };
  const onPointerDown = (event: React.PointerEvent) => {
    if ((event.pointerType === 'mouse' && event.button !== 0) || !motionAllowed() || isWaiting()) return;
    swing(SWING_PRESS);
  };
  const onPointerCancel = () => running.current?.animation.cancel();
  const onClick = () => fire('tick');

  React.useEffect(() => {
    const item = itemRef.current;
    const hangElement = hangRef.current;
    if (!item || !hangElement || !motionAllowed() || typeof IntersectionObserver === 'undefined') return;
    const box = item.getBoundingClientRect();
    const onScreen = box.top < window.innerHeight * 0.92 && box.bottom > 0;
    if (onScreen || box.bottom <= 0) return;
    hangElement.dataset.drop = 'waiting';
    const reveal = () => {
      if (hangElement.dataset.drop !== 'waiting') return;
      delete hangElement.dataset.drop;
      play(dropFrames(rest, direction), DROP.seconds + SWAY.seconds, 'drop', index * STAGGER_MS);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        reveal();
      },
      { threshold: 0.2, rootMargin: '0px 0px -6% 0px' },
    );
    observer.observe(item);
    const safety = window.setTimeout(reveal, REVEAL_ANYWAY_MS);
    return () => {
      window.clearTimeout(safety);
      observer.disconnect();
      delete hangElement.dataset.drop;
    };
  }, [index, rest, direction, play]);

  return (
    <li ref={itemRef} className={styles.item} data-testid="proof-step" data-step={index + 1} style={{ '--rest': `${rest}deg`, '--hang-wide': `${hang}px` } as React.CSSProperties}>
      <span className={styles.clip} aria-hidden="true" />
      <div className={styles.slot} onPointerEnter={onPointerEnter} onPointerDown={onPointerDown} onPointerCancel={onPointerCancel} onClick={onClick}>
        <div ref={hangRef} className={styles.hang}>
          <div className={styles.slip}>{children}</div>
        </div>
      </div>
    </li>
  );
}
