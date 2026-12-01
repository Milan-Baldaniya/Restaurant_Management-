import * as React from 'react';
import { M3IconName } from '../foundations/M3Icon';

/** All four kit generations (3a filled + standard, 3b outlined + tonal). */
export type M3IconButtonGeneration = 'filled' | 'standard' | 'outlined' | 'tonal';
export type M3IconButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type M3IconButtonWidth = 'narrow' | 'default' | 'wide';
export type M3IconButtonState = 'enabled' | 'hovered' | 'focused' | 'pressed' | 'disabled';

export interface M3IconButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'style' | 'type'> {
  generation?: M3IconButtonGeneration;
  size?: M3IconButtonSize;
  /** Kit axis `type`, renamed to match every other button leaf (#51). */
  shape?: 'round' | 'square';
  /** Unique to icon buttons (#34.7). Changes the visual container's width only — the 48 dp target
   *  box is unaffected. `narrow` for dense rows, `wide` for a standalone affordance. */
  width?: M3IconButtonWidth;
  state?: M3IconButtonState;
  /** ANY glyph in the kit's 412-icon set — a real slot, not a fixed picture. The default is only a
   *  default. Load `m3-icon-paths.full.js` (or call `registerM3Icons`) to resolve the whole set;
   *  the glyph inherits the button's ink colour via `currentColor`. */
  icon?: M3IconName | string;
  /** MANDATORY in practice — becomes `aria-label` AND the tooltip, which must use the same words.
   *  Falls back to the icon name so an unlabelled button is never silently unnamed. */
  label?: string;
  showFocusIndicator?: boolean;
  /** The Expressive press morph (#46): 8/8/12/16/16, shared by both shapes. */
  morph?: boolean;
  type?: 'button' | 'submit' | 'reset';
  style?: React.CSSProperties;
}
export declare const M3IconButton: React.FC<M3IconButtonProps>;
export declare const ICON_BUTTON_LADDER: Record<M3IconButtonSize, {
  box: number; h: number; glyph: number;
  w: Record<M3IconButtonWidth, number>;
  square: number; pressed: number;
  /** Outlined stroke width — 1 px xs–md, 2 px lg–xl (measured). */
  stroke: number;
}>;
export default M3IconButton;
