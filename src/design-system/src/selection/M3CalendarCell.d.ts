import * as React from 'react';

/** The file's six types. `null` is a padding cell — present for row integrity, never focusable. */
export type M3CalendarCellType = 'default' | 'today' | 'selected' | 'selected-middle' | 'prev-next' | 'null';
export type M3CalendarCellState = 'enabled' | 'hovered' | 'focused' | 'pressed' | 'disabled';

export interface M3CalendarCellProps {
  type?: M3CalendarCellType;
  /** `enabled` tracks the pointer; any other value pins the state for a spec sheet. */
  state?: M3CalendarCellState;
  date?: string | number;
  /** Full accessible name, e.g. "15 August 2026". A bare day number is unusable read out of a grid. */
  label?: string;
  /** Range band. Content, not an axis — the file models it as `propVisible` on the Selected type. */
  range?: 'none' | 'start' | 'middle' | 'end';
  /** Roving focus: exactly one cell in a grid carries `tabbable`. */
  tabbable?: boolean;
  onSelect?: React.MouseEventHandler<HTMLButtonElement>;
  style?: React.CSSProperties;
}
export declare const M3CalendarCell: React.FC<M3CalendarCellProps>;
/** The 22 [type, state] pairs the .fig ships — not a 6 × 6 cross-product. */
export declare const CALENDAR_CELL_VARIANTS: Array<[M3CalendarCellType, M3CalendarCellState]>;
export declare const CALENDAR_MEASURED: { dateTracking: string; todayRing: number; focusInset: number };
export default M3CalendarCell;
