import * as React from 'react';

export type M3InputDateType = 'single' | 'range';

export interface M3InputDatePickerProps {
  type?: M3InputDateType;
  /** The 12 dp line above the headline. */
  supporting?: string;
  /** Defaults to the file's "Enter date" / "Enter dates". Labels the dialog. */
  headline?: string;
  startValue?: string;
  endValue?: string;
  startLabel?: string;
  endLabel?: string;
  /** Announced through `aria-describedby` before anything goes wrong. */
  format?: string;
  startSupportingText?: string;
  endSupportingText?: string;
  /** Sets `aria-invalid` and recolours; the supporting text must say what is wrong (#147). */
  invalid?: boolean;
  /** The file ships the Clear button hidden. */
  showClear?: boolean;
  clearLabel?: string;
  cancelLabel?: string;
  confirmLabel?: string;
  onCancel?: React.MouseEventHandler<HTMLButtonElement>;
  onConfirm?: React.MouseEventHandler<HTMLButtonElement>;
  onClear?: React.MouseEventHandler<HTMLButtonElement>;
  /** The trailing Today button swaps to the calendar picker. */
  onSwitchToCalendar?: React.MouseEventHandler<HTMLButtonElement>;
  style?: React.CSSProperties;
}
export declare const M3InputDatePicker: React.FC<M3InputDatePickerProps>;
/** The 2 types the .fig ships. */
export declare const INPUT_DATE_VARIANTS: M3InputDateType[];
export declare const INPUT_DATE_MEASURED: Record<string, any>;
export default M3InputDatePicker;
