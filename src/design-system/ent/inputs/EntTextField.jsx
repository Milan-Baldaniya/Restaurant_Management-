'use client';

import React from 'react';
import { Box, InputAdornment, TextField, Typography } from '@mui/material';
import { EntIcon } from '../icon/EntIcon';

// DESIGN.md §3.23 — MUI TextField, filled or outlined. Persistent label is required by the type contract;
// errors wire aria-invalid + aria-describedby through MUI. Text fields have no pressed state.
export function EntTextField({
  variant = 'filled', label, value = '', placeholder, supportingText, error = false, errorText, disabled = false,
  leadingIcon, trailingIcon, required = false, multiline = false, rows = 3, counterMax, onChange, inputRef, sx, slotProps: slotOverrides, ...rest
}) {
  const help = error ? (errorText || supportingText) : supportingText;
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 0, ...sx }}>
      <TextField
        variant={variant} label={label} value={value} placeholder={placeholder} onChange={onChange}
        error={error} disabled={disabled} required={required} multiline={multiline} rows={multiline ? rows : undefined}
        helperText={help} fullWidth inputRef={inputRef}
        // MUI 9: TextField's InputProps was removed in favour of slotProps.input.
        // Caller-supplied slotProps are merged, not substituted, so passing e.g. htmlInput keeps the icons below.
        slotProps={{ ...slotOverrides, input: {
          startAdornment: leadingIcon
            ? <InputAdornment position="start"><EntIcon name={leadingIcon} size={24} color="var(--md-palette-m3-onSurfaceVariant)" /></InputAdornment>
            : undefined,
          endAdornment: error
            ? <InputAdornment position="end"><EntIcon name="error" size={24} color="var(--md-palette-error-main)" /></InputAdornment>
            : trailingIcon
              ? <InputAdornment position="end"><EntIcon name={trailingIcon} size={24} color="var(--md-palette-m3-onSurfaceVariant)" /></InputAdornment>
              : undefined,
          ...slotOverrides?.input,
        } }}
        sx={{
          '& .MuiInputBase-root': { minHeight: 56 },
          '& .MuiFilledInput-root:after': { borderBottomWidth: 3 },
          '& .MuiFormHelperText-root': { marginInline: '16px' },
          // Measured from material-web tokens/_md-comp-filled-text-field.scss: leading-space and
          // trailing-space are both 16px, and icon-input-space is 16px. MUI ships 12px (filled) and
          // 14px (outlined), so both variants were narrow before this override.
          '& .MuiFilledInput-root, & .MuiOutlinedInput-root': { paddingInlineStart: '16px', paddingInlineEnd: '16px' },
          '& .MuiFilledInput-input, & .MuiOutlinedInput-input': { paddingInlineStart: 0, paddingInlineEnd: 0 },
          '& .MuiInputAdornment-positionStart': { marginInlineEnd: '16px' },
          '& .MuiInputAdornment-positionEnd': { marginInlineStart: '16px' },
          // The floating label sits over the upper part of a filled field. On touch devices it
          // must not become the hit target: a tap anywhere in the field should reach the native
          // input and open the keyboard (especially important for the price field in edit dialogs).
          '& .MuiInputLabel-root': { pointerEvents: 'none' },
          '& .MuiInputBase-input': { userSelect: 'text', WebkitUserSelect: 'text', touchAction: 'manipulation' },
        }}
        {...rest} />
      {counterMax ? (
        <Typography className="md-tabular" sx={{ typography: 'bodySmall', color: 'm3.onSurfaceVariant', alignSelf: 'flex-end', paddingInlineEnd: '16px' }}>
          {String(value).length + '/' + counterMax}
        </Typography>
      ) : null}
    </Box>
  );
}
