import * as React from 'react';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { EntIcon } from './EntIcon';
import { stateLayerImage } from '../internal/stateLayer';

/** Built on MUI ToggleButtonGroup / ToggleButton. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Segmented buttons — 2-5 connected options that switch a view or filter by one dimension (DESIGN.md §3.4.8).
 * Never for navigation (use tabs) and never above 5 options (use a menu or select).
 * The leading check icon on the selected segment is mandatory — selection is never colour alone.
 */
export interface EntSegment { value: string; label: string; icon?: string; disabled?: boolean }
export interface EntSegmentedButtonsProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  segments: EntSegment[];
  value?: string | string[];
  onChange?: (value: any) => void;
  multiple?: boolean;
  /** Required group name, e.g. "Time range". */
  label: string;
  /** The kit's segmented-button density ladder: 0 / -1 / -2 / -3. Each step removes 4 dp of height. */
  density?: 0 | -1 | -2 | -3;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}

// DESIGN.md §3.4.8 — built on MUI ToggleButtonGroup / ToggleButton.
export function EntSegmentedButtons({ segments = [], value, onChange, multiple = false, label, density = 0, sx, ...rest }: EntSegmentedButtonsProps) {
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
