import * as React from 'react';

/** Built on MUI Snackbar + SnackbarContent. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Snackbar — brief confirmation of a completed action, at most one action, usually Undo (DESIGN.md §3.20).
 * Name the object: "Invoice 4821 archived", never "Success!". Never for errors that need action.
 * Never stacked — queue one at a time. 4 s without an action, 6-10 s with one; the timer pauses on hover and focus.
 */
export interface EntSnackbarProps extends React.HTMLAttributes<HTMLDivElement> {
  open?: boolean;
  message: React.ReactNode;
  /** Single action label — usually "Undo". Its accessible name should include the context. */
  action?: string;
  onAction?: () => void;
  /** Optional close affordance, single-line snackbars only. */
  onClose?: () => void;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}
export declare function EntSnackbar(props: EntSnackbarProps): JSX.Element;
