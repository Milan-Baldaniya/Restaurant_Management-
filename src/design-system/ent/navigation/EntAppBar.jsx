'use client';

import React from 'react';
import { AppBar, Box, Toolbar, Typography } from '@mui/material';

// DESIGN.md §3.2 — MUI AppBar + Toolbar. surface at rest, surface-container on scroll (colour, not shadow).
const CFG = { small: { h: 64, type: 'titleLarge', bottom: false, pb: 0 }, medium: { h: 112, type: 'headlineSmall', bottom: true, pb: 2 }, large: { h: 152, type: 'headlineMedium', bottom: true, pb: 3.5 } };

export function EntAppBar({ size = 'small', title, leading, actions, scrolled = false, centered = false, sx, ...rest }) {
  const c = CFG[size] || CFG.small;
  // Center-aligned profile (M3): small size only, one leading icon, one trailing action. Centred with
  // logical insets rather than a translate, so it stays centred under dir="rtl".
  const center = centered && !c.bottom;
  return (
    <AppBar component="header" position="sticky" elevation={0} color="transparent"
      sx={{ minHeight: c.h, bgcolor: scrolled ? 'm3.surfaceContainer' : 'm3.surface', color: 'm3.onSurface',
        zIndex: theme => theme.zIndex.appBar,
        transition: theme => theme.transitions.create('background-color', { duration: theme.transitions.duration.short4 }),
        ...sx }}
      {...rest}>
      <Toolbar sx={{ minHeight: 64, gap: 2, paddingInlineStart: leading ? 0.5 : 2, position: center ? 'relative' : 'static' }}>
        {leading}
        {center ? (
          <React.Fragment>
            <Box sx={{ flex: 1 }} />
            <Typography component="h1" className="md-truncate"
              sx={{ position: 'absolute', insetInlineStart: 0, insetInlineEnd: 0, paddingInline: 14,
                textAlign: 'center', typography: c.type, pointerEvents: 'none' }}>{title}</Typography>
          </React.Fragment>
        ) : !c.bottom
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
export function EntBottomAppBar({ actions, fab, sx, ...rest }) {
  return (
    <AppBar position="static" elevation={2} color="transparent" sx={{ bgcolor: 'm3.surfaceContainer', ...sx }} {...rest}>
      <Toolbar sx={{ height: 80, minHeight: 80, justifyContent: 'space-between' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>{actions}</Box>
        {fab}
      </Toolbar>
    </AppBar>
  );
}
