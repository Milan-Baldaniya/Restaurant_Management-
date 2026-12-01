import * as React from 'react';
import { M3IconName } from '../foundations/M3Icon';

/** Emphasis ladder: filled > tonal > elevated / outlined > text. At most one filled per view region. */
export type M3ButtonVariant = 'filled' | 'tonal' | 'elevated' | 'outlined' | 'text';
export type M3ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type M3ButtonShape = 'round' | 'square';
export type M3ButtonState = 'enabled' | 'hovered' | 'focused' | 'pressed' | 'disabled';

export interface M3ButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'style' | 'type'> {
  variant?: M3ButtonVariant;
  /** XS/SM are 48 dp tall (#44); MD/LG/XL are content-sized (#45). LG/XL are hero sizes. */
  size?: M3ButtonSize;
  /** `round` is a pill at every size; `square` radius stops growing at LG (#47). */
  shape?: M3ButtonShape;
  /** `enabled` tracks the pointer; any other value pins the visual state for a spec sheet.
   *  Precedence never stacks: disabled > pressed > focused > hovered > enabled. */
  state?: M3ButtonState;
  /** A verb, sentence case, ≤ 20 characters, never truncated. */
  label?: string;
  showIcon?: boolean;
  icon?: M3IconName | string;
  /** The kit exposes the focus indicator as an explicit prop. */
  showFocusIndicator?: boolean;
  /** The Expressive press morph (#46). Set false on dense data surfaces — per surface class, not globally. */
  morph?: boolean;
  type?: 'button' | 'submit' | 'reset';
  style?: React.CSSProperties;
}
export declare const M3Button: React.FC<M3ButtonProps>;
export declare const BUTTON_MEASURED: { paddingBlockXs: number; paddingBlockSm: number };
export default M3Button;
