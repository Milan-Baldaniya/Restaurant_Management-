import * as React from 'react';
import { M3IconName } from '../foundations/M3Icon';

export type M3FabSize = 'default' | 'medium' | 'large';
export type M3FabColor =
  | 'primary' | 'secondary' | 'tertiary'
  | 'primary-container' | 'secondary-container' | 'tertiary-container';
/** Four states only — a FAB is never disabled (#55). If the action is unavailable, remove the FAB. */
export type M3FabState = 'enabled' | 'hovered' | 'focused' | 'pressed';

export interface M3FabProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'style' | 'type' | 'color'> {
  /** 56 / 80 / 96 dp, radius 16 / 20 / 28 — measured from the .fig frame. */
  size?: M3FabSize;
  /** Six colours: three base roles and their containers. The old extraction's `surface` is not one
   *  of them (#136). */
  color?: M3FabColor;
  state?: M3FabState;
  icon?: M3IconName | string;
  /** `aria-label` and tooltip; falls back to the icon name. */
  label?: string;
  /** Level 1 instead of level 3 — for FABs that sit on an already-elevated surface. */
  lowered?: boolean;
  style?: React.CSSProperties;
}
export declare const M3Fab: React.FC<M3FabProps>;
export declare const FAB_LADDER: Record<M3FabSize, { box: number; radius: string; glyph: number }>;
export default M3Fab;
