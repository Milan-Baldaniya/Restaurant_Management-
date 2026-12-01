import * as React from 'react';

/** Built on MUI LinearProgress / CircularProgress. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Progress indicator — determinate whenever a percentage is knowable, indeterminate only when it is not
 * (DESIGN.md §3.13.2). Linear sits at the top edge of the region it describes; circular for in-place waits.
 * Never more than one page-level indicator; prefer skeletons for content-shaped loading.
 */
export interface EntProgressProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'linear' | 'circular';
  /** 0-100. Omit for indeterminate. */
  value?: number;
  /** Describes what is loading. */
  label?: string;
  /** Circular only: 48 dp default, 24 dp inline/in-button. */
  size?: number;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}
export declare function EntProgress(props: EntProgressProps): JSX.Element;

/** M3 loading indicator — a contained, shape-morphing indeterminate indicator for short in-surface waits (§3.13.1). */
export interface EntLoadingIndicatorProps extends React.HTMLAttributes<HTMLSpanElement> {
  label?: string;
  size?: number;
}
export declare function EntLoadingIndicator(props: EntLoadingIndicatorProps): JSX.Element;
