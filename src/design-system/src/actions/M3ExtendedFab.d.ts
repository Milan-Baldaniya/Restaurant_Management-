import * as React from 'react';
import { M3IconName } from '../foundations/M3Icon';
import { M3FabColor } from './M3Fab';

export type M3ExtendedFabSize = 'small' | 'medium' | 'large';
/** Four states only — never disabled (#55). */
export type M3ExtendedFabState = 'enabled' | 'hovered' | 'focused' | 'pressed';

export interface M3ExtendedFabProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'style' | 'type' | 'color'> {
  /** Heights 56 / 80 / 96, radius 16 / 20 / 28 — measured from the .fig frame. Width is content-driven. */
  size?: M3ExtendedFabSize;
  /** The same six role pairs as `M3Fab`. */
  color?: M3FabColor;
  state?: M3ExtendedFabState;
  /** Text slot — content, not a variant axis. */
  label?: string;
  icon?: M3IconName | string;
  showIcon?: boolean;
  /** Level 1 instead of level 3. */
  lowered?: boolean;
  style?: React.CSSProperties;
}
export declare const M3ExtendedFab: React.FC<M3ExtendedFabProps>;
export declare const EXTENDED_FAB_LADDER: Record<M3ExtendedFabSize, {
  height: number; radius: string; glyph: number; padInline: number; gap: number; type: string;
}>;
export default M3ExtendedFab;
