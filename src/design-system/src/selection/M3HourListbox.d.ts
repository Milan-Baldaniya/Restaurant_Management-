import * as React from 'react';

export interface M3HourListboxProps {
  values?: string[];
  selectedIndex?: number;
  label?: string;
  /** Turns a value into its spoken name. Default: `"3 o'clock"`. */
  spoken?: (value: string) => string;
  onSelect?: (value: string) => void;
  style?: React.CSSProperties;
}
export declare const M3HourListbox: React.FC<M3HourListboxProps>;
export default M3HourListbox;
