'use client';

import React from 'react';
import { Autocomplete, Box, InputBase, Paper, Typography } from '@mui/material';
import { EntIcon } from '../icon/EntIcon';
import { EntIconButton } from '../actions/EntIconButton';

// DESIGN.md §3.17 — MUI Autocomplete (freeSolo) with an InputBase rendering the M3 bar. Combobox pattern.
export function EntSearch({ label = 'Search', value = '', placeholder, suggestions = [], resultCount, onChange, onClear, trailing, width = 360, sx, ...rest }) {
  return (
    <Box role="search" sx={{ width, maxWidth: '100%', ...sx }}>
      <Autocomplete
        freeSolo openOnFocus options={suggestions}
        getOptionLabel={o => (typeof o === 'string' ? o : o.label)}
        inputValue={value}
        onInputChange={(e, v, reason) => { if (reason === 'input' && onChange) onChange({ target: { value: v } }); }}
        // MUI 9: PaperComponent was removed in favour of slots.paper.
        slots={{ paper: props => (
          <Paper elevation={3} sx={{ bgcolor: 'm3.surfaceContainerHigh', borderRadius: 'var(--md-sys-shape-corner-extra-large)', overflow: 'hidden', marginBlockStart: 1 }}>
            {resultCount != null ? <Typography aria-live="polite" sx={{ typography: 'bodySmall', color: 'm3.onSurfaceVariant', padding: '4px 16px' }}>{resultCount + ' results'}</Typography> : null}
            {props.children}
          </Paper>
        ) }}
        renderOption={(props, option) => {
          // MUI 9 puts `key` inside the props object; React warns when a props object containing `key` is spread into JSX.
          // Port: string options (the showcase passes plain strings) fall back to the string as their label.
          const { key, ...liProps } = props;
          const text = typeof option === 'string' ? option : option.label;
          return (
            <li {...liProps} key={option.value != null ? option.value : key} style={{ minHeight: 56, display: 'flex', alignItems: 'center', gap: 16, paddingInline: 16 }}>
              <EntIcon name={option.recent ? 'history' : 'search'} size={24} color="var(--md-palette-m3-onSurfaceVariant)" />
              <span className="md-truncate">{text}</span>
            </li>
          );
        }}
        // MUI 9: renderInput params are { slotProps: { input, htmlInput } } instead of { InputProps, inputProps }.
        renderInput={params => (
          <Box ref={params.slotProps.input.ref}
            sx={{ display: 'flex', alignItems: 'center', gap: 3, height: 56, paddingInlineStart: 4, paddingInlineEnd: 2, bgcolor: 'm3.surfaceContainerHigh', borderRadius: '1000px' }}>
            <EntIcon name="search" size={24} color="var(--md-palette-m3-onSurface)" />
            <InputBase type="search" placeholder={placeholder || label}
              inputProps={{ ...params.slotProps.htmlInput, 'aria-label': label }}
              sx={{ flex: 1, minWidth: 0, alignSelf: 'stretch', typography: 'bodyLarge', color: 'm3.onSurface',
                // Fill the 56dp bar: without this the input is 32dp tall and the rest of the bar is
                // dead space that looks clickable but does not focus the field.
                '& .MuiInputBase-input': { height: '100%', paddingBlock: 0 } }} />
            {value ? <EntIconButton icon="close" label="Clear search" onClick={onClear} /> : null}
            {trailing}
          </Box>
        )}
        {...rest} />
    </Box>
  );
}
