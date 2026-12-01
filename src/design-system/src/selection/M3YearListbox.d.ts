import * as React from 'react';

export interface M3YearListboxProps {
  from?: number;
  to?: number;
  selected?: number;
  disabledYears?: number[];
  columns?: number;
  label?: string;
  onSelect?: (year: number) => void;
  style?: React.CSSProperties;
}
export declare const M3YearListbox: React.FC<M3YearListboxProps>;
export default M3YearListbox;
