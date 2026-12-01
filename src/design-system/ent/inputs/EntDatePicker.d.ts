import * as React from 'react';

/** Built on MUI Paper / Dialog (production: @mui/x-date-pickers). MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Date picker — docked (desktop, anchored to the field), modal (compact windows) or modal input (DESIGN.md §3.9).
 * Always paired with a typable text field; the calendar is an accelerator, never the only entry path.
 */
export interface EntDatePickerProps extends React.HTMLAttributes<HTMLDivElement> {
  open?: boolean;
  variant?: 'docked' | 'modal';
  /** Header month label, e.g. "August 2026". */
  month?: string;
  selected?: number;
  /** Weekday index the 1st falls on, 0 = Sunday. */
  firstDayOffset?: number;
  days?: number;
  today?: number;
  onSelect?: (day: number) => void;
  onClose?: () => void;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}
export declare function EntDatePicker(props: EntDatePickerProps): JSX.Element;

/** Time picker — dial form, 12 or 24 hour, with a keyboard-entry switch (DESIGN.md §3.9). */
export interface EntTimePickerProps extends React.HTMLAttributes<HTMLDivElement> {
  open?: boolean;
  hour?: number;
  minute?: number;
  period?: 'AM' | 'PM';
  format?: 12 | 24;
  onClose?: () => void;
}
export declare function EntTimePicker(props: EntTimePickerProps): JSX.Element;
