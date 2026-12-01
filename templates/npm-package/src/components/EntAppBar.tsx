import * as React from 'react';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';

/** Built on MUI AppBar + Toolbar. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Top app bar — page identity, navigation affordance and page-level actions (DESIGN.md §3.2).
 * One per screen, pinned. Its title is the page h1. Filters, tabs and breadcrumbs belong in the toolbar below it.
 */
export interface EntAppBarProps extends React.HTMLAttributes<HTMLElement> {
  /** small (64 dp) is the default for all enterprise screens; medium/large only where a collapsing title adds value. */
  size?: 'small' | 'medium' | 'large';
  title: React.ReactNode;
  /** Navigation icon button, labelled by function ("Open navigation menu", "Go back"). */
  leading?: React.ReactNode;
  /** Up to 3 trailing actions; overflow the rest into a more_vert menu. Never destructive icon-only actions. */
  actions?: React.ReactNode;
  /** Swaps the container to surface-container — the scroll signal is colour, not shadow. */
  scrolled?: boolean;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}

/** Bottom app bar — compact windows only. Up to 4 actions plus a FAB (DESIGN.md §3.2). */
export interface EntBottomAppBarProps extends React.HTMLAttributes<HTMLDivElement> {
  actions?: React.ReactNode;
  fab?: React.ReactNode;
}

// DESIGN.md §3.2 — MUI AppBar + Toolbar. surface at rest, surface-container on scroll (colour, not shadow).
const CFG = { small: { h: 64, type: 'titleLarge', bottom: false, pb: 0 }, medium: { h: 112, type: 'headlineSmall', bottom: true, pb: 2 }, large: { h: 152, type: 'headlineMedium', bottom: true, pb: 3.5 } };

export function EntAppBar({ size = 'small', title, leading, actions, scrolled = false, sx, ...rest }: EntAppBarProps) {
  const c = CFG[size] || CFG.small;
  return (
    <AppBar component="header" position="sticky" elevation={0} color="transparent"
      sx={{ minHeight: c.h, bgcolor: scrolled ? 'm3.surfaceContainer' : 'm3.surface', color: 'm3.onSurface',
        zIndex: theme => theme.zIndex.appBar,
        transition: theme => theme.transitions.create('background-color', { duration: theme.transitions.duration.short4 }),
        ...sx }}
      {...rest}>
      <Toolbar sx={{ minHeight: 64, gap: 2, paddingInlineStart: leading ? 0.5 : 2 }}>
        {leading}
        {!c.bottom
          ? <Typography component="h1" className="md-truncate" sx={{ flex: 1, minWidth: 0, typography: c.type, marginInlineStart: leading ? 2 : 0 }}>{title}</Typography>
          : <Box sx={{ flex: 1 }} />}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>{actions}</Box>
      </Toolbar>
      {c.bottom ? (
        <Typography component="h1" className="md-truncate"
          sx={{ typography: c.type, paddingInlineStart: leading ? 3 : 2, paddingBlockEnd: c.pb }}>{title}</Typography>
      ) : null}
    </AppBar>
  );
}

// DESIGN.md §3.2 — bottom app bar: 80 dp, surface-container, elevation 2, ≤4 actions plus a FAB. Compact only.
export function EntBottomAppBar({ actions, fab, sx, ...rest }: EntBottomAppBarProps) {
  return (
    <AppBar position="static" elevation={2} color="transparent" sx={{ bgcolor: 'm3.surfaceContainer', ...sx }} {...rest}>
      <Toolbar sx={{ height: 80, minHeight: 80, justifyContent: 'space-between' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>{actions}</Box>
        {fab}
      </Toolbar>
    </AppBar>
  );
}
