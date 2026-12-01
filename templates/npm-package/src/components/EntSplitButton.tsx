import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonGroup from '@mui/material/ButtonGroup';
import ListItemIcon from '@mui/material/ListItemIcon';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import { EntIcon } from './EntIcon';
import { stateLayerImage } from '../internal/stateLayer';

/** Built on MUI ButtonGroup + Menu. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Split button — one directly actionable default action plus an attached chevron opening 2-5 variants
 * ("Save", with "Save and close", "Save as draft"). The default action never opens the menu (DESIGN.md §3.4.9).
 */
export interface EntSplitAction { value: string; label: string; icon?: string }
export interface EntSplitButtonProps extends React.HTMLAttributes<HTMLDivElement> {
  actions: EntSplitAction[];
  color?: 'filled' | 'tonal' | 'elevated' | 'outlined';
  size?: 'extra-small' | 'small' | 'medium' | 'large' | 'extra-large';
  /** Accessible name of the chevron part, e.g. "More save options". */
  menuLabel?: string;
  onAction?: (value: string) => void;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}

/** Button group — 2-5 equally weighted related buttons. Don't mix emphasis levels inside a group (DESIGN.md §3.4.2). */
export interface EntButtonGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 2 dp gap and shared inner corners instead of the standard 8 dp gap. */
  connected?: boolean;
  /** Required name for the set. */
  label: string;
}

// DESIGN.md §3.4.9 / §3.4.2 — built on MUI ButtonGroup + Menu.
const H = { 'extra-small': 32, small: 40, medium: 56, large: 96, 'extra-large': 136 };
const FILL = {
  filled:   { bgcolor: 'primary.main', color: 'primary.contrastText' },
  tonal:    { bgcolor: 'secondary.container', color: 'secondary.onContainer' },
  elevated: { bgcolor: 'm3.surfaceContainerLow', color: 'primary.main' },
  outlined: { color: 'primary.main', borderColor: 'm3.outline' },
};

export function EntSplitButton({ children, actions = [], color = 'filled', size = 'small', menuLabel = 'More options', onAction, sx, ...rest }: EntSplitButtonProps) {
  const [anchor, setAnchor] = React.useState(null);
  const h = H[size] || 40;
  const fill = FILL[color] || FILL.filled;
  const variant = color === 'outlined' ? 'outlined' : 'contained';
  return (
    <>
      <ButtonGroup variant={variant} disableElevation={color !== 'elevated'} aria-label={menuLabel}
        sx={{ height: h, borderRadius: '1000px', boxShadow: color === 'elevated' ? 1 : 0,
          '& .MuiButtonGroup-grouped': { height: h, ...fill },
          // Container pinned, interaction expressed as the M3 overlay. (0,3,0) beats MUI's
          // '.MuiButton-contained:hover' (0,2,0), which otherwise repaints this to primary.dark.
          '& .MuiButtonGroup-grouped.MuiButtonGroup-grouped:hover': { ...fill, backgroundImage: stateLayerImage(8) },
          '& .MuiButtonGroup-grouped.MuiButtonGroup-grouped:active': { ...fill, backgroundImage: stateLayerImage(10) },
          '& .MuiButtonGroup-grouped:first-of-type': { borderStartStartRadius: '1000px', borderEndStartRadius: '1000px', paddingInline: 4 },
          '& .MuiButtonGroup-grouped:last-of-type': { borderStartEndRadius: '1000px', borderEndEndRadius: '1000px', minWidth: 40, width: 40, paddingInline: 0 },
          ...sx }} {...rest}>
        <Button sx={{ typography: 'labelLarge', fontWeight: 500 }}>{children}</Button>
        <Button aria-label={menuLabel} aria-haspopup="menu" aria-expanded={!!anchor} onClick={e => setAnchor(e.currentTarget)}>
          <EntIcon name="arrow_drop_down" size={20} style={{ transform: anchor ? 'rotate(180deg)' : 'none', transition: 'transform var(--md-sys-motion-duration-short4) var(--md-sys-motion-easing-standard)' }} />
        </Button>
      </ButtonGroup>
      <Menu open={!!anchor} anchorEl={anchor} onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
        {actions.map(a => (
          <MenuItem key={a.value} onClick={() => { setAnchor(null); if (onAction) onAction(a.value); }}>
            {a.icon ? <ListItemIcon><EntIcon name={a.icon} size={24} /></ListItemIcon> : null}{a.label}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

export function EntButtonGroup({ connected = false, label, children, sx, ...rest }: EntButtonGroupProps) {
  return <Box role="group" aria-label={label} sx={{ display: 'inline-flex', gap: connected ? '2px' : 2, ...sx }} {...rest}>{children}</Box>;
}
