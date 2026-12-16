import * as React from 'react';

/** Built on MUI TextField. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Text field — filled (default for dense enterprise forms) or outlined (on surface-container backgrounds
 * and inside cards). Pick one variant per application and stay with it (DESIGN.md §3.23).
 * A persistent label is mandatory; placeholders are examples, never labels.
 * States: enabled, hovered, focused, error, disabled — there is no pressed state.
 */
export interface EntTextFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'style'> {
  variant?: 'filled' | 'outlined';
  /** Required persistent label. */
  label: string;
  /** An example of the expected value — never the only source of a format hint. */
  placeholder?: string;
  /** Format expectations, shown before the user types. */
  supportingText?: string;
  error?: boolean;
  /** Rendered in the DOM (never a tooltip); states what is wrong, then the fix. */
  errorText?: string;
  leadingIcon?: string;
  trailingIcon?: string;
  multiline?: boolean;
  rows?: number;
  /** Renders an end-aligned character counter. */
  counterMax?: number;
  /** MUI TextField slot props, merged with the field's own (e.g. `{ htmlInput: { inputMode: 'numeric' } }`). */
  slotProps?: Record<string, any>;
  /** Ref to the native input or textarea, for mobile focus and scroll coordination. */
  inputRef?: React.Ref<any>;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}
export declare function EntTextField(props: EntTextFieldProps): JSX.Element;
