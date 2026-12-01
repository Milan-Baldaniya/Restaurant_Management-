import * as React from 'react';

export type M3HourCellState = 'enabled' | 'hovered' | 'focused' | 'pressed';

export interface M3HourCellProps {
  selected?: boolean;
  /** The file ships enabled / hovered / focused only; the others render but are not counted. */
  state?: M3HourCellState;
  value?: string | number;
  /** Spoken name — "3 o'clock". A bare "03" is meaningless read out of a dial. */
  label?: string;
  /** `.Building Blocks/hour-line` — the dial hand. Content, not an axis; its 24 angles are their own set. */
  hourLine?: React.ReactNode;
  /** Roving focus: exactly one cell in a listbox carries `tabbable`. */
  tabbable?: boolean;
  onSelect?: React.MouseEventHandler<HTMLDivElement>;
  style?: React.CSSProperties;
}
export declare const M3HourCell: React.FC<M3HourCellProps>;
/** The 6 [selected, state] pairs the .fig ships. */
export declare const HOUR_CELL_VARIANTS: Array<[boolean, M3HourCellState]>;
export declare const HOUR_MEASURED: { hourTracking: string };
export default M3HourCell;
