import * as React from 'react';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import LinearProgress from '@mui/material/LinearProgress';

/** Built on MUI LinearProgress / CircularProgress. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Progress indicator — determinate whenever a percentage is knowable, indeterminate only when it is not
 * (DESIGN.md §3.13.2). Linear sits at the top edge of the region it describes; circular for in-place waits.
 * Never more than one page-level indicator; prefer skeletons for content-shaped loading.
 */
export interface EntProgressProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'linear' | 'circular';
  /** 0-100. Omit for indeterminate. */
  value?: number;
  /** Describes what is loading. */
  label?: string;
  /** Circular only: 48 dp default, 24 dp inline/in-button. */
  size?: number;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}

/** M3 loading indicator — a contained, shape-morphing indeterminate indicator for short in-surface waits (§3.13.1). */
export interface EntLoadingIndicatorProps extends React.HTMLAttributes<HTMLSpanElement> {
  label?: string;
  size?: number;
}

// DESIGN.md §3.13 — MUI LinearProgress / CircularProgress. Determinate whenever a percentage is knowable.
export function EntProgress({ variant = 'linear', value, label = 'Loading', size = 48, sx, ...rest }: EntProgressProps) {
  const indeterminate = value == null;
  if (variant === 'circular') {
    return <CircularProgress variant={indeterminate ? 'indeterminate' : 'determinate'} value={value} size={size} thickness={4}
      aria-label={label} sx={{ color: 'primary.main', ...sx }} {...rest} />;
  }
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, width: '100%' }}>
      <LinearProgress variant={indeterminate ? 'indeterminate' : 'determinate'} value={value} aria-label={label}
        sx={{ flex: 1, height: 4, borderRadius: '1000px', bgcolor: 'secondary.container', '& .MuiLinearProgress-bar': { borderRadius: '1000px', bgcolor: 'primary.main' }, ...sx }}
        {...rest} />
      <Box sx={{ width: 4, height: 4, borderRadius: '50%', bgcolor: 'primary.main', flex: '0 0 auto' }} />
    </Box>
  );
}

// DESIGN.md §3.13.1 — the M3 shape-morphing loading indicator: 48 dp container, 38 dp active shape.
export function EntLoadingIndicator({ label = 'Loading', size = 48, sx, ...rest }: EntLoadingIndicatorProps) {
  return (
    <Box role="progressbar" aria-label={label}
      sx={{ display: 'grid', placeItems: 'center', width: size, height: size, borderRadius: '1000px', bgcolor: 'primary.container', ...sx }} {...rest}>
      <Box sx={{ width: size * 0.79, height: size * 0.79, borderRadius: '38%', bgcolor: 'primary.main',
        animation: 'md-morph 2.4s var(--md-sys-motion-easing-standard) infinite' }} />
      <style>{'@keyframes md-morph{0%{border-radius:38%;transform:rotate(0)}33%{border-radius:50% 20% 50% 20%;transform:rotate(120deg)}66%{border-radius:20% 50% 20% 50%;transform:rotate(240deg)}100%{border-radius:38%;transform:rotate(360deg)}}'}</style>
    </Box>
  );
}
