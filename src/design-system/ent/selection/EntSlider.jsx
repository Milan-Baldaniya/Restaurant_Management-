'use client';

import React from 'react';
import { Box, Slider, Typography } from '@mui/material';

// DESIGN.md §3.19 — MUI Slider on the M3 expressive geometry: 16 dp track, 4×44 handle, 48 dp target.
export function EntSlider({ value = 50, min = 0, max = 100, step = 1, label, valueText, disabled = false, showStops = false, onChange, sx, ...rest }) {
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
          sx={{ // The wrapping Box is layout; MUI binds pointer events to the Slider root, so the
            // target has to live here. 16dp track + 16px block padding = the 48dp M3 target.
            paddingBlock: '16px', boxSizing: 'border-box',
            '& .MuiSlider-mark': { width: 4, height: 4, borderRadius: '50%', bgcolor: 'secondary.onContainer', opacity: 1 },
            '& .MuiSlider-markActive': { bgcolor: 'primary.contrastText' }, ...sx }} {...rest} />
      </Box>
    </Box>
  );
}
