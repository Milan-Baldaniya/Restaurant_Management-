import * as React from 'react';

export interface M3CalendarMonthProps {
  year?: number;
  /** 0-indexed, as `Date` uses. */
  month?: number;
  today?: number;
  selected?: number;
  /** Set to make the month render a range; `selected` is then the start. */
  rangeEnd?: number | null;
  onSelect?: (day: number) => void;
  style?: React.CSSProperties;
}
export declare const M3CalendarMonth: React.FC<M3CalendarMonthProps>;
export default M3CalendarMonth;
