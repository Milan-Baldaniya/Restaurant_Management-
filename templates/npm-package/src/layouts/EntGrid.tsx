import * as React from 'react';
import Box from '@mui/material/Box';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';

/** Built on MUI Box + CSS Grid, driven by the theme's M3 window size class breakpoints. */

export type EntWindowSizeClass = 'compact' | 'medium' | 'expanded' | 'large' | 'xlarge';

export interface EntGridSpec {
  columns: number;
  margin: number;
  gutter: number;
}

/** The current M3 window size class, from the theme breakpoints — never a hardcoded media query. */

/** Columns, margin and gutter for the current size class (4/16/16, 8/24/24, 12/24/24). */

/**
 * The M3 responsive layout grid (DESIGN.md §1.6). Compact 4 columns / 16 dp, medium 8 / 24,
 * expanded and above 12 / 24. Mirrors under RTL with no extra configuration.
 */
export interface EntGridProps extends React.HTMLAttributes<HTMLElement> {
  /** Override the size class column count. Only for genuinely fixed layouts. */
  columns?: number;
  /** Override the outer inline padding, in dp. */
  margin?: number;
  /** Override the gap between columns and rows, in dp. */
  gutter?: number;
  component?: React.ElementType;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}

/** A grid child. `span` is a column count, or a per-size-class map that falls back down the ladder. */
export interface EntGridItemProps extends React.HTMLAttributes<HTMLElement> {
  span?: number | Partial<Record<EntWindowSizeClass, number>>;
  component?: React.ElementType;
  sx?: any;
}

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

export function EntGrid({ children, columns, margin, gutter, component = 'div', sx, ...rest }: EntGridProps) {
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
// Missing keys fall back down the ladder, so { expanded: 6 } still behaves sensibly on a phone.
export function EntGridItem({ span = 1, children, component = 'div', sx, ...rest }: EntGridItemProps) {
  const cls = useWindowSizeClass();
  const spec = useGridSpec();
  let n: any = span;
  if (span && typeof span === 'object') {
    const order = ['compact', 'medium', 'expanded', 'large', 'xlarge'] as const;
    const at = order.indexOf(cls as any);
    n = spec.columns;
    for (let i = at; i >= 0; i--) { if (span[order[i]] != null) { n = span[order[i]]; break; } }
  }
  return <Box component={component} sx={{ gridColumn: 'span ' + n, minWidth: 0, ...sx }} {...rest}>{children}</Box>;
}
