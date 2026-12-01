'use client';

import React from 'react';
import { Badge } from '@mui/material';

// DESIGN.md §3.3 — MUI Badge. Always error/on-error; aria-hidden, with the count folded into the anchor's name.
export function EntBadge({ count, max = 99, children, sx, ...rest }) {
  return (
    <Badge color="error" max={max} variant={count == null ? 'dot' : 'standard'} badgeContent={count == null ? undefined : count}
      overlap="circular"
      sx={{ '& .MuiBadge-badge': { boxShadow: theme => '0 0 0 1px ' + theme.vars.palette.m3.surface }, ...sx }}
      {...rest}>{children}</Badge>
  );
}
