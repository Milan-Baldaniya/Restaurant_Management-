import * as React from 'react';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Dialog from '@mui/material/Dialog';
import Paper from '@mui/material/Paper';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { EntIcon } from './EntIcon';
import { EntButton } from './EntButton';
import { EntIconButton } from './EntIconButton';

/** Built on MUI Paper / Dialog (production: @mui/x-date-pickers). MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Date picker — docked (desktop, anchored to the field), modal (compact windows) or modal input (DESIGN.md §3.9).
 * Always paired with a typable text field; the calendar is an accelerator, never the only entry path.
 */
export interface EntDatePickerProps extends React.HTMLAttributes<HTMLDivElement> {
  open?: boolean;
  variant?: 'docked' | 'modal';
  /** Header month label, e.g. "August 2026". */
  month?: string;
  selected?: number;
  /** Weekday index the 1st falls on, 0 = Sunday. */
  firstDayOffset?: number;
  days?: number;
  today?: number;
  onSelect?: (day: number) => void;
  onClose?: () => void;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}

/** Time picker — dial form, 12 or 24 hour, with a keyboard-entry switch (DESIGN.md §3.9). */
export interface EntTimePickerProps extends React.HTMLAttributes<HTMLDivElement> {
  open?: boolean;
  hour?: number;
  minute?: number;
  period?: 'AM' | 'PM';
  format?: 12 | 24;
  onClose?: () => void;
}

// DESIGN.md §3.9 — docked / modal date picker and the dial time picker, on MUI Paper / Dialog / ButtonBase.
// Production equivalent: @mui/x-date-pickers DatePicker / TimePicker with this same theming.
const DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function EntDatePicker({ open = true, variant = 'docked', month = 'August 2026', selected = 12, firstDayOffset = 6, days = 31, today = 8, onSelect, onClose, sx, ...rest }: EntDatePickerProps) {
  if (!open) return null;
  const cells = [];
  for (let i = 0; i < firstDayOffset; i++) cells.push(null);
  for (let d = 1; d <= days; d++) cells.push(d);

  const surface = (
    <Paper elevation={3} sx={{ width: variant === 'docked' ? 328 : 360, bgcolor: 'm3.surfaceContainerHigh', borderRadius: 'var(--md-sys-shape-corner-extra-large)', padding: 3, ...sx }} {...rest}>
      {variant === 'modal' ? (
        <Box sx={{ padding: 3, paddingBlockEnd: 4 }}>
          <Typography sx={{ typography: 'labelMedium', color: 'm3.onSurfaceVariant' }}>Select date</Typography>
          <Typography sx={{ typography: 'headlineLarge' }}>{'Aug ' + selected + ', 2026'}</Typography>
        </Box>
      ) : null}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 56, paddingInline: 3 }}>
        <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, typography: 'labelLarge', fontWeight: 500 }}>
          {month}<EntIcon name="arrow_drop_down" size={20} />
        </Box>
        <Box sx={{ display: 'inline-flex' }}>
          <EntIconButton icon="chevron_left" label="Previous month" />
          <EntIconButton icon="chevron_right" label="Next month" />
        </Box>
      </Box>
      <Box role="grid" aria-label={month} sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
        {DOW.map((d, i) => <Box key={i} role="columnheader" sx={{ height: 48, display: 'grid', placeItems: 'center', typography: 'bodyLarge' }}>{d}</Box>)}
        {cells.map((d, i) => (
          <Box key={i} role="gridcell" sx={{ height: 48, display: 'grid', placeItems: 'center' }}>
            {d ? (
              <ButtonBase aria-selected={d === selected} onClick={() => onSelect && onSelect(d)}
                sx={{ width: 40, height: 40, borderRadius: '1000px', typography: 'bodyLarge',
                  border: d === today && d !== selected ? '1px solid' : 'none', borderColor: 'primary.main',
                  bgcolor: d === selected ? 'primary.main' : 'transparent',
                  color: d === selected ? 'primary.contrastText' : d === today ? 'primary.main' : 'm3.onSurface' }}>{d}</ButtonBase>
            ) : null}
          </Box>
        ))}
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, paddingBlockStart: 2 }}>
        <EntButton variant="text" onClick={onClose}>Cancel</EntButton>
        <EntButton variant="text" onClick={onClose}>OK</EntButton>
      </Box>
    </Paper>
  );

  if (variant === 'modal') return (
    <Dialog open={open} onClose={onClose}
      PaperProps={{
        // Same §3.10.4 contract as EntDialog — this variant is a MUI Dialog too. There is no
        // DialogTitle here, so the surface is named with aria-label rather than aria-labelledby.
        role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Select date', 'aria-labelledby': null,
        sx: { bgcolor: 'transparent', boxShadow: 'none', margin: 0 },
      }}>{surface}</Dialog>
  );
  return surface;
}

export function EntTimePicker({ open = true, hour = 10, minute = 30, period = 'AM', format = 12, onClose, sx, ...rest }: EntTimePickerProps) {
  if (!open) return null;
  const field = (v, active, label) => (
    <Box aria-label={label} sx={{ width: 96, height: 80, display: 'grid', placeItems: 'center', borderRadius: 'var(--md-sys-shape-corner-small)',
      border: active ? '2px solid' : 'none', borderColor: 'primary.main',
      bgcolor: active ? 'primary.container' : 'm3.surfaceContainerHighest',
      color: active ? 'primary.onContainer' : 'm3.onSurface', typography: 'displayMedium', lineHeight: 1 }}>
      {String(v).padStart(2, '0')}
    </Box>
  );
  return (
    <Paper elevation={3} sx={{ width: 328, bgcolor: 'm3.surfaceContainerHigh', borderRadius: 'var(--md-sys-shape-corner-extra-large)', padding: 6, display: 'flex', flexDirection: 'column', gap: 4, ...sx }} {...rest}>
      <Typography sx={{ typography: 'labelMedium', color: 'm3.onSurfaceVariant' }}>Select time</Typography>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        {field(hour, true, 'Hour')}
        <Typography sx={{ typography: 'displayMedium', lineHeight: 1 }}>:</Typography>
        {field(minute, false, 'Minute')}
        {format === 12 ? (
          <ToggleButtonGroup orientation="vertical" exclusive value={period}
            sx={{ marginInlineStart: 3, width: 52, height: 80, borderRadius: 'var(--md-sys-shape-corner-small)',
              '& .MuiToggleButton-root': { height: 40, minWidth: 0, typography: 'titleMedium', '&.Mui-selected': { bgcolor: 'tertiary.container', color: 'tertiary.onContainer' } } }}>
            <ToggleButton value="AM">AM</ToggleButton>
            <ToggleButton value="PM">PM</ToggleButton>
          </ToggleButtonGroup>
        ) : null}
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <EntIconButton icon="keyboard" label="Switch to keyboard input" />
        <Box sx={{ display: 'inline-flex', gap: 2 }}>
          <EntButton variant="text" onClick={onClose}>Cancel</EntButton>
          <EntButton variant="text" onClick={onClose}>OK</EntButton>
        </Box>
      </Box>
    </Paper>
  );
}
