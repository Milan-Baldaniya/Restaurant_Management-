'use client';

import React from 'react';
import { Badge, Box, IconButton } from '@mui/material';
import { EntIcon } from '../icon/EntIcon';
import { stateLayer } from '../internal/stateLayer';

// DESIGN.md §3.4.7 — built on MUI IconButton, wrapped in a 48 dp target. Badge via MUI Badge.
const SIZES = { 'extra-small': { c: 32, i: 20, t: 48, sq: 12 }, small: { c: 40, i: 24, t: 48, sq: 12 }, medium: { c: 56, i: 24, t: 56, sq: 16 }, large: { c: 96, i: 32, t: 96, sq: 28 } };
const WIDTH = { narrow: 0.75, default: 1, wide: 1.5 };

export const EntIconButton = React.forwardRef(function EntIconButton({ icon, label, variant = 'standard', size = 'small', width = 'default', shape = 'round', selected, disabled = false, badge, sx, ...rest }, ref) {
  const s = SIZES[size] || SIZES.small;
  const on = selected === true;
  const radius = shape === 'square' ? (on ? 1000 : s.sq) : (on ? s.sq : 1000);
  const bare = variant === 'standard' || variant === 'outlined';
  const fill = {
    standard: { color: 'm3.onSurfaceVariant' },
    filled:   { bgcolor: 'primary.main', color: 'primary.contrastText' },
    tonal:    { bgcolor: 'secondary.container', color: 'secondary.onContainer' },
    outlined: { color: 'm3.onSurfaceVariant', border: '1px solid', borderColor: 'm3.outline' },
  }[variant] || {};

  const button = (
    <IconButton
      ref={ref}
      aria-label={label} title={label} disabled={disabled}
      aria-pressed={selected === undefined ? undefined : selected}
      sx={{
        width: Math.round(s.c * (WIDTH[width] || 1)), height: s.c, borderRadius: radius + 'px',
        // The wrapping Box reserves 48dp of LAYOUT, but only the button is clickable — so the hit
        // area was the 40dp container, not the 48dp target the comment claimed. This overlay makes
        // the target real without changing the visual container or its state layer.
        position: 'relative',
        '&::after': {
          content: '""', position: 'absolute', insetBlockStart: '50%', insetInlineStart: '50%',
          transform: 'translate(-50%, -50%)',
          width: Math.max(s.t, Math.round(s.c * (WIDTH[width] || 1))), height: Math.max(s.t, s.c),
        },
        transition: theme => theme.transitions.create('border-radius', { duration: theme.transitions.duration.short4 }),
        ...fill,
        ...(on && bare ? { bgcolor: 'secondary.container', color: 'secondary.onContainer' } : null),
        // Same trap as EntButton: MUI's contained/filled hover would repaint the container.
        // Low-emphasis treatments darken their icon on interaction (on-surface-variant -> on-surface);
        // filled/tonal keep their container's on-colour, which is what M3's tokens specify.
        ...stateLayer(on && bare ? { bgcolor: 'secondary.container', color: 'secondary.onContainer' } : fill,
          bare && !on ? { hover: { color: 'm3.onSurface' }, focus: { color: 'm3.onSurface' }, pressed: { color: 'm3.onSurface' } } : {}),
        ...sx,
      }}
      {...rest}
    ><EntIcon name={icon} size={s.i} fill={on ? 1 : 0} /></IconButton>
  );

  return (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minWidth: s.t, minHeight: s.t }}>
      {badge != null
        ? <Badge color="error" overlap="circular" variant={badge === true ? 'dot' : 'standard'} badgeContent={badge === true ? undefined : badge} max={99}
            sx={{ '& .MuiBadge-badge': { boxShadow: theme => '0 0 0 1px ' + theme.vars.palette.m3.surface } }}>{button}</Badge>
        : button}
    </Box>
  );
});
