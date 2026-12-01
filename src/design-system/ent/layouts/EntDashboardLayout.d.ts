import * as React from 'react';

/**
 * Dashboard page shape (DESIGN.md §1.6.3) — dense, grid-driven, for data-first screens.
 * Children are EntGridItem elements; the grid re-flows 4/8/12 by window size class.
 */
export interface EntDashboardLayoutProps extends React.HTMLAttributes<HTMLDivElement> {
  header?: React.ReactNode;
  /** Dense is the enterprise default: 16 dp gutters instead of 24. */
  dense?: boolean;
  children?: React.ReactNode;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}
export declare function EntDashboardLayout(props: EntDashboardLayoutProps): JSX.Element;
