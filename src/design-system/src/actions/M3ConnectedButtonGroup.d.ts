import * as React from 'react';
import { M3IconName } from '../foundations/M3Icon';
import { M3IconButtonSize, M3IconButtonState } from './M3IconButton';

export interface M3ConnectedSegment {
  icon?: M3IconName | string;
  selectedIcon?: M3IconName | string;
  label: string;
}

export interface M3ConnectedButtonGroupProps {
  type?: 'round' | 'square';
  size?: M3IconButtonSize;
  /** Segments are content, not variants (#52) — replaces the kit's
   *  `show3rdSegment`/`show4thSegment`/`show5thSegment`. Kit ceiling is 5; more warns. */
  items?: M3ConnectedSegment[];
  /** Index of the selected segment, or `null`. Selection changes the segment's SHAPE as well as its
   *  fill — unselected is the size's square radius, selected is a pill. */
  selectedIndex?: number | null;
  onSelect?: (index: number) => void;
  /** `true` makes the group a `radiogroup` with one tab stop; otherwise each segment is its own
   *  tab stop and carries `aria-pressed`. */
  singleSelect?: boolean;
  groupLabel?: string;
  state?: M3IconButtonState;
  showLabels?: boolean;
  style?: React.CSSProperties;
}
export declare const M3ConnectedButtonGroup: React.FC<M3ConnectedButtonGroupProps>;
/** 2 dp — measured identically in all ten kit bodies. Segments are NOT edge-merged (#139). */
export declare const CONNECTED_GAP: number;
export default M3ConnectedButtonGroup;
