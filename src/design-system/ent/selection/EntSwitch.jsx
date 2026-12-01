'use client';

import React from 'react';
import { Box, Switch, Typography } from '@mui/material';

// DESIGN.md §3.21 — MUI Switch themed to the M3 52×32 track and 16 / 24 dp handle. Label at the row start.
export function EntSwitch({ checked = false, disabled = false, label, supportingText, icons = true, onChange, sx, ...rest }) {
  // The visible label must be programmatically associated with the input, or screen readers announce
  // an unnamed switch. Found by audit/verifyCompliance.js — the label looked right and was not wired.
  // PORT FIX: conditional hook (React 17 fallback) removed — see EntDialog. React 18 always has useId.
  const uid = React.useId();
  const inputId = 'ent-switch-' + uid;
  const control = (
    <Box sx={{ position: 'relative', display: 'inline-flex', flex: '0 0 auto' }}>
      {/* MUI 9: inputProps was removed in favour of slotProps.input. */}
      <Switch checked={checked} disabled={disabled} onChange={onChange} disableRipple slotProps={{ input: { role: 'switch', id: inputId, 'aria-label': label ? undefined : rest['aria-label'] } }}
        sx={{
          width: 52, height: 32, padding: 0, overflow: 'visible',
          '& .MuiSwitch-switchBase': {
            padding: 0, margin: '8px', transitionDuration: 'var(--md-sys-motion-duration-short4)',
            '&.Mui-checked': {
              transform: 'translateX(20px)', margin: '4px', color: 'primary.contrastText',
              '& + .MuiSwitch-track': { bgcolor: 'primary.main', opacity: 1, borderColor: 'transparent' },
              '& .MuiSwitch-thumb': { width: 24, height: 24 },
            },
          },
          '& .MuiSwitch-thumb': {
            width: 16, height: 16, boxShadow: 'none', bgcolor: checked ? 'primary.contrastText' : 'm3.outline',
            transition: 'width var(--md-sys-motion-duration-short4) var(--md-sys-motion-easing-standard), height var(--md-sys-motion-duration-short4) var(--md-sys-motion-easing-standard)',
          },
          '& .MuiSwitch-track': {
            borderRadius: '1000px', bgcolor: 'm3.surfaceContainerHighest', opacity: 1,
            border: '2px solid', borderColor: 'm3.outline', boxSizing: 'border-box',
          },
          // Measured from material-web tokens/_md-comp-switch.scss: touch-target-size is 48px. The
          // visual track stays 52×32 — the target is an overlay, so the hit area is expanded on the
          // input itself rather than by growing the layout box (which would shift every switch row).
          '& .MuiSwitch-input': { insetBlockStart: -8, height: 48 },
          ...sx,
        }}
        {...rest} />
      {icons && checked ? (
        <span className="material-symbols-rounded" aria-hidden="true"
          style={{ position: 'absolute', insetInlineEnd: 8, insetBlockStart: 8, fontSize: 16, width: 16, height: 16, pointerEvents: 'none', color: 'var(--md-palette-primary-onContainer)' }}>check</span>
      ) : null}
    </Box>
  );
  if (!label) return control;
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 4, minHeight: 48, width: '100%' }}>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography component="label" htmlFor={inputId} sx={{ display: 'block', typography: 'bodyLarge', color: disabled ? 'text.disabled' : 'm3.onSurface' }}>{label}</Typography>
        {supportingText ? <Typography sx={{ typography: 'bodySmall', color: 'm3.onSurfaceVariant' }}>{supportingText}</Typography> : null}
      </Box>
      {control}
    </Box>
  );
}
