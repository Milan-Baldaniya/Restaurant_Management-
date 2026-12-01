'use client';

import React from 'react';
import { Paper, Toolbar } from '@mui/material';

// DESIGN.md §3.24 — MUI Toolbar in a Paper. Docked (0 radius, surface) or floating (pill, elevation 3).
export function EntToolbar({ label, floating = false, stuck = false, children, sx, ...rest }) {
  return (
    <Paper elevation={floating ? 3 : stuck ? 2 : 0}
      sx={{ bgcolor: floating || stuck ? 'm3.surfaceContainer' : 'm3.surface',
        borderRadius: floating ? '1000px' : 0, backgroundImage: 'none', ...sx }}>
      <Toolbar role="toolbar" aria-label={label}
        sx={{ minHeight: 64, gap: 2, paddingInline: floating ? 1 : 2 }} {...rest}>{children}</Toolbar>
    </Paper>
  );
}
