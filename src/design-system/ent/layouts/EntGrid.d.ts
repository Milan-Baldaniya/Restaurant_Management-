import * as React from 'react';

/** Built on MUI Box + CSS Grid, driven by the theme's M3 window size class breakpoints. */

export type EntWindowSizeClass = 'compact' | 'medium' | 'expanded' | 'large' | 'xlarge';

export interface EntGridSpec {
  columns: number;
  margin: number;
  gutter: number;
}

/** The current M3 window size class, from the theme breakpoints — never a hardcoded media query. */
export declare function useWindowSizeClass(): EntWindowSizeClass;
/** Columns, margin and gutter for the current size class (4/16/16, 8/24/24, 12/24/24). */
export declare function useGridSpec(): EntGridSpec;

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
export declare function EntGrid(props: EntGridProps): JSX.Element;

/** A grid child. `span` is a column count, or a per-size-class map that falls back down the ladder. */
export interface EntGridItemProps extends React.HTMLAttributes<HTMLElement> {
  span?: number | Partial<Record<EntWindowSizeClass, number>>;
  component?: React.ElementType;
  sx?: any;
}
export declare function EntGridItem(props: EntGridItemProps): JSX.Element;
