'use client';

import React from 'react';
import { ToggleButton, ToggleButtonGroup } from '@mui/material';
import { EntIcon } from '../icon/EntIcon';
import { stateLayerImage } from '../internal/stateLayer';

// DESIGN.md §3.4.8 — built on MUI ToggleButtonGroup / ToggleButton.
export function EntSegmentedButtons({ segments = [], value, onChange, multiple = false, label, density = 0, sx, ...rest }) {
  const height = 40 + density * 4;
  const sel = multiple ? (Array.isArray(value) ? value : []) : value;
  return (
    <ToggleButtonGroup
      exclusive={!multiple} value={sel} aria-label={label}
      onChange={(e, v) => { if (onChange && v !== null) onChange(v); }}
      sx={{ height, borderRadius: '1000px',
        '& .MuiToggleButton-root': { height, borderColor: 'm3.outline', color: 'm3.onSurface', textTransform: 'none',
          '&:first-of-type': { borderStartStartRadius: '1000px', borderEndStartRadius: '1000px' },
          '&:last-of-type': { borderStartEndRadius: '1000px', borderEndEndRadius: '1000px' } },
        // M3 selection is secondary-container, not MUI's neutral wash.
        '& .MuiToggleButton-root.Mui-selected': { bgcolor: 'secondary.container', color: 'secondary.onContainer' },
        // State layers written as CHILD selectors: '&&' only doubles the current nesting context, so
        // it cannot outrank MUI's '.Mui-selected:hover' (0,2,0) from inside '& .child'. These are
        // (0,3,0) and (0,4,0), which do.
        '& .MuiToggleButton-root.MuiToggleButton-root:hover':
          { backgroundColor: 'transparent', backgroundImage: stateLayerImage(8) },
        '& .MuiToggleButton-root.MuiToggleButton-root.Mui-selected:hover':
          { bgcolor: 'secondary.container', backgroundImage: stateLayerImage(8) },
        '& .MuiToggleButton-root.MuiToggleButton-root:active':
          { backgroundColor: 'transparent', backgroundImage: stateLayerImage(10) },
        '& .MuiToggleButton-root.MuiToggleButton-root.Mui-selected:active':
          { bgcolor: 'secondary.container', backgroundImage: stateLayerImage(10) },
        ...sx }}
      {...rest}
    >
      {segments.map(seg => {
        const on = multiple ? sel.indexOf(seg.value) > -1 : sel === seg.value;
        return (
          <ToggleButton key={seg.value} value={seg.value} disabled={seg.disabled} aria-label={seg.label} sx={{ gap: 2, paddingInline: 3 }}>
            {on ? <EntIcon name="check" size={20} /> : seg.icon ? <EntIcon name={seg.icon} size={20} /> : null}
            {seg.label}
          </ToggleButton>
        );
      })}
    </ToggleButtonGroup>
  );
}
