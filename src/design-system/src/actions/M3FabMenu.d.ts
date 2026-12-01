import * as React from 'react';
import { M3IconName } from '../foundations/M3Icon';

export type M3FabMenuColor = 'primary-container' | 'secondary-container' | 'tertiary-container';

export interface M3FabMenuItem {
  label: string;
  icon?: M3IconName | string;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
}

export interface M3FabMenuProps {
  /** The kit's three variants — the only real axis. */
  color?: M3FabMenuColor;
  /**
   * 3–6 segments. **This replaces the kit's six fixed slots plus visibility booleans and its
   * single-value `Segments=3` axis** (#52): the count is the array length, and a segment is data,
   * not a slot to switch on. Out-of-range lengths warn.
   */
  items?: M3FabMenuItem[];
  open?: boolean;
  icon?: M3IconName | string;
  /** `aria-label` and tooltip for the FAB itself. */
  label?: string;
  onToggle?: (next: boolean) => void;
  style?: React.CSSProperties;
}
export declare const M3FabMenu: React.FC<M3FabMenuProps>;
export declare const FAB_MENU_MEASURED: {
  segmentHeight: number; segmentPadInline: number; segmentGap: number;
  menuGap: number; stackGap: number; fabBox: number; fabGlyph: number; segmentGlyph: number;
};
export default M3FabMenu;
