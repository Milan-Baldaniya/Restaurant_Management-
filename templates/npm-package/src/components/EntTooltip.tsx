import * as React from 'react';
import Box from '@mui/material/Box';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';

/** Built on MUI Tooltip. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Tooltip — plain for a short label on an unlabelled control; rich for a title, body and up to two actions
 * (DESIGN.md §3.25). Appears on focus as well as hover, stays while the pointer is over it, dismisses on Esc.
 * Never put essential information only in a tooltip, and never trigger on click.
 */
export interface EntTooltipProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** 60 characters or fewer, no period. For a plain tooltip this repeats the control's accessible name verbatim. */
  text: React.ReactNode;
  /** Rich tooltips only. */
  title?: string;
  /** Rich tooltips only — up to 2 text buttons. */
  actions?: React.ReactNode;
  rich?: boolean;
  placement?: 'top' | 'bottom';
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}

// DESIGN.md §3.25 — MUI Tooltip. Plain on inverse-surface; rich on surface-container with a title and actions.
// MUI gives WCAG 1.4.13: hoverable, dismissible with Esc, persistent, and shown on focus as well as hover.
export function EntTooltip({ text, title, actions, rich = false, placement = 'top', children, sx, ...rest }: EntTooltipProps) {
  const body = rich ? (
    <Box>
      {title ? <Typography sx={{ typography: 'titleSmall', color: 'm3.onSurface', marginBlockEnd: 0.5 }}>{title}</Typography> : null}
      <Typography sx={{ typography: 'bodyMedium', color: 'm3.onSurfaceVariant' }}>{text}</Typography>
      {actions ? <Box sx={{ display: 'flex', gap: 2, marginBlockStart: 3 }}>{actions}</Box> : null}
    </Box>
  ) : text;
  return (
    <Tooltip title={body} placement={placement} enterDelay={500} leaveDelay={150} enterTouchDelay={0}
      describeChild={!rich}
      componentsProps={{ tooltip: { role: rich ? 'dialog' : 'tooltip', sx: rich
        ? { bgcolor: 'm3.surfaceContainer', color: 'm3.onSurfaceVariant', borderRadius: 'var(--md-sys-shape-corner-medium)', boxShadow: 2, maxWidth: 320, padding: 4, ...sx }
        : { maxWidth: 200, ...sx } } }}
      {...rest}>{children}</Tooltip>
  );
}
