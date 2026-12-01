import * as React from 'react';
import { M3ActionState } from './M3AppBarAction';
import { M3IconName } from '../../foundations/M3Icon';

export type M3AppBarConfiguration =
  | 'small'
  | 'small-centered'
  | 'small-image'
  | 'search'
  | 'medium'
  | 'large';

export interface M3AppBarTrailingAction {
  icon: M3IconName | string;
  /** `aria-label` and tooltip — required, the actions are icon-only. */
  label: string;
}

export interface M3AppBarProps {
  configuration?: M3AppBarConfiguration;
  /** Fill change, not a shadow (ruling #39). Drive it from the scaffold's scroll listener. */
  elevation?: 'flat' | 'on-scroll';
  headline?: string;
  supportingText?: string;
  showSupportingText?: boolean;
  /** One navigation affordance, never two. `none` reserves the target box. */
  leading?: 'menu' | 'back' | 'close' | 'none';
  leadingLabel?: string;
  show1stTrailingAction?: boolean;
  show2ndTrailingAction?: boolean;
  show3rdTrailingAction?: boolean;
  /** Kit default for Configuration=Search: trailing = the 32 dp avatar in a 48 target; actions hidden. */
  showAvatar?: boolean;
  monogram?: string;
  /** Up to three; a fourth belongs in an overflow menu. */
  trailingActions?: M3AppBarTrailingAction[];
  /** Pins the visual state of every action for a spec sheet; `enabled` tracks the pointer. */
  actionState?: M3ActionState;
  /** `small-image` slot. Defaults to the kit's thumbnail block. */
  image?: React.ReactNode;
  thumbnailSrc?: string;
  searchPlaceholder?: string;
  searchState?: M3ActionState;
  onLeadingClick?: React.MouseEventHandler<HTMLButtonElement>;
  /** Landmark element. Defaults to `header` and always carries `role="banner"`. */
  component?: keyof JSX.IntrinsicElements;
  style?: React.CSSProperties;
}
export declare const M3AppBar: React.FC<M3AppBarProps>;
export default M3AppBar;
