import * as React from 'react';

/** Built on MUI Switch. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Switch — toggles a single setting immediately (DESIGN.md §3.21). If the change needs a Save, use a checkbox.
 * Label what the switch controls, not its state: "Email notifications", not "Notifications on".
 */
export interface EntSwitchProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'style'> {
  checked?: boolean;
  label?: string;
  supportingText?: string;
  /** Check/close glyph in the handle — the recommended enterprise default; survives colour-blindness checks. */
  icons?: boolean;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}
export declare function EntSwitch(props: EntSwitchProps): JSX.Element;
