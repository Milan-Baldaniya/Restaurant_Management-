import * as React from 'react';
import Box from '@mui/material/Box';
import Switch from '@mui/material/Switch';
import Typography from '@mui/material/Typography';

/** Built on MUI Switch. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Switch — toggles a single setting immediately (DESIGN.md §3.21). If the change needs a Save, use a checkbox.
 * Label what the switch controls, not its state: "Email notifications", not "Notifications on".
 */
export interface EntSwitchProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'style'> {
  checked?: boolean;
  label?: string;
  supportingText?: string;
  /** Check/close glyph in the handle — the recommended enterprise default; survives colour-blindness checks. */
  icons?: boolean;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}

// DESIGN.md §3.21 — MUI Switch themed to the M3 52×32 track and 16 / 24 dp handle. Label at the row start.
export function EntSwitch({ checked = false, disabled = false, label, supportingText, icons = true, onChange, sx, ...rest }: EntSwitchProps) {
  // The visible label must be programmatically associated with the input, or screen readers announce
  // an unnamed switch. Found by the compliance audit — the label looked right and was not wired.
  const uid = React.useId ? React.useId() : React.useMemo(() => 's' + Math.random().toString(36).slice(2, 8), []);
  const inputId = 'ent-switch-' + uid;
  const control = (
    <Box sx={{ position: 'relative', display: 'inline-flex', flex: '0 0 auto' }}>
      <Switch checked={checked} disabled={disabled} onChange={onChange} disableRipple inputProps={{ role: 'switch', id: inputId }}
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
