import * as React from 'react';

/** Built on MUI Checkbox + FormControlLabel. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Checkbox — one or more independent options, or a single deferred setting applied on Save (DESIGN.md §3.7).
 * Always paired with a clickable label. Use a switch for a setting that applies instantly.
 */
export interface EntCheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'style'> {
  checked?: boolean;
  /** Parent "select all" state; renders the horizontal bar and aria-checked="mixed". */
  indeterminate?: boolean;
  /** Error styling. Never the only error cue — always add message text. */
  error?: boolean;
  label?: string;
  supportingText?: string;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}
export declare function EntCheckbox(props: EntCheckboxProps): JSX.Element;
