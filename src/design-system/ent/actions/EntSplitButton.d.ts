import * as React from 'react';

/** Built on MUI ButtonGroup + Menu. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Split button — one directly actionable default action plus an attached chevron opening 2-5 variants
 * ("Save", with "Save and close", "Save as draft"). The default action never opens the menu (DESIGN.md §3.4.9).
 */
export interface EntSplitAction { value: string; label: string; icon?: string }
export interface EntSplitButtonProps extends React.HTMLAttributes<HTMLDivElement> {
  actions: EntSplitAction[];
  color?: 'filled' | 'tonal' | 'elevated' | 'outlined';
  size?: 'extra-small' | 'small' | 'medium' | 'large' | 'extra-large';
  /** Accessible name of the chevron part, e.g. "More save options". */
  menuLabel?: string;
  onAction?: (value: string) => void;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}
export declare function EntSplitButton(props: EntSplitButtonProps): JSX.Element;

/** Button group — 2-5 equally weighted related buttons. Don't mix emphasis levels inside a group (DESIGN.md §3.4.2). */
export interface EntButtonGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 2 dp gap and shared inner corners instead of the standard 8 dp gap. */
  connected?: boolean;
  /** Required name for the set. */
  label: string;
}
export declare function EntButtonGroup(props: EntButtonGroupProps): JSX.Element;
