import * as React from 'react';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormHelperText from '@mui/material/FormHelperText';

/** Built on MUI Checkbox + FormControlLabel. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Checkbox — one or more independent options, or a single deferred setting applied on Save (DESIGN.md §3.7).
 * Always paired with a clickable label. Use a switch for a setting that applies instantly.
 */
export interface EntCheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'style'> {
  checked?: boolean;
  /** Parent "select all" state; renders the horizontal bar and aria-checked="mixed". */
  indeterminate?: boolean;
  /** Error styling. Never the only error cue — always add message text. */
  error?: boolean;
  label?: string;
  supportingText?: string;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}

// DESIGN.md §3.7 — MUI Checkbox + FormControlLabel. Native input; indeterminate sets aria-checked="mixed".
export function EntCheckbox({ checked = false, indeterminate = false, error = false, disabled = false, label, supportingText, onChange, sx, ...rest }: EntCheckboxProps) {
  const box = (
    <Checkbox checked={checked} indeterminate={indeterminate} disabled={disabled} onChange={onChange}
      color={error ? 'error' : 'primary'} inputProps={{ 'aria-invalid': error || undefined }}
      sx={{ color: error ? 'error.main' : 'm3.onSurfaceVariant', '& .MuiSvgIcon-root': { fontSize: 24 },
        // M3 publishes touch-target-size 48px for selection controls (see _md-comp-switch.scss).
        // MUI's checkbox root is 46×46, so the native input is expanded to a centred 48×48 without
        // touching the 24dp glyph or the state layer.
        '& input': { position: 'absolute', insetBlockStart: '50%', insetInlineStart: '50%', transform: 'translate(-50%, -50%)', width: 48, height: 48, margin: 0 },
        ...sx }} {...rest} />
  );
  if (!label) return box;
  return (
    <Box sx={{ minHeight: 48, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      <FormControlLabel control={box} label={label} disabled={disabled}
        sx={{ marginInline: 0, gap: 2, '& .MuiFormControlLabel-label': { typography: 'bodyLarge', color: 'm3.onSurface' } }} />
      {supportingText ? <FormHelperText error={error} sx={{ marginInlineStart: '48px', marginBlockStart: 0, typography: 'bodySmall' }}>{supportingText}</FormHelperText> : null}
    </Box>
  );
}
