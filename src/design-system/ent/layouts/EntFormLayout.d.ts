import * as React from 'react';

/**
 * Form page shape — a single centred column sized in rem so browser text scaling widens the measure
 * instead of clipping it. Narrow 30rem · medium 40rem · wide 52rem.
 */
export interface EntFormLayoutProps extends React.HTMLAttributes<HTMLDivElement> {
  header?: React.ReactNode;
  /** Action row, aligned to the end of the column. */
  footer?: React.ReactNode;
  width?: 'narrow' | 'medium' | 'wide';
  children?: React.ReactNode;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}
export declare function EntFormLayout(props: EntFormLayoutProps): JSX.Element;
