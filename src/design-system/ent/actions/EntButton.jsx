'use client';

import React from 'react';
import { Button, CircularProgress } from '@mui/material';
import { EntIcon } from '../icon/EntIcon';
import { stateLayer } from '../internal/stateLayer';

// DESIGN.md §3.4.1 / §3.4.3 — built on MUI Button. M3 vocabulary in, MUI vocabulary out:
// filled -> contained, tonal -> contained + tonal palette, elevated -> contained + elevation 1.
// `iconPx` is the inline space on the side that carries an icon. M3's asymmetry is a measured
// magnitude, NOT a ratio: material-web's button has a 24px base and tightens the icon side to 16px.
// That 8px delta is not portable to a smaller base — subtracting it from the 16px small base would
// give 8px, half the measured value, and from the 12px XS base a visually broken 4px. So each size
// carries its own icon-side value: only `medium` (24px base) has a measured asymmetry today.
// The rest stay symmetric until the Figma extraction supplies per-size numbers.
const SIZES = {
  'extra-small': { h: 32, px: 12, iconPx: 12, type: 'labelLarge', icon: 20, sq: 12 },
  small:         { h: 40, px: 16, iconPx: 16, type: 'labelLarge', icon: 20, sq: 12 },
  medium:        { h: 56, px: 24, iconPx: 16, type: 'titleMedium', icon: 24, sq: 16 },
  large:         { h: 96, px: 48, iconPx: 48, type: 'headlineSmall', icon: 32, sq: 28 },
  'extra-large': { h: 136, px: 64, iconPx: 64, type: 'headlineLarge', icon: 40, sq: 28 },
};

export const EntButton = React.forwardRef(function EntButton({
  variant = 'filled', size = 'small', shape = 'round', icon, trailingIcon,
  loading = false, disabled = false, selected, fullWidth = false, children, sx, ...rest
}, ref) {
  const s = SIZES[size] || SIZES.small;
  const muiVariant = variant === 'outlined' ? 'outlined' : variant === 'text' ? 'text' : 'contained';
  const on = selected === true;
  const round = shape !== 'square';
  const radius = on ? (round ? s.sq : 1000) : (round ? 1000 : s.sq);

  const fill = {
    filled:   { bgcolor: 'primary.main', color: 'primary.contrastText' },
    tonal:    { bgcolor: 'secondary.container', color: 'secondary.onContainer' },
    elevated: { bgcolor: 'm3.surfaceContainerLow', color: 'primary.main', boxShadow: 1 },
    outlined: { color: 'primary.main', borderColor: 'm3.outline' },
    text:     { color: 'primary.main' },
  }[variant] || {};

  return (
    <Button
      ref={ref}
      variant={muiVariant} disabled={disabled || loading} fullWidth={fullWidth}
      disableElevation={variant !== 'elevated'} aria-busy={loading || undefined}
      aria-pressed={selected === undefined ? undefined : selected}
      startIcon={loading ? <CircularProgress size={16} color="inherit" /> : icon ? <EntIcon name={icon} size={s.icon} fill={on ? 1 : 0} /> : undefined}
      endIcon={trailingIcon ? <EntIcon name={trailingIcon} size={s.icon} /> : undefined}
      sx={{
        minHeight: s.h, height: s.h,
        // Per-side: the icon side uses s.iconPx, the label side s.px. Text buttons inset 4px less.
        paddingInlineStart: ((loading || icon) ? (variant === 'text' ? Math.max(12, s.iconPx - 4) : s.iconPx)
                                               : (variant === 'text' ? Math.max(12, s.px - 4) : s.px)) / 4,
        paddingInlineEnd: (trailingIcon ? (variant === 'text' ? Math.max(12, s.iconPx - 4) : s.iconPx)
                                        : (variant === 'text' ? Math.max(12, s.px - 4) : s.px)) / 4,
        borderRadius: radius + 'px', typography: s.type, fontWeight: 500, whiteSpace: 'nowrap',
        transition: theme => theme.transitions.create(['border-radius', 'box-shadow'], { duration: theme.transitions.duration.short4, easing: theme.transitions.easing.standard }),
        ...(on ? { bgcolor: 'primary.main', color: 'primary.contrastText' } : fill),
        // M3 interaction: the container and label colours are PINNED, and the state is an overlay of
        // the content colour. Without this, MUI's contained-hover rule repaints tonal and elevated
        // buttons in primary.dark while the label keeps its container on-colour.
        ...stateLayer(on ? { bgcolor: 'primary.main', color: 'primary.contrastText' } : fill,
          variant === 'elevated' ? { hover: { boxShadow: 2 } } : {}),
        '& .MuiButton-startIcon, & .MuiButton-endIcon': { marginInline: 0 },
        '& .MuiButton-startIcon': { marginInlineEnd: 1 },
        '& .MuiButton-endIcon': { marginInlineStart: 1 },
        ...sx,
      }}
      {...rest}
    >{children}</Button>
  );
});
