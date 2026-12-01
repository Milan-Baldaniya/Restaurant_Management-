import * as React from 'react';

export type M3InputTimeFormat = '12' | '24';

export interface M3InputTimePickerProps {
  /** `24` is NARROWER (264 vs 328): the period selector is absent, not hidden (#199). */
  format?: M3InputTimeFormat;
  hour?: string;
  minute?: string;
  pm?: boolean;
  /** Which field reads as active. Unlike the dial (#197), BOTH are genuinely editable here. */
  armed?: 'hour' | 'minute';
  hourLabel?: string;
  minuteLabel?: string;
  title?: string;
  invalid?: boolean;
  hourSupportingText?: string;
  minuteSupportingText?: string;
  cancelLabel?: string;
  confirmLabel?: string;
  onCancel?: React.MouseEventHandler<HTMLButtonElement>;
  onConfirm?: React.MouseEventHandler<HTMLButtonElement>;
  /** The corner button swaps to the DIAL picker — the reason both components exist. */
  onSwitchToDial?: React.MouseEventHandler<HTMLButtonElement>;
  onChange?: (next: { hour: string; minute: string; pm: boolean }) => void;
  style?: React.CSSProperties;
}
export declare const M3InputTimePicker: React.FC<M3InputTimePickerProps>;
/** The 2 formats the .fig ships. */
export declare const INPUT_TIME_VARIANTS: M3InputTimeFormat[];
export declare const INPUT_TIME_MEASURED: Record<string, any>;
export default M3InputTimePicker;
