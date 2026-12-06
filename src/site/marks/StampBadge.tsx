import { Fragment } from 'react';
import { COPY } from '@/site/copy/hinglish';
import styles from './stamp.module.css';

// The STAMP BADGE (the owner's "more art" round): a round paper sticker stuck on the hero portrait's top-left corner. A ring of the chapter words (the approved labels of COPY.how.steps, upper case,
// Onest 700, 14 px, separated by saffron bullets) runs around a small saffron disc that holds a table-tent card with a QR on it, all in 2 px ink on paper. Decorative:
// `aria-hidden`, no pointer events, no words of its own (the labels are the page's own).
//
// THREE SIZES, one shown at a time (stamp.module.css switches them by viewport, hero.module.css places them): the letters must stay 14 px, so a smaller badge carries fewer
// words instead of smaller letters. A phone (under 768 px) gets 88 px with SCAN, ORDER, BILL; a laptop from 1024 to 1279 px gets 112 px with four words (no KITCHEN); a tablet
// and a wide laptop get 136 px with all five. Every ring is drawn in its own viewBox of exactly its CSS size, so the type is 14 px at 1:1. The words are laid on a circle with
// `textLength` equal to the circle's length: the browser spreads the letters evenly round the whole ring whatever the font's exact widths are (the estimates below keep the
// natural width at about 85 % of the circle, so the extra is plain tracking).
//
// Motion (stamp.module.css): on load the sticker is slapped on (opacity, scale and a few degrees of turn, 480 ms on settle, once, after the portrait has arrived); the ring
// then turns a half turn while the page scrolls the first few hundred pixels (a scroll-driven animation on the page's scroll, scrubbed, no clock, no loop); the disc and the
// card inside stay upright. The static twin (Halka mode, reduced motion, no scroll-driven animations) is the badge at rest, no turn.
//
// Words are not quoted lowercase strings on purpose (`npm run icons:check` reads those as Material icon names): they come from COPY by index.

/** The words of one ring, by their place in COPY.how.steps (Scan, Order, Kitchen, Serve, Bill). */
type Picks = readonly number[];

interface Ring {
  /** The CSS size in px, and the size of the ring's own viewBox. */
  size: number;
  /** Which of the five chapter words this ring carries. */
  picks: Picks;
  /** Radius of the circle the words stand on (their baseline); the letters grow outward from it. */
  wordsR: number;
  /** Radius of the thin ink ring inside the words, or 0 for none. */
  trackR: number;
  /** Radius of the saffron disc. */
  discR: number;
  /** Scale of the table-tent mark (drawn in a 40 x 42 box). */
  markScale: number;
  /** The ring's id for its text path. */
  pathId: string;
  className: string;
}

const RINGS: readonly Ring[] = [
  { size: 88, picks: [0, 1, 4], wordsR: 26, trackR: 0, discR: 19, markScale: 0.54, pathId: 'stamp-words-a', className: styles.small },
  { size: 112, picks: [0, 1, 3, 4], wordsR: 38, trackR: 32, discR: 26, markScale: 0.73, pathId: 'stamp-words-b', className: styles.mid },
  { size: 136, picks: [0, 1, 2, 3, 4], wordsR: 50, trackR: 44, discR: 36, markScale: 1, pathId: 'stamp-words-c', className: styles.large },
];

/** The table tent in a 40 x 42 box: a card with a QR, a thin foot under it. Fills only, so it scales without thinning. */
function TentMark() {
  return (
    <>
      <path className={styles.ink} d="M2 36H38L35 42H5Z" />
      <rect className={styles.ink} x="4" y="0" width="32" height="36" rx="4" />
      <rect className={styles.paperFill} x="6.5" y="2.5" width="27" height="31" rx="2" />
      <path className={styles.ink} d="M9.5 6h7v7h-7zM23.5 6h7v7h-7zM9.5 20h7v7h-7z" />
      <path className={styles.paperFill} d="M11.2 7.7h3.6v3.6h-3.6zM25.2 7.7h3.6v3.6h-3.6zM11.2 21.7h3.6v3.6h-3.6z" />
      <path className={styles.ink} d="M19 8h3v3h-3zM19 15h3v3h-3zM25 17h3v3h-3zM19 22h3v3h-3zM25 23h3v3h-3zM12 29h3v3h-3z" />
    </>
  );
}

function StampRing({ ring }: { ring: Ring }) {
  const { size, picks, wordsR, trackR, discR, markScale, pathId, className } = ring;
  const centre = size / 2;
  const circumference = 2 * Math.PI * wordsR;
  const words = picks.map((index) => (COPY.how.steps[index]?.label ?? '').toUpperCase()).filter(Boolean);
  const markX = centre - 20 * markScale;
  const markY = centre - 21 * markScale;
  // A full circle that starts at twelve o'clock and runs clockwise, so the letters stand upright on top of it and read left to right.
  const circle = `M${centre} ${centre - wordsR}A${wordsR} ${wordsR} 0 1 1 ${centre} ${centre + wordsR}A${wordsR} ${wordsR} 0 1 1 ${centre} ${centre - wordsR}`;
  return (
    <span className={`${styles.variant} ${className}`}>
      <svg className={styles.base} viewBox={`0 0 ${size} ${size}`} focusable="false">
        <circle className={styles.sticker} cx={centre} cy={centre} r={centre} />
        <circle className={styles.rim} cx={centre} cy={centre} r={centre - 1} />
        {trackR > 0 ? <circle className={styles.track} cx={centre} cy={centre} r={trackR} /> : null}
        <circle className={styles.disc} cx={centre} cy={centre} r={discR} />
        <g transform={`translate(${markX} ${markY}) scale(${markScale})`}>
          <TentMark />
        </g>
      </svg>
      <svg className={styles.ring} viewBox={`0 0 ${size} ${size}`} focusable="false">
        <defs>
          <path id={pathId} d={circle} />
        </defs>
        <text className={styles.words}>
          <textPath href={`#${pathId}`} textLength={circumference} lengthAdjust="spacing">
            {words.map((word) => (
              <Fragment key={word}>
                <tspan>{word}</tspan>
                <tspan className={styles.dot}>{'•'}</tspan>
              </Fragment>
            ))}
          </textPath>
        </text>
      </svg>
    </span>
  );
}

export interface StampBadgeProps {
  /** The place on the page: a class from the section's own CSS module (position, z-index, offsets). */
  className?: string;
}

export function StampBadge({ className }: StampBadgeProps) {
  return (
    <span className={[styles.stamp, className].filter(Boolean).join(' ')} aria-hidden="true" data-testid="hero-stamp">
      {RINGS.map((ring) => (
        <StampRing key={ring.pathId} ring={ring} />
      ))}
    </span>
  );
}
