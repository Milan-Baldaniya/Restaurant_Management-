'use client';

import React from 'react';
import { Divider } from '@mui/material';

// DESIGN.md §3.11 — MUI Divider forced to outline-variant. Decorative unless "semantic" is set.
export const EntDivider = React.forwardRef(function EntDivider({ orientation = 'horizontal', variant = 'full-width', semantic = false, sx, ...rest }, ref) {
  const vertical = orientation === 'vertical';
  return (
    <Divider ref={ref} orientation={orientation} flexItem={vertical}
      variant={variant === 'full-width' ? 'fullWidth' : variant}
      role={semantic ? 'separator' : 'presentation'} aria-hidden={semantic ? undefined : 'true'}
      sx={{ borderColor: 'm3.outlineVariant', ...(vertical ? { minHeight: 24, marginInline: 2 } : null), ...sx }} {...rest} />
  );
});
