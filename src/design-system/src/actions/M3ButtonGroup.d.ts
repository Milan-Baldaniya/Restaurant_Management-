import * as React from 'react';
import { M3IconName } from '../foundations/M3Icon';
import { M3IconButtonSize, M3IconButtonState } from './M3IconButton';

export interface M3ButtonGroupItem {
  icon?: M3IconName | string;
  /** Filled twin for the selected state; falls back to `icon`. */
  selectedIcon?: M3IconName | string;
  /** `aria-label` + tooltip for icon members; the visible text for label members. */
  label: string;
}

export interface M3ButtonGroupProps {
  /** Kit axis `type`, renamed for consistency across the family (#51). */
  type?: 'round' | 'square';
  size?: M3IconButtonSize;
  /** One emphasis for the WHOLE group — never per item. */
  color?: 'filled' | 'tonal' | 'outline';
  buttonType?: 'icon' | 'label';
  /** Members are content, not variants (#52) — this replaces the kit's
   *  `show5thButton`/`show6thButton`/`show7thButton` booleans. Kit ceiling is 7; more warns. */
  items?: M3ButtonGroupItem[];
  /** Accessible name for the group region — describe what the set does ("Text formatting"). */
  groupLabel?: string;
  state?: M3IconButtonState;
  /** Icon members are togglable; indexes currently pressed. */
  selectedIndexes?: number[];
  onToggle?: (index: number, selected: boolean) => void;
  style?: React.CSSProperties;
}
export declare const M3ButtonGroup: React.FC<M3ButtonGroupProps>;
/** Measured gutters — the gap SHRINKS as buttons grow; outer padding is half the gap at xs/sm. */
export declare const BUTTON_GROUP_GUTTER: Record<M3IconButtonSize, { gap: number; outerPad: number }>;
export default M3ButtonGroup;
