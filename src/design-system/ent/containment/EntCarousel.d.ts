import * as React from 'react';

/** Built on MUI Box scroll-snap + IconButton controls. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Carousel — a horizontally scrolling collection where items are peeked, not paginated (DESIGN.md §3.6).
 * In enterprise UI limited to media galleries and dashboards. Never for navigation or must-not-miss content.
 * Never autoplays.
 */
export interface EntCarouselProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Required name for the carousel group. */
  label: string;
  layout?: 'multi-browse' | 'uncontained' | 'hero';
  /** Fixed per instance — content never changes carousel height. */
  height?: number;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}
export declare function EntCarousel(props: EntCarouselProps): JSX.Element;
