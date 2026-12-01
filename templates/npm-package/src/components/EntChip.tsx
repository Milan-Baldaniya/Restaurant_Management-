import * as React from 'react';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import { EntIcon } from './EntIcon';
import { stateLayer } from '../internal/stateLayer';

/** Built on MUI Chip. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Chip — a compact element representing an input, attribute or action (DESIGN.md §3.8).
 * Four types: assistive, filter, input, suggestion. Never a primary button, never navigation,
 * never read-only status (use a status label with an icon). Labels are 1-2 words and never truncate.
 */
export interface EntChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** The kit names the contextual-action type "Assistive", not "Assist". */
  type?: 'assistive' | 'filter' | 'input' | 'suggestion';
  label: string;
  /** Leading Material Symbols glyph, 18 dp. */
  icon?: string;
  /** Monogram text for an input chip's avatar slot. */
  avatar?: string;
  /** Filter/input/suggestion selection — renders the mandatory leading check. */
  selected?: boolean;
  /** Elevated style: surface-container-low + elevation 1 instead of the 1 dp outline. */
  elevated?: boolean;
  /** Input chips only — renders a separately labelled remove control. */
  onRemove?: () => void;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}

/** Chip set. Multiple-rows overflow in expanded windows so no chip is hidden; scrollable is reserved for compact. */
export interface EntChipGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  layout?: 'single-row' | 'multiple-rows';
  label: string;
}

// DESIGN.md §3.8 — MUI Chip. 32 dp, corner small, label-large. The leading check on selection is mandatory.
export const EntChip = React.forwardRef<any, EntChipProps>(function EntChip({ type = 'filter', label, icon, avatar, selected = false, elevated = false, disabled = false, onRemove, onClick, sx, ...rest }, ref) {
  const showCheck = (type === 'filter' || type === 'input' || type === 'suggestion') && selected;
  // Measured from material-web tokens/_md-comp-suggestion-chip.scss: leading-space and trailing-space
  // are 16px, dropping to 8px on a side that carries an icon, with icon-label-space 8px. MUI ships a
  // flat 12px label padding, so every chip was wrong on both sides.
  const hasLead = !!(showCheck || icon || avatar);
  const hasTrail = type === 'input' && !!onRemove;
  const bg = selected ? 'secondary.container' : elevated ? 'm3.surfaceContainerLow' : 'transparent';
  return (
    <Chip
      ref={ref}
      label={label} clickable={!disabled} disabled={disabled} onClick={onClick}
      onDelete={type === 'input' && onRemove ? onRemove : undefined}
      deleteIcon={type === 'input' && onRemove
        ? <EntIcon name="close" size={20} decorative={false} label={'Remove ' + label} style={{ fontSize: 18, width: 18, height: 18 }} />
        : undefined}
      variant={selected || elevated ? 'filled' : 'outlined'}
      role={type === 'filter' ? 'checkbox' : undefined} aria-checked={type === 'filter' ? selected : undefined}
      icon={showCheck
        ? <EntIcon name="check" size={20} style={{ fontSize: 18, width: 18, height: 18 }} />
        : icon ? <EntIcon name={icon} size={20} style={{ fontSize: 18, width: 18, height: 18 }} /> : undefined}
      avatar={!showCheck && avatar
        ? <Avatar sx={{ bgcolor: 'primary.container', color: 'primary.onContainer', fontSize: 11, fontWeight: 500 }}>{avatar}</Avatar>
        : undefined}
      sx={{
        height: 32, borderRadius: 'var(--md-sys-shape-corner-small)', typography: 'labelLarge', fontWeight: 500,
        paddingInlineStart: hasLead ? '8px' : '16px', paddingInlineEnd: hasTrail ? '8px' : '16px',
        bgcolor: bg, color: selected ? 'secondary.onContainer' : 'm3.onSurfaceVariant',
        borderColor: 'm3.outline', boxShadow: elevated && !disabled ? 1 : 0,
        // Container pinned, interaction expressed as an 8/10% overlay of the label colour (§2.5).
        ...stateLayer({ bgcolor: bg, color: selected ? 'secondary.onContainer' : 'm3.onSurfaceVariant' }),
        '& .MuiChip-icon': { color: 'inherit', marginInlineStart: 0, marginInlineEnd: '8px' },
        '& .MuiChip-deleteIcon': { color: 'inherit', marginInlineStart: '8px', marginInlineEnd: 0 },
        '& .MuiChip-avatar': { marginInlineStart: 0, marginInlineEnd: '8px', width: 24, height: 24 },
        // Chip labels never truncate — the set wraps to more rows instead (§3.8.3).
        '& .MuiChip-label': { paddingInline: 0, overflow: 'visible', textOverflow: 'clip', whiteSpace: 'nowrap' },
        ...sx,
      }}
      {...rest} />
  );
});

export function EntChipGroup({ layout = 'multiple-rows', label, children, sx, ...rest }: EntChipGroupProps) {
  const scroll = layout === 'single-row';
  return (
    <Box role="group" aria-label={label}
      sx={{ display: 'flex', gap: 2, flexWrap: scroll ? 'nowrap' : 'wrap', overflowX: scroll ? 'auto' : 'visible', ...sx }}
      {...rest}>{children}</Box>
  );
}
