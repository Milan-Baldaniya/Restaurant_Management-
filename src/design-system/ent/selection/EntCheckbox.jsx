'use client';

import React from 'react';
import { Box, Checkbox, FormControlLabel, FormHelperText } from '@mui/material';

// DESIGN.md §3.7 — MUI Checkbox + FormControlLabel. Native input; indeterminate sets aria-checked="mixed".
export function EntCheckbox({ checked = false, indeterminate = false, error = false, disabled = false, label, supportingText, onChange, sx, ...rest }) {
  const box = (
    <Checkbox checked={checked} indeterminate={indeterminate} disabled={disabled} onChange={onChange}
      // MUI 9: inputProps was removed in favour of slotProps.input.
      color={error ? 'error' : 'primary'} slotProps={{ input: { 'aria-invalid': error || undefined } }}
      sx={{ color: error ? 'error.main' : 'm3.onSurfaceVariant', '& .MuiSvgIcon-root': { fontSize: 24 },
        // M3 publishes touch-target-size 48px for selection controls (see _md-comp-switch.scss).
        // MUI's checkbox root is 46×46, so the native input is expanded to a centred 48×48 without
        // touching the 24dp glyph or the state layer.
        '& input': { position: 'absolute', insetBlockStart: '50%', insetInlineStart: '50%', transform: 'translate(-50%, -50%)', width: 48, height: 48, margin: 0 },
      // HIT-TARGET #67 (owner-ruled 2026-08-10): extend the INTERACTIVE target to 48dp
      // without changing the drawn 18dp box. The native input is stretched over a
      // centred 48x48 area — same technique EntRadio already used. Do not replace this
      // with padding on the container: that would change the visual size.
      '& input': { position: 'absolute', insetBlockStart: '50%', insetInlineStart: '50%', transform: 'translate(-50%, -50%)', width: 48, height: 48, margin: 0, cursor: 'pointer' },
        ...sx }} {...rest} />
  );
  if (!label) return box; // target is 48dp via the input overlay above, even unlabelled
  return (
    <Box sx={{ minHeight: 48, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      <FormControlLabel control={box} label={label} disabled={disabled}
        sx={{ marginInline: 0, gap: 2, '& .MuiFormControlLabel-label': { typography: 'bodyLarge', color: 'm3.onSurface' } }} />
      {supportingText ? <FormHelperText error={error} sx={{ marginInlineStart: '48px', marginBlockStart: 0, typography: 'bodySmall' }}>{supportingText}</FormHelperText> : null}
    </Box>
  );
}
