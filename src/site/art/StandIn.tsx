import type { CSSProperties } from 'react';
import styles from './art.module.css';

// The stand-in of the public website's art slots (src/site/art): what <Plate> and <Clip> draw while the slot has no file in the manifest yet, so the
// layout, the scroll length and the page's weight are the real ones from the first build. It is a flat block in the site's neutrals, never a grey
// "image missing" icon. In development and in the hidden labs it names its slot in a small caption so nobody mistakes it for the finished page;
// in production it is the plain flat block, with no caption and no text in the DOM. `data-art-standin` is on it, so the launch QA can search the built
// pages for any that survived (a placeholder must not reach launch: docs/website/assets/art-pipeline.md).
//
// No hooks and no server-only imports: both the server component <Plate> and the client component <Clip> use it.

export interface StandInProps {
  id: string;
  kind: 'slot' | 'clip';
  /** What the picture would show; a screen reader hears it. Empty for a decorative picture. */
  alt: string;
  className?: string;
  /** Inline style, merged over the block's aspect-ratio. */
  style?: CSSProperties;
  /** True inside a hidden /lab page: the caption is drawn even in production. */
  lab?: boolean;
  /** CSS aspect-ratio of the block. The N0 pictures are all 9:16. */
  aspect?: string;
}

export function StandIn({ id, kind, alt, className, style, lab = false, aspect = '9 / 16' }: StandInProps) {
  const caption = lab || process.env.NODE_ENV !== 'production';
  const accessible = alt ? ({ role: 'img', 'aria-label': alt } as const) : ({ 'aria-hidden': true } as const);
  return (
    <span className={[styles.frame, styles.standIn, className].filter(Boolean).join(' ')} style={{ aspectRatio: aspect, ...style }} data-art-standin={id} {...accessible}>
      {caption ? (
        <span className={styles.caption} aria-hidden="true">
          {kind} {id}
        </span>
      ) : null}
    </span>
  );
}
