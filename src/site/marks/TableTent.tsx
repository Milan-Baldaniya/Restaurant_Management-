import { COPY } from '@/site/copy/hinglish';
import styles from './tent.module.css';

// The TABLE TENT (the owner's "more art" round): the product's own object, drawn in code in the site's ink-and-paper hand (a code-made QR and a card, never an illustration of anything organic):
// a paper card with a QR on it and a saffron strip that says SCAN (the approved first chapter word, COPY.how.steps), standing on a thin ink foot. It is pinned to the
// top-right corner of the Free plan's card (Plans.tsx), because the table QR is what Free is. It is 64 x 74 px at every width and its type is 14 px at 1:1 (the SVG's
// viewBox is its CSS size).
//
// Motion (tent.module.css): it STANDS UP as it scrolls into view. The card starts lying nearly flat (turned 82 degrees about its bottom edge, seen in perspective, so it is a
// thin sliver) and, scrubbed by the scroll through a named view timeline, folds up to its resting lean of 12 degrees. The static twin is the resting pose (standing, leaning
// back a little): Halka mode, reduced motion and a browser without scroll-driven animations show it at once, nothing waits for a script.
//
// Decorative: `aria-hidden`, no pointer events. The place (position, offsets) is the section's: a class passed in. Server component, no hooks.

/** A QR finder square (a ring around a block) as one even-odd path, 9 x 9 at (x, y). */
const finder = (x: number, y: number) => `M${x} ${y}h9v9h-9zM${x + 2} ${y + 2}v5h5v-5zM${x + 3} ${y + 3}h3v3h-3z`;

// The two top finders and the bottom-left one, then the data modules (3 x 3) in the gaps and in the empty bottom-right corner.
const FINDERS = [finder(14, 9), finder(41, 9), finder(14, 30)].join('');
const MODULES = [
  [26, 9], [31, 12], [14, 21], [20, 24], [26, 20], [32, 23], [38, 20], [26, 33], [33, 36], [36, 30], [41, 31], [46, 34], [41, 36],
]
  .map(([x, y]) => `M${x} ${y}h3v3h-3z`)
  .join('');

export interface TableTentProps {
  /** The place on the page: a class from the section's own CSS module (position, offsets, z-index). */
  className?: string;
}

export function TableTent({ className }: TableTentProps) {
  const label = (COPY.how.steps[0]?.label ?? '').toUpperCase();
  return (
    <span className={[styles.tent, className].filter(Boolean).join(' ')} aria-hidden="true" data-testid="plans-tent">
      <span className={styles.panel}>
        <svg className={styles.art} viewBox="0 0 64 74" focusable="false">
          <path className={styles.foot} d="M7 62H57L53 72H11Z" />
          <rect className={styles.card} x="2" y="2" width="60" height="60" rx="6" />
          <path className={styles.strip} d="M3 45H61V56A5 5 0 0 1 56 61H8A5 5 0 0 1 3 56Z" />
          <path className={styles.rule} d="M3 45H61" />
          <path className={styles.qr} d={FINDERS} fillRule="evenodd" />
          <path className={styles.qr} d={MODULES} />
          <text className={styles.label} x="32" y="57.5" textAnchor="middle">
            {label}
          </text>
        </svg>
      </span>
    </span>
  );
}
