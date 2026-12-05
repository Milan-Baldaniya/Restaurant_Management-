import type { ReactNode } from 'react';
import styles from './parallax.module.css';

// The drift layer of a framed picture for the public website: <Frame><Parallax grain><Plate .../></Parallax></Frame>. A SERVER component with no script at all: the
// drift is a CSS scroll-driven animation (parallax.module.css), at most 6 % of the frame, transform only, and it is simply absent where the browser cannot do it,
// in Halka mode and under reduced motion (the picture then stays at rest, which is also where it is first drawn).
//
// It must sit inside layout.module.css `.frame` (position: relative and overflow: clip) and the frame must set `--focus` (the crop point of the picture, for
// example `50% 0%` for a portrait with its headroom at the top). The grain prop adds the one static paper-grain tile over the picture, under whatever else the frame draws.

export interface ParallaxProps {
  children: ReactNode;
  /** Draw the grain tile (public/site/grain.png) over the picture. Default false. */
  grain?: boolean;
}

export function Parallax({ children, grain = false }: ParallaxProps) {
  return (
    <>
      <div className={styles.layer}>{children}</div>
      {grain ? <span className={styles.grain} aria-hidden="true" /> : null}
    </>
  );
}
