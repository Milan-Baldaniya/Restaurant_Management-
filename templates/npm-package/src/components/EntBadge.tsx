import * as React from 'react';
import Badge from '@mui/material/Badge';

/** Built on MUI Badge. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Badge — marks unseen or pending items on a navigation target or icon (DESIGN.md §3.3).
 * The badge is aria-hidden; the anchor's accessible name must carry the count
 * ("Notifications, 3 unread"). Never for status — use a chip or an icon with text.
 */
export interface EntBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Omit for the 6 dp dot form. */
  count?: number | string;
  /** Cap for the numeric form; default 99, rendered as "99+". */
  max?: number;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}

// DESIGN.md §3.3 — MUI Badge. Always error/on-error; aria-hidden, with the count folded into the anchor's name.
export function EntBadge({ count, max = 99, children, sx, ...rest }: EntBadgeProps) {
  return (
    <Badge color="error" max={max} variant={count == null ? 'dot' : 'standard'} badgeContent={count == null ? undefined : count}
      overlap="circular"
      sx={{ '& .MuiBadge-badge': { boxShadow: theme => '0 0 0 1px ' + theme.vars.palette.m3.surface }, ...sx }}
      {...rest}>{children}</Badge>
  );
}
