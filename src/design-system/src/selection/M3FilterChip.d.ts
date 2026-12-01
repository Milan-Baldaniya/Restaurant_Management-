import * as React from 'react';
import { M3IconName } from '../foundations/M3Icon';

export type M3FilterChipStyle = 'elevated' | 'outlined';
export type M3FilterChipConfiguration = 'label-only' | 'label-leading-icon';
export type M3FilterChipState = 'enabled' | 'hovered' | 'focused' | 'pressed' | 'dragged' | 'disabled';

export interface M3FilterChipProps {
  chipStyle?: M3FilterChipStyle;
  configuration?: M3FilterChipConfiguration;
  /** `enabled` tracks the pointer; any other value pins the visual state for a spec sheet. */
  state?: M3FilterChipState;
  /** Selection replaces the leading slot with `Check` — the kit's own non-colour cue. */
  selected?: boolean;
  /** `ArrowDropDown` — the filter chip that opens a menu of options. */
  showTrailingIcon?: boolean;
  icon?: M3IconName | string;
  trailingIcon?: M3IconName | string;
  label?: string;
  /** Drops the 48 dp target box. ONLY for a chip already inside a ≥48 dp row (#68). */
  bare?: boolean;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}
export declare const M3FilterChip: React.FC<M3FilterChipProps>;
/** Widths measured in the .fig, keyed by how many glyph slots are filled. */
export declare const FILTER_CHIP_WIDTHS: { none: number; one: number; both: number };
export default M3FilterChip;
