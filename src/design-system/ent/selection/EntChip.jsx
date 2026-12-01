'use client';

import React from 'react';
import { Avatar, Box, Chip } from '@mui/material';
import { EntIcon } from '../icon/EntIcon';
import { stateLayer } from '../internal/stateLayer';

// DESIGN.md §3.8 — MUI Chip. 32 dp, corner small, label-large. The leading check on selection is mandatory.
export const EntChip = React.forwardRef(function EntChip({ type = 'filter', label, icon, avatar, selected = false, elevated = false, disabled = false, onRemove, onClick, sx, ...rest }, ref) {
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
        height: 32,
        // HIT-TARGET #68 (owner-ruled 2026-08-10): the chip stays 32dp TALL visually; the
        // interactive target is extended to 48dp with a transparent centred overlay so the
        // row rhythm and chip size are untouched. M3 documents chips as a 48dp exception
        // carried through width/spacing — this makes that explicit rather than implied.
        position: 'relative',
        '&::before': { content: '""', position: 'absolute', insetInlineStart: 0, insetInlineEnd: 0, insetBlockStart: '50%', transform: 'translateY(-50%)', height: 48, minHeight: 48 },
        borderRadius: 'var(--md-sys-shape-corner-small)', typography: 'labelLarge', fontWeight: 500,
        paddingInlineStart: hasLead ? '8px' : '16px', paddingInlineEnd: hasTrail ? '8px' : '16px',
        bgcolor: bg, color: selected ? 'secondary.onContainer' : 'm3.onSurfaceVariant',
        borderColor: 'm3.outline', boxShadow: elevated && !disabled ? 1 : 0,
        // Container pinned, interaction expressed as an 8/10% overlay of the label colour (§2.5).
        ...stateLayer({ bgcolor: bg, color: selected ? 'secondary.onContainer' : 'm3.onSurfaceVariant' }),
        '& .MuiChip-icon': { color: 'inherit', marginInlineStart: 0, marginInlineEnd: '8px' },
        '& .MuiChip-deleteIcon': { color: 'inherit', marginInlineStart: '8px', marginInlineEnd: 0 },
        // Port: MUI 5 painted the chip avatar's initials grey-700 (light) / grey-300 (dark) through .MuiChip-avatar, which wins over the
        // Avatar's own sx colour; MUI 9 paints common black / white there. Pinned to the v5 values so the chip renders as the source does.
        '& .MuiChip-avatar': { marginInlineStart: 0, marginInlineEnd: '8px', width: 24, height: 24,
          color: 'var(--md-palette-grey-700)', '[data-mui-color-scheme="dark"] &': { color: 'var(--md-palette-grey-300)' } },
        // Chip labels never truncate — the set wraps to more rows instead (§3.8.3).
        '& .MuiChip-label': { paddingInline: 0, overflow: 'visible', textOverflow: 'clip', whiteSpace: 'nowrap' },
        ...sx,
      }}
      {...rest} />
  );
});

export function EntChipGroup({ layout = 'multiple-rows', label, children, sx, ...rest }) {
  const scroll = layout === 'single-row';
  return (
    <Box role="group" aria-label={label}
      sx={{ display: 'flex', gap: 2, flexWrap: scroll ? 'nowrap' : 'wrap', overflowX: scroll ? 'auto' : 'visible', ...sx }}
      {...rest}>{children}</Box>
  );
}
