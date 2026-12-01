'use client';

import React from 'react';
import { Box, useMediaQuery, useTheme } from '@mui/material';

// DESIGN.md §1.6 — the M3 responsive layout grid. Columns, margins and gutters are a function of the
// window size class, and the size class comes from the theme's M3 breakpoints — never a literal px.
// Logical properties throughout, so the grid mirrors under dir="rtl" with no extra work.
const GRID = {
  compact:  { columns: 4,  margin: 16, gutter: 16 },
  medium:   { columns: 8,  margin: 24, gutter: 24 },
  expanded: { columns: 12, margin: 24, gutter: 24 },
  large:    { columns: 12, margin: 24, gutter: 24 },
  xlarge:   { columns: 12, margin: 24, gutter: 24 },
};

/** The current M3 window size class. Drives every adaptive decision in the system. */
export function useWindowSizeClass() {
  const theme = useTheme();
  const medium = useMediaQuery(theme.breakpoints.up('medium'));
  const expanded = useMediaQuery(theme.breakpoints.up('expanded'));
  const large = useMediaQuery(theme.breakpoints.up('large'));
  const xlarge = useMediaQuery(theme.breakpoints.up('xlarge'));
  if (xlarge) return 'xlarge';
  if (large) return 'large';
  if (expanded) return 'expanded';
  if (medium) return 'medium';
  return 'compact';
}

/** The grid geometry for the current size class — useful when a layout needs the numbers directly. */
export function useGridSpec() {
  return GRID[useWindowSizeClass()];
}

export function EntGrid({ children, columns, margin, gutter, component = 'div', sx, ...rest }) {
  const g = useGridSpec();
  return (
    <Box component={component}
      sx={{ display: 'grid', width: '100%', minWidth: 0,
        gridTemplateColumns: 'repeat(' + (columns || g.columns) + ', minmax(0, 1fr))',
        gap: (gutter == null ? g.gutter : gutter) / 4,
        paddingInline: (margin == null ? g.margin : margin) / 4,
        ...sx }}
      {...rest}>{children}</Box>
  );
}

// span accepts a number (every size class) or a per-size-class map: { compact: 4, medium: 4, expanded: 6 }.
// A missing key inherits the nearest SMALLER class that is defined; if none is, the item takes the
// full row. Falling back to a single column instead would make { expanded: 6 } a quarter-width card
// on a phone, which is never what the author meant.
export function EntGridItem({ span = 1, children, component = 'div', sx, ...rest }) {
  const cls = useWindowSizeClass();
  const spec = useGridSpec();
  let n = span;
  if (span && typeof span === 'object') {
    const order = ['compact', 'medium', 'expanded', 'large', 'xlarge'];
    const at = order.indexOf(cls);
    n = spec.columns;
    for (let i = at; i >= 0; i--) { if (span[order[i]] != null) { n = span[order[i]]; break; } }
  }
  return <Box component={component} sx={{ gridColumn: 'span ' + n, minWidth: 0, ...sx }} {...rest}>{children}</Box>;
}
