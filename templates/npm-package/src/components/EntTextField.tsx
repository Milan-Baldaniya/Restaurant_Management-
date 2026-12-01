import * as React from 'react';
import Box from '@mui/material/Box';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { EntIcon } from './EntIcon';

/** Built on MUI TextField. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Text field — filled (default for dense enterprise forms) or outlined (on surface-container backgrounds
 * and inside cards). Pick one variant per application and stay with it (DESIGN.md §3.23).
 * A persistent label is mandatory; placeholders are examples, never labels.
 * States: enabled, hovered, focused, error, disabled — there is no pressed state.

 */
export interface EntTextFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'style'> {
  variant?: 'filled' | 'outlined';
  /** Required persistent label. */
  label: string;
  /** An example of the expected value — never the only source of a format hint. */
  placeholder?: string;
  /** Format expectations, shown before the user types. */
  supportingText?: string;
  error?: boolean;
  /** Rendered in the DOM (never a tooltip); states what is wrong, then the fix. */
  errorText?: string;
  leadingIcon?: string;
  trailingIcon?: string;
  multiline?: boolean;
  rows?: number;
  /** Renders an end-aligned character counter. */
  counterMax?: number;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}

// DESIGN.md §3.23 — MUI TextField, filled or outlined. Persistent label is required by the type contract;
// errors wire aria-invalid + aria-describedby through MUI. Text fields have no pressed state.
export function EntTextField({
  variant = 'filled', label, value = '', placeholder, supportingText, error = false, errorText, disabled = false,
  leadingIcon, trailingIcon, required = false, multiline = false, rows = 3, counterMax, onChange, sx, ...rest
}: EntTextFieldProps) {
  const help = error ? (errorText || supportingText) : supportingText;
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 0, ...sx }}>
      <TextField
        variant={variant} label={label} value={value} placeholder={placeholder} onChange={onChange}
        error={error} disabled={disabled} required={required} multiline={multiline} rows={multiline ? rows : undefined}
        helperText={help} fullWidth
        InputProps={{
          startAdornment: leadingIcon
            ? <InputAdornment position="start"><EntIcon name={leadingIcon} size={24} color="var(--md-palette-m3-onSurfaceVariant)" /></InputAdornment>
            : undefined,
          endAdornment: error
            ? <InputAdornment position="end"><EntIcon name="error" size={24} color="var(--md-palette-error-main)" /></InputAdornment>
            : trailingIcon
              ? <InputAdornment position="end"><EntIcon name={trailingIcon} size={24} color="var(--md-palette-m3-onSurfaceVariant)" /></InputAdornment>
              : undefined,
        }}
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
