import * as React from 'react';
import { M3ListLeading } from './M3ListItem';
import { M3RevealAction } from './M3RevealElement';

export type M3SwipeState = 'default' | 'initiate-reveal' | 'swipe-action' | 'revealed';

export interface M3ListSwipeProps {
  /** The file's `Swipe state` axis. `default` shows no rail, as in the kit. */
  state?: M3SwipeState;
  actions?: 1 | 2 | 3;
  items?: M3RevealAction[];
  headlineText?: string;
  supportingLineText?: string;
  supportingText?: boolean;
  leading?: M3ListLeading;
  /** The kit's swipable row carries trailing supporting text and a trailing icon — which is what makes
   *  the push visible once the row travels out of the clipped box (#276). */
  trailing?: 'none' | 'checkbox' | 'icon' | 'radio' | 'switch';
  trailingSupportingText?: string;
  trailingIcon?: string;
  /** Accessible name for the revealed action group. */
  actionsLabel?: string;
  node?: string;
  /** Spec sheets only — renders the focused body for that rail element. */
  pinnedFocus?: number;
  onAction?: (index: number) => void;
  style?: React.CSSProperties;
}
export declare const M3ListSwipe: React.FC<M3ListSwipeProps>;
/** The 4 [node, state] the .fig ships. */
export declare const SWIPE_VARIANTS: Array<[string, M3SwipeState]>;
export declare const SWIPE_MEASURED: {
  boxWidth: number; boxHeight: number; gap: number; rowWidth: number; railWidth: number;
};
export default M3ListSwipe;
