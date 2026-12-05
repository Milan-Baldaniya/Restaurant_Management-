import * as React from 'react';
import { CHAPTERS, TRACKER_LABEL } from './chapters';
import type { NodeState } from './useTracker';
import styles from './shell.module.css';

// The order tracker (design-system-site.md section 5): Scan, Order, Kitchen, Serve, Bill. An <ol> of five <a href="#scan"> links in a <nav> named by
// the approved S4 lead. Two instances are rendered (the bar's `rail` from 768 px, the phone's `dock` below it) and the stylesheet shows one, so
// the DOM order is the visual order on every screen and nothing is duplicated for assistive technology (the hidden one is display:none).
//
// The meaning never depends on a CSS feature or on colour (D4.21):
//   todo     an outlined node with its numeral                         done     an ink node with a check icon
//   current  a saffron node inside the ink ring, the numeral in 800, the label underlined, `aria-current="step"`
// The numerals and the check are aria-hidden: the link text (the chapter word) is the accessible name. No live region: nothing is announced while
// scrolling.

export type TrackerVariant = 'rail' | 'dock';

export interface TrackerProps {
  variant: TrackerVariant;
  states: readonly NodeState[];
  /** The tracker is on screen (S4 reached). Hidden, it is visibility:hidden, so it is out of the tab order and the accessibility tree. */
  shown: boolean;
  /** The discrete fill 0 to 1, written to `--p`. */
  progress: number;
  /** A link was used: an anchor jump begins (the chapters it passes get no tick). */
  onJump: () => void;
}

function Check() {
  return (
    <svg className={styles.check} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M5.5 12.5l4.5 4.5 8.5-9.5" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Tracker({ variant, states, shown, progress, onJump }: TrackerProps) {
  return (
    <nav
      className={[styles.tracker, styles.presence, variant === 'dock' ? styles.dock : styles.rail].join(' ')}
      aria-label={TRACKER_LABEL}
      data-shown={shown ? 'true' : 'false'}
      data-testid={`tracker-${variant}`}
      style={{ '--p': progress } as React.CSSProperties}
    >
      <div className={styles.trackerInner}>
        <span className={styles.track} aria-hidden="true">
          <span className={styles.fill} />
        </span>
        <ol className={styles.steps} role="list">
          {CHAPTERS.map((step, i) => {
            const state = states[i] ?? 'todo';
            return (
              <li key={step.key} className={styles.step}>
                <a
                  href={`#${step.key}`}
                  className={styles.stepLink}
                  data-state={state}
                  aria-current={state === 'current' ? 'step' : undefined}
                  data-testid={`tracker-${variant}-${step.key}`}
                  onClick={onJump}
                >
                  <span className={styles.node} aria-hidden="true">
                    {state === 'done' ? <Check /> : i + 1}
                  </span>
                  <span className={styles.label}>{step.label}</span>
                </a>
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
