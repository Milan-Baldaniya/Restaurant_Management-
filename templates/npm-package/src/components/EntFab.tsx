import * as React from 'react';
import Backdrop from '@mui/material/Backdrop';
import Box from '@mui/material/Box';
import Fab from '@mui/material/Fab';
import { EntIcon } from './EntIcon';
import { stateLayer } from '../internal/stateLayer';

/** Built on MUI Fab. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Floating action button — the screen's single most common constructive action (DESIGN.md §3.4.6).
 * One FAB per screen; never destructive. Bottom-end, 16 dp from the edges, 16 dp above a bottom app bar.
 */
export interface EntFabProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: string;
  /** Required accessible name; the tooltip repeats it. */
  label: string;
  size?: 'default' | 'medium' | 'large';
  /** Container fills are the enterprise default; solid fills only where the FAB must outrank a busy background. */
  color?: 'primary-container' | 'secondary-container' | 'tertiary-container' | 'primary' | 'secondary' | 'tertiary';
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}

/** Extended FAB — a FAB with a visible label (DESIGN.md §3.4.4). Collapses to a plain FAB on scroll in compact windows only. */
export interface EntExtendedFabProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: string;
  size?: 'small' | 'medium' | 'large';
  color?: EntFabProps['color'];
}

/** FAB menu — a FAB that expands into 3-6 labelled action rows (DESIGN.md §3.4.5). */
export interface EntFabMenuProps extends React.HTMLAttributes<HTMLDivElement> {
  actions: Array<{ value: string; label: string; icon?: string }>;
  color?: EntFabProps['color'];
  label?: string;
}

// DESIGN.md §3.4.4 / §3.4.5 / §3.4.6 — built on MUI Fab. Six colour treatments, elevation 3 / 4.
const SIZES = { default: { c: 56, i: 24, r: 16 }, medium: { c: 80, i: 28, r: 16 }, large: { c: 96, i: 36, r: 28 } };
const EXT = { small: { h: 56, ps: 16, pe: 24, i: 24, t: 'labelLarge', r: 16 }, medium: { h: 80, ps: 24, pe: 32, i: 32, t: 'titleMedium', r: 16 }, large: { h: 96, ps: 32, pe: 40, i: 36, t: 'headlineSmall', r: 28 } };
const COLORS = {
  'primary-container':   ['primary.container', 'primary.onContainer'],
  'secondary-container': ['secondary.container', 'secondary.onContainer'],
  'tertiary-container':  ['tertiary.container', 'tertiary.onContainer'],
  primary:   ['primary.main', 'primary.contrastText'],
  secondary: ['secondary.main', 'secondary.contrastText'],
  tertiary:  ['tertiary.main', 'tertiary.contrastText'],
};

export const EntFab = React.forwardRef<any, EntFabProps>(function EntFab({ icon, label, size = 'default', color = 'primary-container', sx, ...rest }, ref) {
  const s = SIZES[size] || SIZES.default;
  const c = COLORS[color] || COLORS['primary-container'];
  return (
    <Fab ref={ref} aria-label={label} title={label}
      sx={{ width: s.c, height: s.c, minHeight: 0, borderRadius: s.r + 'px', bgcolor: c[0], color: c[1],
        // Pinning the container without an overlay left the FAB with NO hover feedback at all —
        // worse than MUI's default. The state layer is what supplies the signal.
        ...stateLayer({ bgcolor: c[0], color: c[1] }, { hover: { boxShadow: 4 } }), ...sx }}
      {...rest}><EntIcon name={icon} size={s.i} /></Fab>
  );
});

export const EntExtendedFab = React.forwardRef<any, EntExtendedFabProps>(function EntExtendedFab({ icon, size = 'small', color = 'primary-container', children, sx, ...rest }, ref) {
  const s = EXT[size] || EXT.small;
  const c = COLORS[color] || COLORS['primary-container'];
  return (
    <Fab ref={ref} variant="extended"
      sx={{ height: s.h, minHeight: 0, paddingInlineStart: s.ps / 4, paddingInlineEnd: s.pe / 4, borderRadius: s.r + 'px',
        bgcolor: c[0], color: c[1], typography: s.t, gap: 2,
        ...stateLayer({ bgcolor: c[0], color: c[1] }, { hover: { boxShadow: 4 } }), ...sx }}
      {...rest}>{icon ? <EntIcon name={icon} size={s.i} /> : null}{children}</Fab>
  );
});

export function EntFabMenu({ actions = [], color = 'primary-container', label = 'Create', sx, ...rest }: EntFabMenuProps) {
  const [open, setOpen] = React.useState(false);
  const c = COLORS[color] || COLORS['primary-container'];
  return (
    <Box sx={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2, position: 'relative', ...sx }} {...rest}>
      <Backdrop open={open} onClick={() => setOpen(false)} sx={{ bgcolor: theme => theme.vars.palette.m3.scrim, opacity: '0.32 !important', zIndex: 999 }} />
      {open ? (
        <Box role="menu" sx={{ display: 'flex', flexDirection: 'column', gap: 2, zIndex: 1000 }}>
          {actions.slice(0, 6).map((a, i) => (
            <Fab key={a.value} role="menuitem" variant="extended" onClick={() => setOpen(false)}
              sx={{ height: 56, minHeight: 0, gap: 2, paddingInline: 6, bgcolor: c[0], color: c[1], typography: 'labelLarge',
                boxShadow: 1, ...stateLayer({ bgcolor: c[0], color: c[1] }),
                animation: 'md-fab-in var(--md-sys-motion-duration-medium4) var(--md-sys-motion-easing-emphasized-decelerate) both',
                animationDelay: (i * 20) + 'ms' }}>
              {a.icon ? <EntIcon name={a.icon} size={24} /> : null}{a.label}
            </Fab>
          ))}
        </Box>
      ) : null}
      <Box sx={{ zIndex: 1000 }}>
        <EntFab icon={open ? 'close' : 'add'} label={open ? 'Close menu' : label} color={color} onClick={() => setOpen(o => !o)} />
      </Box>
      <style>{'@keyframes md-fab-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}'}</style>
    </Box>
  );
}
