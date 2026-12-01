import * as React from 'react';
import Paper from '@mui/material/Paper';
import Toolbar from '@mui/material/Toolbar';

/** Built on MUI Toolbar in a Paper. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Toolbar — actions for the content region beneath it, distinct from the app bar's page identity (DESIGN.md §3.24).
 * Group actions by function with vertical dividers; most frequent action at the inline start; max 6 visible.
 * Never duplicates app bar actions and never carries page navigation.
 */
export interface EntToolbarProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Required — names the region it controls, e.g. "Invoice table actions". */
  label: string;
  /** Floating variant: pill shape, surface-container, elevation 3, bottom-centre in compact windows. */
  floating?: boolean;
  /** Sticky-over-content state: surface-container + elevation 2. */
  stuck?: boolean;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}

// DESIGN.md §3.24 — MUI Toolbar in a Paper. Docked (0 radius, surface) or floating (pill, elevation 3).
export function EntToolbar({ label, floating = false, stuck = false, children, sx, ...rest }: EntToolbarProps) {
  return (
    <Paper elevation={floating ? 3 : stuck ? 2 : 0}
      sx={{ bgcolor: floating || stuck ? 'm3.surfaceContainer' : 'm3.surface',
        borderRadius: floating ? '1000px' : 0, backgroundImage: 'none', ...sx }}>
      <Toolbar role="toolbar" aria-label={label}
        sx={{ minHeight: 64, gap: 2, paddingInline: floating ? 1 : 2 }} {...rest}>{children}</Toolbar>
    </Paper>
  );
}
