import * as React from 'react';

export type M3BadgeSize = 'sm' | 'lg';
/** Kit default is `error`; the other three are the approved deliberate deviations (ruling #41). */
export type M3BadgeColor = 'error' | 'primary' | 'secondary' | 'tertiary';

export interface M3BadgeProps {
  /** `sm` is a dot ("something new"); `lg` carries a count. */
  size?: M3BadgeSize;
  /** The count. Capped at `max` — never clipped (ruling #40). Ignored when `label` is set. */
  count?: number | string;
  /** Overrides the capped count. Longer than 3 characters ellipsises and warns. */
  label?: string;
  /** Cap threshold; above it the badge renders `<max>+`. Default 99. */
  max?: number;
  /** Default `error` keeps the red-notification convention; rebind routine counts. */
  color?: M3BadgeColor;
  /** Default false: the badge is `aria-hidden` because the count belongs in the annotated element's
   *  accessible name. True makes it a live `status` for a standalone badge. */
  announce?: boolean;
  style?: React.CSSProperties;
}
export declare const M3Badge: React.FC<M3BadgeProps>;
/** Same capping the badge applies — use it to build the parent's `aria-label`. */
export declare function capCount(count: number | string, max?: number): string;
export declare const BADGE_MEASURED: { maxWidth: number; labelTracking: string };
export default M3Badge;
