import * as React from 'react';
import { M3IconName } from '../foundations/M3Icon';

export type M3ChipStyle = 'elevated' | 'outlined';
export type M3ChipState = 'enabled' | 'hovered' | 'focused' | 'pressed' | 'dragged' | 'disabled';

export interface M3SuggestionChipProps {
  /** Kit axis `Style`. Elevated carries a level-1 shadow; outlined a 1 dp stroke. */
  chipStyle?: M3ChipStyle;
  /** `enabled` tracks the pointer; any other value pins the visual state for a spec sheet. */
  state?: M3ChipState;
  /** Selected fills BOTH styles with secondary-container and removes the outlined stroke. */
  selected?: boolean;
  showIcon?: boolean;
  /** Adds a leading check when selected — the non-colour cue the kit omits (#153). Off by default
   *  so the kit's behaviour is the default and the deviation is the caller's decision. */
  /** Adds a leading check when selected — the non-colour cue the kit omits (#153). Applied
   *  automatically when `disabled`, where the kit's fill cue provably disappears. */
  showSelectedCheck?: boolean;
  icon?: M3IconName | string;
  label?: string;
  /** Drops the 48 dp target box. ONLY for a chip already inside a ≥48 dp row (#68). */
  bare?: boolean;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}
export declare const M3SuggestionChip: React.FC<M3SuggestionChipProps>;
export declare const CHIP_MEASURED: { height: number; iconSize: number; padBlock: number };
export default M3SuggestionChip;
