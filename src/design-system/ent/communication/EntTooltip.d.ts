import * as React from 'react';

/** Built on MUI Tooltip. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Tooltip — plain for a short label on an unlabelled control; rich for a title, body and up to two actions
 * (DESIGN.md §3.25). Appears on focus as well as hover, stays while the pointer is over it, dismisses on Esc.
 * Never put essential information only in a tooltip, and never trigger on click.
 */
export interface EntTooltipProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** 60 characters or fewer, no period. For a plain tooltip this repeats the control's accessible name verbatim. */
  text: React.ReactNode;
  /** Rich tooltips only. */
  title?: string;
  /** Rich tooltips only — up to 2 text buttons. */
  actions?: React.ReactNode;
  rich?: boolean;
  placement?: 'top' | 'bottom';
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}
export declare function EntTooltip(props: EntTooltipProps): JSX.Element;
