import * as React from 'react';
import { M3IconName } from '../foundations/M3Icon';

export type M3ChipGroupType = 'filter' | 'suggestion' | 'assistive' | 'input';
export type M3ChipGroupLayout = 'single' | 'multiple';

export interface M3ChipGroupItem {
  label: string;
  /** Leading glyph. Ignored by types whose configuration has no leading slot. */
  icon?: M3IconName | string;
  /** Input chips only — renders the avatar configuration (radius 30, #159). */
  avatar?: boolean;
}

export interface M3ChipGroupProps {
  /** Decides the container role: filter/suggestion/assistive = `group`, input = `list`. */
  type?: M3ChipGroupType;
  /** `single` scrolls horizontally; `multiple` wraps and grows. */
  layout?: M3ChipGroupLayout;
  items?: M3ChipGroupItem[];
  /** Indices of selected chips. Ignored by `assistive` — actions have no selection (#157). */
  selected?: number[];
  /** Required in practice: the group's accessible name. */
  label?: string;
  onToggle?: (index: number) => void;
  /** Input groups only. */
  onRemove?: (index: number) => void;
  chipStyle?: 'elevated' | 'outlined';
  style?: React.CSSProperties;
}
export declare const M3ChipGroup: React.FC<M3ChipGroupProps>;
export declare const CHIP_GROUP_MEASURED: {
  frameWidth: number; singleHeight: number; multipleHeight: number;
  columnGap: number; rowGap: number; padBlock: number;
};
export default M3ChipGroup;
