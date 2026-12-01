import * as React from 'react';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormHelperText from '@mui/material/FormHelperText';
import FormLabel from '@mui/material/FormLabel';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';

/** Built on MUI Radio + FormControl / FormLabel / RadioGroup. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Radio button — exactly one option from a visible set of 2-7 mutually exclusive options (DESIGN.md §3.16).
 * Above ~7 options use a select; for on/off use a switch or checkbox.
 */
export interface EntRadioProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'style'> {
  checked?: boolean;
  error?: boolean;
  label?: string;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}

/** Radio group — renders a real fieldset + legend. The legend states what is being chosen. */
export interface EntRadioGroupProps extends React.FieldsetHTMLAttributes<HTMLFieldSetElement> {
  legend?: string;
}

// DESIGN.md §3.16 — MUI Radio + FormControlLabel; the group is a real fieldset/legend via FormControl/FormLabel.
export function EntRadio({ checked = false, disabled = false, error = false, label, name, value, onChange, sx, ...rest }: EntRadioProps) {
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

export function EntRadioGroup({ legend, error = false, helperText, children, sx, ...rest }: EntRadioGroupProps) {
  return (
    <FormControl component="fieldset" error={error} sx={{ ...sx }} {...rest}>
      {legend ? <FormLabel component="legend" sx={{ typography: 'titleSmall', color: 'm3.onSurfaceVariant', marginBlockEnd: 2, '&.Mui-focused': { color: 'm3.onSurfaceVariant' } }}>{legend}</FormLabel> : null}
      <RadioGroup>{children}</RadioGroup>
      {helperText ? <FormHelperText sx={{ typography: 'bodySmall', marginInline: 0 }}>{helperText}</FormHelperText> : null}
    </FormControl>
  );
}
