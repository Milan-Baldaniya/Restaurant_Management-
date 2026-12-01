import * as React from 'react';
import Box from '@mui/material/Box';
import Slider from '@mui/material/Slider';
import Typography from '@mui/material/Typography';

/** Built on MUI Slider. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Slider — a value from a range where immediate, relative adjustment matters (DESIGN.md §3.19).
 * Enterprise default: pair with a numeric text field whenever accuracy matters. Never fewer than ~5 possible values.
 */
export interface EntSliderProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'style'> {
  value?: number;
  min?: number;
  max?: number;
  step?: number;
  label?: string;
  /** Formatted value for display and aria-valuetext — "$1,200", not "1200". */
  valueText?: string | number;
  /** Discrete stop dots, for enumerable values. */
  showStops?: boolean;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}

// DESIGN.md §3.19 — MUI Slider on the M3 expressive geometry: 16 dp track, 4×44 handle, 48 dp target.
export function EntSlider({ value = 50, min = 0, max = 100, step = 1, label, valueText, disabled = false, showStops = false, onChange, sx, ...rest }: EntSliderProps) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      {label ? (
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Typography sx={{ typography: 'labelLarge', color: 'm3.onSurface' }}>{label}</Typography>
          <Typography className="md-tabular" sx={{ typography: 'bodyMedium', color: 'm3.onSurfaceVariant' }}>{valueText != null ? valueText : value}</Typography>
        </Box>
      ) : null}
      <Box sx={{ height: 48, display: 'flex', alignItems: 'center' }}>
        <Slider value={value} min={min} max={max} step={step} disabled={disabled} marks={showStops}
          onChange={(e, v) => { if (onChange) onChange({ target: { value: v } }); }}
          aria-label={label} getAriaValueText={() => (valueText != null ? String(valueText) : String(value))}
          sx={{ paddingBlock: '16px', boxSizing: 'border-box',
            '& .MuiSlider-mark': { width: 4, height: 4, borderRadius: '50%', bgcolor: 'secondary.onContainer', opacity: 1 },
            '& .MuiSlider-markActive': { bgcolor: 'primary.contrastText' }, ...sx }} {...rest} />
      </Box>
    </Box>
  );
}
