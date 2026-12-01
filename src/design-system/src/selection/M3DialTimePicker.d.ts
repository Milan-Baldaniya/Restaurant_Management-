import * as React from 'react';

export type M3DialFormat = '12' | '24';
export type M3DialOrientation = 'vertical' | 'horizontal';

export interface M3DialTimePickerProps {
  format?: M3DialFormat;
  orientation?: M3DialOrientation;
  hour?: string;
  minute?: string;
  /** 12-hour only — the file ships no period selector in the 24-hour bodies (#199). */
  pm?: boolean;
  /** Which field the dial edits. Exactly one is armed (#197). */
  armed?: 'hour' | 'minute';
  title?: string;
  cancelLabel?: string;
  confirmLabel?: string;
  onCancel?: React.MouseEventHandler<HTMLButtonElement>;
  onConfirm?: React.MouseEventHandler<HTMLButtonElement>;
  /** The keyboard button swaps to the INPUT time picker — a real pair of text boxes. */
  onSwitchToKeyboard?: React.MouseEventHandler<HTMLButtonElement>;
  onChange?: (next: { hour: string; minute: string; pm: boolean }) => void;
  style?: React.CSSProperties;
}
export declare const M3DialTimePicker: React.FC<M3DialTimePickerProps>;
/** The 4 [format, orientation] pairs the .fig ships. */
export declare const DIAL_VARIANTS: Array<[M3DialFormat, M3DialOrientation]>;
export declare const DIAL_MEASURED: Record<string, any>;
export default M3DialTimePicker;
