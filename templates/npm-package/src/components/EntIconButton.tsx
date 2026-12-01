import * as React from 'react';
import Badge from '@mui/material/Badge';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import { EntIcon } from './EntIcon';
import { stateLayer } from '../internal/stateLayer';

/** Built on MUI IconButton (+ Badge). MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Icon-only button. Only for icons whose meaning is universal or reinforced by a tooltip (DESIGN.md §3.4.7).
 * "label" is required — it becomes both the accessible name and the tooltip text.
 */
export interface EntIconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Material Symbols glyph name. */
  icon: string;
  /** Required accessible name; also rendered as the tooltip. */
  label: string;
  variant?: 'standard' | 'filled' | 'tonal' | 'outlined';
  size?: 'extra-small' | 'small' | 'medium' | 'large';
  /** Horizontal padding axis only — "wide" for a lone toolbar button, "narrow" only in dense tables. */
  width?: 'narrow' | 'default' | 'wide';
  shape?: 'round' | 'square';
  /** Present = toggle button: switches fill axis 0 to 1 and morphs round to square. */
  selected?: boolean;
  /** true = 6 dp dot badge; number/string = large numeric badge. Fold the count into "label" too. */
  badge?: boolean | number | string;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}

// DESIGN.md §3.4.7 — built on MUI IconButton, wrapped in a 48 dp target. Badge via MUI Badge.
const SIZES = { 'extra-small': { c: 32, i: 20, t: 48, sq: 12 }, small: { c: 40, i: 24, t: 48, sq: 12 }, medium: { c: 56, i: 24, t: 56, sq: 16 }, large: { c: 96, i: 32, t: 96, sq: 28 } };
const WIDTH = { narrow: 0.75, default: 1, wide: 1.5 };

export const EntIconButton = React.forwardRef<any, EntIconButtonProps>(function EntIconButton({ icon, label, variant = 'standard', size = 'small', width = 'default', shape = 'round', selected, disabled = false, badge, sx, ...rest }, ref) {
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
