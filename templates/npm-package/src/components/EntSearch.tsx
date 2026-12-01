import * as React from 'react';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import InputBase from '@mui/material/InputBase';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { EntIcon } from './EntIcon';
import { EntIconButton } from './EntIconButton';

/** Built on MUI Autocomplete + InputBase. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Search bar and its search view (DESIGN.md §3.17). Persistent on data-heavy pages, in the app bar region.
 * Debounce at ~250 ms; show recent searches on focus before typing; keep the query after submitting;
 * "/" focuses it. Never hide search behind an icon on a data-heavy screen.
 */
export interface EntSearchProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'style'> {
  /** Accessible name, e.g. "Search invoices". */
  label?: string;
  value?: string;
  /** Suggestions; recent ones render the history glyph. */
  suggestions?: Array<{ value: string; label: string; recent?: boolean }>;
  /** Announced politely as "N results". */
  resultCount?: number;
  onClear?: () => void;
  /** Optional avatar or filter control at the end of the bar. */
  trailing?: React.ReactNode;
  /** 360 dp docked default. */
  width?: number | string;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}

// DESIGN.md §3.17 — MUI Autocomplete (freeSolo) with an InputBase rendering the M3 bar. Combobox pattern.
export function EntSearch({ label = 'Search', value = '', placeholder, suggestions = [], resultCount, onChange, onClear, trailing, width = 360, sx, ...rest }: EntSearchProps) {
  return (
    <Box role="search" sx={{ width, maxWidth: '100%', ...sx }}>
      <Autocomplete
        freeSolo openOnFocus options={suggestions}
        getOptionLabel={o => (typeof o === 'string' ? o : o.label)}
        inputValue={value}
        onInputChange={(e, v, reason) => { if (reason === 'input' && onChange) onChange({ target: { value: v } }); }}
        PaperComponent={props => (
          <Paper elevation={3} sx={{ bgcolor: 'm3.surfaceContainerHigh', borderRadius: 'var(--md-sys-shape-corner-extra-large)', overflow: 'hidden', marginBlockStart: 1 }}>
            {resultCount != null ? <Typography aria-live="polite" sx={{ typography: 'bodySmall', color: 'm3.onSurfaceVariant', padding: '4px 16px' }}>{resultCount + ' results'}</Typography> : null}
            {props.children}
          </Paper>
        )}
        renderOption={(props, option) => (
          <li {...props} key={option.value} style={{ minHeight: 56, display: 'flex', alignItems: 'center', gap: 16, paddingInline: 16 }}>
            <EntIcon name={option.recent ? 'history' : 'search'} size={24} color="var(--md-palette-m3-onSurfaceVariant)" />
            <span className="md-truncate">{option.label}</span>
          </li>
        )}
        renderInput={params => (
          <Box ref={params.InputProps.ref}
            sx={{ display: 'flex', alignItems: 'center', gap: 3, height: 56, paddingInlineStart: 4, paddingInlineEnd: 2, bgcolor: 'm3.surfaceContainerHigh', borderRadius: '1000px' }}>
            <EntIcon name="search" size={24} color="var(--md-palette-m3-onSurface)" />
            <InputBase type="search" placeholder={placeholder || label}
              inputProps={{ ...params.inputProps, 'aria-label': label }}
              sx={{ flex: 1, minWidth: 0, alignSelf: 'stretch', typography: 'bodyLarge', color: 'm3.onSurface',
                '& .MuiInputBase-input': { height: '100%', paddingBlock: 0 } }} />
            {value ? <EntIconButton icon="close" label="Clear search" onClick={onClear} /> : null}
            {trailing}
          </Box>
        )}
        {...rest} />
    </Box>
  );
}
