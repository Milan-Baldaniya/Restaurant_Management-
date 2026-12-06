import type { ReactNode } from 'react';
import styles from './scribble.module.css';

// The SCRIBBLE (the owner's "more art" round): a hand-drawn saffron underline for the one phrase of a line that carries its message. One pen, two strokes: a long wobbly line left to right, then a
// quick shorter swoosh back under it. It is a sibling of the words inside an inline-block wrapper (`position: relative`), NOT inside a `Words` mask (that clips with
// `overflow: clip` and would cut the stroke): the wrapper keeps the words on one line, the SVG hangs under them.
//
//   <p className="t-lead">Yeh delivery app <Scribble>nahi hai</Scribble></p>
//
// The words stay real text in the page (the SVG has none and is `aria-hidden`), so a reader, a search engine and a visitor with no script get the plain sentence.
//
// Motion (scribble.module.css): the path has `pathLength="1"` and is drawn on by its `stroke-dashoffset` as the line scrolls into view, scrubbed by the scroll through a named
// view timeline on the wrapper (an SVG child has no box of its own to measure). The static twin is the fully drawn line: that is the path's own resting state, so Halka mode,
// reduced motion and a browser without scroll-driven animations show it at once and nothing is ever hidden without a script.

/** 80 x 16 units: stretched to the wrapper's width, 1 unit tall = 1 px. Two strokes made with one pen. */
const PATH = 'M2.4 6C11 3 21 9 33.6 5.5S56 3.5 76 5.2C79 5.6 80 8.4 75 9C59 11 38 9 17.6 13';

export interface ScribbleProps {
  /** The words to underline (real text). */
  children: ReactNode;
  className?: string;
}

export function Scribble({ children, className }: ScribbleProps) {
  return (
    <span className={[styles.mark, className].filter(Boolean).join(' ')} data-testid="scribble">
      {children}
      <svg className={styles.line} viewBox="0 0 80 16" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path d={PATH} pathLength={1} />
      </svg>
    </span>
  );
}
