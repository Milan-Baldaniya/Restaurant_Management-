import * as React from 'react';

/** Built on MUI Radio + FormControl / FormLabel / RadioGroup. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Radio button — exactly one option from a visible set of 2-7 mutually exclusive options (DESIGN.md §3.16).
 * Above ~7 options use a select; for on/off use a switch or checkbox.
 */
export interface EntRadioProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'style'> {
  checked?: boolean;
  error?: boolean;
  label?: string;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}
export declare function EntRadio(props: EntRadioProps): JSX.Element;

/** Radio group — renders a real fieldset + legend. The legend states what is being chosen. */
export interface EntRadioGroupProps extends React.FieldsetHTMLAttributes<HTMLFieldSetElement> {
  legend?: string;
}
export declare function EntRadioGroup(props: EntRadioGroupProps): JSX.Element;
