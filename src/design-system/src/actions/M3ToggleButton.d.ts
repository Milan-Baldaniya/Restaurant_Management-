import * as React from 'react';
import { M3ButtonSize, M3ButtonShape, M3ButtonState } from './M3Button';
import { M3IconName } from '../foundations/M3Icon';

/** Sub-run 2a ships `filled` and `tonal`; 2b adds `elevated` and `outlined` (announced, not capped). */
export type M3ToggleGeneration = 'filled' | 'tonal' | 'elevated' | 'outlined';

export interface M3ToggleButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'style' | 'type' | 'onChange'> {
  /** Measured roles: filled = surface-container → primary; tonal = secondary-container → secondary. */
  generation?: M3ToggleGeneration;
  size?: M3ButtonSize;
  /** Resting shape. Selection does NOT flip it in this kit — only the press morph changes it. */
  shape?: M3ButtonShape;
  state?: M3ButtonState;
  selected?: boolean;
  label?: string;
  showIcon?: boolean;
  icon?: M3IconName | string;
  /** The kit's separate selected glyph — the non-colour selection cue. */
  selectedIcon?: M3IconName | string;
  showFocusIndicator?: boolean;
  morph?: boolean;
  onChange?: (selected: boolean) => void;
  style?: React.CSSProperties;
}
export declare const M3ToggleButton: React.FC<M3ToggleButtonProps>;
export default M3ToggleButton;
