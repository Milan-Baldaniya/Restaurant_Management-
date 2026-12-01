import * as React from 'react';
import { M3IconName } from '../foundations/M3Icon';

export type M3SplitSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type M3SplitColor = 'filled' | 'tonal' | 'elevated' | 'outlined';
/** The action half. No `selected` — only the menu half toggles. */
export type M3SplitLeadingState = 'enabled' | 'hovered' | 'focused' | 'pressed' | 'disabled';
/** The menu half. `selected` = menu open: chevron flips up and a resting layer stays on. */
export type M3SplitTrailingState = M3SplitLeadingState | 'selected';

export interface M3SplitButtonProps {
  /** XS/SM paint 32/40 inside a 48 dp row; MD/LG/XL are content-sized (#44/#45). */
  size?: M3SplitSize;
  /** `elevated` is shadow-separated and takes the HC hairline; `outlined` strokes with `outline` (#133). */
  color?: M3SplitColor;
  leadingState?: M3SplitLeadingState;
  trailingState?: M3SplitTrailingState;
  label?: string;
  showLeadingIcon?: boolean;
  leadingIcon?: M3IconName | string;
  /** `aria-label` for the menu half — it is icon-only. */
  menuLabel?: string;
  /** Group label; defaults to `label`. */
  groupLabel?: string;
  onLeadingClick?: React.MouseEventHandler<HTMLButtonElement>;
  onTrailingClick?: React.MouseEventHandler<HTMLButtonElement>;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}
export declare const M3SplitButton: React.FC<M3SplitButtonProps>;

/** The kit's per-size measurements — paddings, chevron size, trailing width. */
export declare const SPLIT_MEASURED: Record<M3SplitSize, {
  padBlock: number; padStart: number; padEnd: number; chevron: number; trailingW: number;
}>;

/** The nine state pairs the kit ships. Not a 5 × 6 cross-product — see the component header. */
export declare const SPLIT_STATE_PAIRS: Array<{
  leadingState: M3SplitLeadingState; trailingState: M3SplitTrailingState;
}>;

export default M3SplitButton;
