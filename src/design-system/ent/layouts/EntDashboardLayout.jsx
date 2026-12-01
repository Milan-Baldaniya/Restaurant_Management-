'use client';

import React from 'react';
import { Box } from '@mui/material';
import { EntGrid } from './EntGrid';

// DESIGN.md §1.6.3 — dense, grid-driven page shape for data-first screens. Children are EntGridItem
// elements, so the whole page re-flows 4/8/12 with the window size class.
export function EntDashboardLayout({ header, children, dense = true, sx, ...rest }) {
  return (
    <Box sx={{ paddingBlock: dense ? 4 : 6, minWidth: 0, ...sx }} {...rest}>
      {header ? <Box sx={{ paddingInline: 6, paddingBlockEnd: dense ? 4 : 6, minWidth: 0 }}>{header}</Box> : null}
      <EntGrid gutter={dense ? 16 : 24}>{children}</EntGrid>
    </Box>
  );
}
