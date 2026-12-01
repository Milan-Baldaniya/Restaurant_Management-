import * as React from 'react';

/** Built on MUI Dialog. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Dialog — a decision required before continuing (DESIGN.md §3.10). Never for information the user can't act on.
 * Focus moves in on open and returns to the trigger on close; Esc dismisses; background content is inert.
 * The §3.10.4 contract — role (dialog | alertdialog), aria-modal, aria-labelledby, aria-describedby —
 * is applied to the dialog SURFACE, with ids generated per instance so two dialogs can coexist.
 *
 * Body handling: a string or number body is rendered as supporting text (body-medium,
 * on-surface-variant) and becomes the dialog's aria-describedby target. Any element body — a form, a
 * list, a picker — is rendered as plain content instead: forcing it into a paragraph would be invalid
 * DOM, and a whole form is not an accessible description. Label the controls inside it as usual.
 */
export interface EntDialogProps extends React.HTMLAttributes<HTMLDivElement> {
  open?: boolean;
  /** Optional hero icon — centres the dialog content, per the M3 icon variant. */
  icon?: string;
  title: React.ReactNode;
  /** Primary action last (end). Use text buttons. */
  actions?: React.ReactNode;
  /** Renders role="alertdialog" for destructive confirmation; the destructive action is never the default focus. */
  destructive?: boolean;
  onClose?: () => void;
  /** Extra props for the dialog surface (MUI PaperProps). The ARIA contract is set for you. */
  paperProps?: Record<string, any>;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}
export declare function EntDialog(props: EntDialogProps): JSX.Element;
