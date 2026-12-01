import * as React from 'react';

export type M3DockedView = 'day' | 'month' | 'year';

export interface M3DockedDatePickerProps {
  view?: M3DockedView;
  month?: string;
  year?: string | number;
  value?: string;
  fieldLabel?: string;
  format?: string;
  /** How many years the year list offers. */
  years?: number;
  /** The file ships the Clear button hidden. */
  showClear?: boolean;
  clearLabel?: string;
  cancelLabel?: string;
  confirmLabel?: string;
  onCancel?: React.MouseEventHandler<HTMLButtonElement>;
  onConfirm?: React.MouseEventHandler<HTMLButtonElement>;
  onClear?: React.MouseEventHandler<HTMLButtonElement>;
  /** `(view, chosen?)` — the menu buttons and list rows both drive it. */
  onViewChange?: (view: M3DockedView, chosen?: string) => void;
  style?: React.CSSProperties;
}
export declare const M3DockedDatePicker: React.FC<M3DockedDatePickerProps>;
/** The 3 types the .fig ships. */
export declare const DOCKED_VARIANTS: M3DockedView[];
export declare const DOCKED_MEASURED: Record<string, any>;
export default M3DockedDatePicker;
