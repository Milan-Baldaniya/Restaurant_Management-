import * as React from 'react';
import Box from '@mui/material/Box';
import { EntGrid } from './EntGrid';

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

// DESIGN.md §1.6.3 — dense, grid-driven page shape for data-first screens. Children are EntGridItem
// elements, so the whole page re-flows 4/8/12 with the window size class.
export function EntDashboardLayout({ header, children, dense = true, sx, ...rest }: EntDashboardLayoutProps) {
  return (
    <Box sx={{ paddingBlock: dense ? 4 : 6, minWidth: 0, ...sx }} {...rest}>
      {header ? <Box sx={{ paddingInline: 6, paddingBlockEnd: dense ? 4 : 6, minWidth: 0 }}>{header}</Box> : null}
      <EntGrid gutter={dense ? 16 : 24}>{children}</EntGrid>
    </Box>
  );
}
