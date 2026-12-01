import * as React from 'react';

export type M3YearCellState = 'enabled' | 'hovered' | 'focused' | 'pressed' | 'disabled';

export interface M3YearCellProps {
  selected?: boolean;
  /** A selected year has no disabled body in the file — 9 variants, not 10. */
  state?: M3YearCellState;
  year?: string | number;
  label?: string;
  /** Roving focus: exactly one cell in a listbox carries `tabbable`. */
  tabbable?: boolean;
  onSelect?: React.MouseEventHandler<HTMLDivElement>;
  style?: React.CSSProperties;
}
export declare const M3YearCell: React.FC<M3YearCellProps>;
/** The 9 [selected, state] pairs the .fig ships. */
export declare const YEAR_CELL_VARIANTS: Array<[boolean, M3YearCellState]>;
export declare const YEAR_MEASURED: { outerWidth: number; outerHeight: number; containerWidth: number; containerHeight: number; focusInset: number };
export default M3YearCell;
