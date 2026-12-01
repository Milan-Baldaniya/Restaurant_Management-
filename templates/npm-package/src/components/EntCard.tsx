import * as React from 'react';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardActions from '@mui/material/CardActions';
import CardHeader from '@mui/material/CardHeader';
import { stateLayerImage } from '../internal/stateLayer';

/** Built on MUI Card / CardHeader / CardActions / CardActionArea. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Card — groups related content and actions about a single subject (DESIGN.md §3.5).
 * Outlined is the default in dense grids. Don't nest cards, don't mix variants in one grid,
 * don't use a card as a page container.

 */
export interface EntCardProps extends React.HTMLAttributes<HTMLElement> {
  variant?: 'elevated' | 'filled' | 'outlined';
  /** Renders the whole card as a single button. Never combine with interactive children — that is a defect. */
  clickable?: boolean;
  /** Set false for full-bleed media that must reach the card edges. */
  padded?: boolean;
  /** Drag state: 16% state layer and elevation level 4. */
  dragged?: boolean;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}

/** Card header: title (title-medium), optional subhead (body-medium on-surface-variant) and a trailing slot. */
export interface EntCardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  title: React.ReactNode;
  subhead?: React.ReactNode;
  trailing?: React.ReactNode;
}

/** Card action area — end-aligned, 8 dp padding, 8 dp gap. Never more than 2 actions. */

/** The card's action row. Actions sit at the end of the row; a card carries at most two (DESIGN.md §3.6). */
export interface EntCardActionsProps extends React.HTMLAttributes<HTMLDivElement> {
  children?: React.ReactNode;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}

// DESIGN.md §3.5 — MUI Card / CardActionArea. Elevated (shadow), filled (colour), outlined (border).
const V = {
  elevated: { bgcolor: 'm3.surfaceContainerLow', rest: 1, hover: 2, variant: 'elevation' },
  filled:   { bgcolor: 'm3.surfaceContainerHighest', rest: 0, hover: 1, variant: 'elevation' },
  outlined: { bgcolor: 'm3.surface', rest: 0, hover: 1, variant: 'outlined' },
};

export const EntCard = React.forwardRef<any, EntCardProps>(function EntCard({ variant = 'outlined', clickable = false, padded = true, dragged = false, children, sx, ...rest }, ref) {
  const v = V[variant] || V.outlined;
  const body = padded ? <div style={{ padding: 16, display: 'flex', flexDirection: 'column', minWidth: 0 }}>{children}</div> : children;
  return (
    <Card ref={ref} variant={v.variant} elevation={dragged ? 4 : v.rest}
      sx={{ display: 'flex', flexDirection: 'column', minWidth: 0, bgcolor: v.bgcolor, borderRadius: 'var(--md-sys-shape-corner-medium)',
        borderColor: 'm3.outlineVariant', overflow: 'hidden',
        transition: theme => theme.transitions.create('box-shadow', { duration: theme.transitions.duration.short4 }),
        ...(clickable ? { '&:hover': { boxShadow: v.hover } } : null), ...sx }}
      {...rest}>
      {clickable ? (
        <CardActionArea sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'stretch',
          // MUI's CardActionArea paints a neutral focus/hover highlight; M3 uses a content-colour overlay.
          '& .MuiCardActionArea-focusHighlight': { display: 'none' },
          '&&:hover': { backgroundImage: stateLayerImage(8) },
          '&&.Mui-focusVisible': { backgroundImage: stateLayerImage(10) },
          '&&:active': { backgroundImage: stateLayerImage(10) } }}>{body}</CardActionArea>
      ) : body}
    </Card>
  );
});

export function EntCardHeader({ title, subhead, trailing, sx, ...rest }: EntCardHeaderProps) {
  return (
    <CardHeader title={title} subheader={subhead} action={trailing} disableTypography={false}
      titleTypographyProps={{ sx: { typography: 'titleMedium', color: 'm3.onSurface' }, className: 'md-truncate' }}
      subheaderTypographyProps={{ sx: { typography: 'bodyMedium', color: 'm3.onSurfaceVariant' }, className: 'md-truncate' }}
      sx={{ padding: 0, alignItems: 'flex-start', '& .MuiCardHeader-content': { minWidth: 0 }, '& .MuiCardHeader-action': { margin: 0 }, ...sx }}
      {...rest} />
  );
}

export function EntCardActions({ children, sx, ...rest }: EntCardActionsProps) {
  return <CardActions sx={{ justifyContent: 'flex-end', gap: 2, padding: 2, '& > :not(style) ~ :not(style)': { marginInlineStart: 0 }, ...sx }} {...rest}>{children}</CardActions>;
}
