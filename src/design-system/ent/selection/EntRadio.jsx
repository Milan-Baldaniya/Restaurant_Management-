'use client';

import React from 'react';
import { FormControl, FormControlLabel, FormHelperText, FormLabel, Radio, RadioGroup } from '@mui/material';

// DESIGN.md §3.16 — MUI Radio + FormControlLabel; the group is a real fieldset/legend via FormControl/FormLabel.
export function EntRadio({ checked = false, disabled = false, error = false, label, name, value, onChange, sx, ...rest }) {
  const control = (
    <Radio checked={checked} name={name} value={value} disabled={disabled} onChange={onChange} color={error ? 'error' : 'primary'}
      sx={{ color: error ? 'error.main' : 'm3.onSurfaceVariant', '& .MuiSvgIcon-root': { fontSize: 20 },
        // 48dp touch target, same treatment as checkbox and switch — expand the native input, leave
        // the 20dp glyph and the state layer alone.
        '& input': { position: 'absolute', insetBlockStart: '50%', insetInlineStart: '50%', transform: 'translate(-50%, -50%)', width: 48, height: 48, margin: 0 },
        ...sx }} {...rest} />
  );
  if (!label) return control;
  return (
    <FormControlLabel control={control} label={label} disabled={disabled}
      sx={{ marginInline: 0, gap: 2, minHeight: 48, '& .MuiFormControlLabel-label': { typography: 'bodyLarge', color: 'm3.onSurface' } }} />
  );
}

export function EntRadioGroup({ legend, error = false, helperText, children, sx, ...rest }) {
  return (
    <FormControl component="fieldset" error={error} sx={{ ...sx }} {...rest}>
      {legend ? <FormLabel component="legend" sx={{ typography: 'titleSmall', color: 'm3.onSurfaceVariant', marginBlockEnd: 2, '&.Mui-focused': { color: 'm3.onSurfaceVariant' } }}>{legend}</FormLabel> : null}
      <RadioGroup>{children}</RadioGroup>
      {helperText ? <FormHelperText sx={{ typography: 'bodySmall', marginInline: 0 }}>{helperText}</FormHelperText> : null}
    </FormControl>
  );
}
