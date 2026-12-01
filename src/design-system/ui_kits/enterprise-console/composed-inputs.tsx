'use client';

// Input-side composed equivalents: EntTextField (multiline / counter), EntSwitch, EntSlider,
// EntDatePicker, EntSearch. Built from M3* parts + --md-sys-* tokens; see PORT-NOTES.md §1.

import * as React from 'react';
import {
  M3Checkbox,
  M3CalendarCell,
  M3Icon,
  M3Slider,
  M3Switch,
  M3TextField,
} from '@/design-system';
import { KitButton, KitIconButton, typeScale } from './composed';

// ---------------------------------------------------------------------------------------------
// EntTextField -> M3TextField for the single-line variants. M3TextField has no multiline mode,
// no character counter and a fixed 210 dp width, so:
//   · `multiline` is composed locally (filled textarea, same geometry/roles as M3TextField filled)
//   · the counter is a sibling line, as in EntTextField
//   · width is overridden to fill the column (EntTextField was `fullWidth`)
// `onChange` receives the string (M3TextField's contract), not a DOM event.
// ---------------------------------------------------------------------------------------------
export interface KitTextFieldProps {
  variant?: 'filled' | 'outlined';
  label: string;
  value?: string;
  placeholder?: string;
  supportingText?: string;
  leadingIcon?: string;
  multiline?: boolean;
  rows?: number;
  counterMax?: number;
  onChange?: (value: string) => void;
  style?: React.CSSProperties;
}

function MultilineField({
  label,
  value,
  rows,
  onChange,
}: {
  label: string;
  value: string;
  rows: number;
  onChange?: (value: string) => void;
}) {
  const id = React.useId();
  const [focused, setFocused] = React.useState(false);
  return (
    <div
      style={{
        position: 'relative',
        boxSizing: 'border-box',
        width: '100%',
        paddingBlockStart: 7,
        paddingBlockEnd: 8,
        paddingInline: 16,
        background: 'var(--md-sys-color-surface-container-highest)',
        borderRadius: 'var(--md-sys-shape-corner-extra-small) var(--md-sys-shape-corner-extra-small) 0 0',
      }}
    >
      <label
        htmlFor={id}
        style={{
          display: 'block',
          // MUI's shrunk label: 23 dp line scaled .75, starting 4 dp left of the text.
          marginInlineStart: -4,
          marginBlockEnd: 1,
          ...typeScale('body-small'),
          lineHeight: '17px',
          color: focused ? 'var(--md-sys-color-primary)' : 'var(--md-sys-color-on-surface-variant)',
        }}
      >
        {label}
      </label>
      <textarea
        id={id}
        rows={rows}
        value={value}
        // The source passes a controlled value with no onChange (read-only in practice); a no-op
        // handler keeps it controlled without React's "value without onChange" warning.
        onChange={(e) => (onChange ? onChange(e.target.value) : undefined)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          display: 'block',
          boxSizing: 'border-box',
          width: '100%',
          margin: 0,
          padding: 0,
          border: 'none',
          outline: 'none',
          resize: 'none',
          background: 'transparent',
          color: 'var(--md-sys-color-on-surface)',
          ...typeScale('body-large'),
          lineHeight: '23px', // MUI InputBase: 1.4375em
        }}
      />
      <span
        aria-hidden="true"
        data-kit-underline={focused ? undefined : 'rest'} // resting colour comes from kit-overrides (MUI's scheme-dependent underline)
        style={{
          position: 'absolute',
          insetInline: 0,
          insetBlockEnd: 0,
          height: focused ? 3 : 1,
          background: focused ? 'var(--md-sys-color-primary)' : undefined,
        }}
      />
    </div>
  );
}

export function KitTextField({
  variant = 'filled',
  label,
  value = '',
  placeholder,
  supportingText,
  leadingIcon,
  multiline = false,
  rows = 3,
  counterMax,
  onChange,
  style,
}: KitTextFieldProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, ...style }}>
      {multiline ? (
        <MultilineField label={label} value={value} rows={rows} onChange={onChange} />
      ) : (
        <M3TextField
          variant={variant}
          label={label}
          value={value}
          placeholder={placeholder}
          // M3TextField defaults showSupporting to true with a "Supporting text" placeholder string.
          supportingText={supportingText}
          showSupporting={!!supportingText}
          leadingIcon={leadingIcon}
          onChange={onChange}
          style={{ width: '100%' }}
        />
      )}
      {counterMax ? (
        <span
          className="md-tabular"
          style={{
            alignSelf: 'flex-end',
            paddingInlineEnd: 16,
            ...typeScale('body-small'),
            color: 'var(--md-sys-color-on-surface-variant)',
          }}
        >
          {String(value).length + '/' + counterMax}
        </span>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// EntCheckbox (labelled, with supporting text) -> M3Checkbox + composed helper line. M3Checkbox puts its supportingText in the
// label column beside the box, centred in the 48 dp row; EntCheckbox centres the label in the 48 dp row and puts the helper text
// BELOW it, indented 48 dp (MUI FormHelperText).
// ---------------------------------------------------------------------------------------------
export interface KitCheckboxFieldProps {
  checked: boolean;
  label: string;
  supportingText?: string;
  onChange?: (next: boolean) => void;
}

export function KitCheckboxField({ checked, label, supportingText, onChange }: KitCheckboxFieldProps) {
  return (
    <div style={{ minHeight: 48, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      {/* MUI's FormControlLabel row is 46 dp (the checkbox root); M3Checkbox pins a 48 dp minimum. */}
      <M3Checkbox type={checked ? 'selected' : 'unselected'} label={label} onChange={onChange} style={{ height: 46, minHeight: 46 }} />
      {supportingText ? (
        <p
          style={{
            margin: 0,
            marginInlineStart: 48,
            ...typeScale('body-small'),
            color: 'var(--md-sys-color-on-surface-variant)',
          }}
        >
          {supportingText}
        </p>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// EntSwitch — composed row around M3Switch. M3Switch's own `label` renders to the END of the
// control; EntSwitch put the label (+ supporting text) at the row START with the control at the end.
// Ent showed a check glyph in the 24 dp handle only when on -> icon={checked}.
// ---------------------------------------------------------------------------------------------
export interface KitSwitchProps {
  checked: boolean;
  label: string;
  supportingText?: string;
  onChange?: () => void;
}

export function KitSwitch({ checked, label, supportingText, onChange }: KitSwitchProps) {
  const uid = React.useId();
  const switchId = 'kit-switch-' + uid;
  const labelId = switchId + '-label';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16, minHeight: 48, width: '100%' }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <label
          id={labelId}
          htmlFor={switchId}
          style={{ display: 'block', ...typeScale('body-large'), color: 'var(--md-sys-color-on-surface)' }}
        >
          {label}
        </label>
        {supportingText ? (
          <p style={{ margin: 0, ...typeScale('body-small'), color: 'var(--md-sys-color-on-surface-variant)' }}>
            {supportingText}
          </p>
        ) : null}
      </div>
      {/* M3Switch falls back to aria-label "On"/"Off" when it has no `label`; aria-labelledby outranks it. */}
      <M3Switch id={switchId} selected={checked} icon={checked} onChange={onChange} aria-labelledby={labelId} style={{ width: 52 }} />
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// EntSlider — composed label row around M3Slider (M3Slider has no label / value-text slot).
// size 'xsmall' = the 16 dp track EntSlider drew. `onChange` receives the number.
// ---------------------------------------------------------------------------------------------
export interface KitSliderProps {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  valueText?: string;
  showStops?: boolean;
  onChange?: (value: number) => void;
}

export function KitSlider({ label, min, max, step, value, valueText, showStops = false, onChange }: KitSliderProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <p style={{ margin: 0, ...typeScale('label-large'), color: 'var(--md-sys-color-on-surface)' }}>{label}</p>
        <p
          className="md-tabular"
          style={{ margin: 0, ...typeScale('body-medium'), color: 'var(--md-sys-color-on-surface-variant)' }}
        >
          {valueText != null ? valueText : value}
        </p>
      </div>
      <div style={{ height: 48, display: 'flex', alignItems: 'center' }}>
        <M3Slider
          size="xsmall"
          ariaLabel={label}
          min={min}
          max={max}
          step={step}
          value={value}
          showStops={showStops}
          stopCount={Math.round((max - min) / step) + 1}
          onChange={onChange}
          style={{ width: '100%' }}
        />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// EntDatePicker (variant "docked") — composed. M3DockedDatePicker brings its own text field, its
// own month/year menus and a hard-coded calendar (no `selected` / `today` / offset / day-count
// props), and M3CalendarMonth is not exported from the barrel — so the surface is composed from the
// exported M3CalendarCell, M3IconButton and M3Button. Props are the source's, unchanged.
// ---------------------------------------------------------------------------------------------
const DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export interface KitDatePickerProps {
  month: string;
  selected: number;
  today: number;
  firstDayOffset: number;
  days: number;
  onSelect?: (day: number) => void;
  onClose?: () => void;
}

export function KitDatePicker({ month, selected, today, firstDayOffset, days, onSelect, onClose }: KitDatePickerProps) {
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDayOffset; i++) cells.push(null);
  for (let d = 1; d <= days; d++) cells.push(d);

  return (
    <div
      style={{
        boxSizing: 'border-box',
        width: 328,
        padding: 12,
        background: 'var(--md-sys-color-surface-container-high)',
        borderRadius: 'var(--md-sys-shape-corner-extra-large)',
        boxShadow: 'var(--md-sys-elevation-level3)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: 56,
          paddingInline: 12,
        }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, ...typeScale('label-large') }}>
          {month}
          <M3Icon name="arrow_drop_down" size={20} />
        </div>
        <div style={{ display: 'inline-flex' }}>
          <KitIconButton icon="chevron_left" label="Previous month" />
          <KitIconButton icon="chevron_right" label="Next month" />
        </div>
      </div>
      <div role="grid" aria-label={month} style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))' }}>
        {DOW.map((d, i) => (
          <div
            key={i}
            role="columnheader"
            style={{ height: 48, display: 'grid', placeItems: 'center', ...typeScale('body-large') }}
          >
            {d}
          </div>
        ))}
        {cells.map((d, i) =>
          d === null ? (
            <M3CalendarCell key={i} type="null" style={{ justifySelf: 'center' }} />
          ) : (
            <M3CalendarCell
              key={i}
              type={d === selected ? 'selected' : d === today ? 'today' : 'default'}
              date={d}
              label={d + ' ' + month}
              onSelect={() => (onSelect ? onSelect(d) : undefined)}
              style={{ justifySelf: 'center' }}
            />
          ),
        )}
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, paddingBlockStart: 8 }}>
        <KitButton variant="text" onClick={onClose}>
          Cancel
        </KitButton>
        <KitButton variant="text" onClick={onClose}>
          OK
        </KitButton>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// EntSearch — composed. M3SearchBar / M3AppBarSearchField / M3SearchView are static presentations
// (no real input, no suggestion listbox, no clear). This is the combobox EntSearch rendered with
// MUI Autocomplete (freeSolo, openOnFocus): a 56 dp pill with a real input, a clear button, and a
// suggestions popup that filters by the typed text.
// Behaviour kept from the Autocomplete wiring in the source: typing calls onChange; picking a
// suggestion only closes the popup (the kit ignores the 'reset' input-change reason, so the query
// text is NOT replaced by the suggestion).
// ---------------------------------------------------------------------------------------------
export interface KitSearchSuggestion {
  value: string;
  label: string;
  recent?: boolean;
}

export interface KitSearchProps {
  label?: string;
  value?: string;
  placeholder?: string;
  suggestions?: KitSearchSuggestion[];
  width?: number;
  onChange?: (value: string) => void;
  onClear?: () => void;
}

export function KitSearch({
  label = 'Search',
  value = '',
  placeholder,
  suggestions = [],
  width = 360,
  onChange,
  onClear,
}: KitSearchProps) {
  const uid = React.useId();
  const listId = 'kit-search-list-' + uid;
  const rootRef = React.useRef<HTMLDivElement>(null);
  const [open, setOpen] = React.useState(false);
  const [active, setActive] = React.useState(-1);

  // MUI's default filter: case-insensitive "contains" on the option label.
  const needle = value.toLowerCase();
  const options = suggestions.filter((o) => o.label.toLowerCase().indexOf(needle) > -1);
  const showList = open && options.length > 0;

  React.useEffect(() => {
    if (!open) return undefined;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const pick = () => {
    setOpen(false);
    setActive(-1);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (options.length ? (a + 1) % options.length : -1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (options.length ? (a <= 0 ? options.length - 1 : a - 1) : -1));
    } else if (e.key === 'Enter') {
      if (showList && active > -1) {
        e.preventDefault();
        pick();
      }
    } else if (e.key === 'Escape') {
      if (open) {
        e.stopPropagation();
        setOpen(false);
        setActive(-1);
      }
    }
  };

  return (
    <div ref={rootRef} role="search" style={{ position: 'relative', width, maxWidth: '100%' }}>
      {/* MUI InputBase paints the placeholder in the input's own colour at 42% opacity (light). */}
      <style dangerouslySetInnerHTML={{ __html: '.kit-search-input::placeholder{color:currentColor;opacity:.42}' }} />
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          height: 56,
          boxSizing: 'border-box',
          paddingInlineStart: 16,
          paddingInlineEnd: 8,
          background: 'var(--md-sys-color-surface-container-high)',
          borderRadius: 'var(--md-sys-shape-corner-full)',
        }}
      >
        <M3Icon name="search" size={24} style={{ color: 'var(--md-sys-color-on-surface)' }} />
        <input
          className="kit-search-input"
          type="search"
          role="combobox"
          aria-label={label}
          aria-autocomplete="list"
          aria-expanded={showList}
          aria-controls={showList ? listId : undefined}
          aria-activedescendant={showList && active > -1 ? listId + '-' + active : undefined}
          placeholder={placeholder || label}
          value={value}
          onChange={(e) => {
            if (onChange) onChange(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          style={{
            flex: 1,
            minWidth: 0,
            alignSelf: 'stretch',
            height: '100%',
            padding: 0,
            border: 'none',
            outline: 'none',
            background: 'transparent',
            color: 'var(--md-sys-color-on-surface)',
            ...typeScale('body-large'),
          }}
        />
        {value ? <KitIconButton icon="close" label="Clear search" onClick={onClear} /> : null}
      </div>
      {showList ? (
        <div
          style={{
            position: 'absolute',
            zIndex: 'var(--md-sys-z-menu)',
            insetInlineStart: 0,
            insetBlockStart: '100%',
            width: '100%',
            marginBlockStart: 4,
            overflow: 'hidden',
            background: 'var(--md-sys-color-surface-container-high)',
            borderRadius: 'var(--md-sys-shape-corner-extra-large)',
            boxShadow: 'var(--md-sys-elevation-level3)',
          }}
        >
          <ul
            id={listId}
            role="listbox"
            aria-label={label}
            style={{ listStyle: 'none', margin: 0, paddingBlock: 8, paddingInline: 0, maxHeight: '40vh', overflow: 'auto' }}
          >
            {options.map((o, i) => (
              <li
                key={o.value}
                id={listId + '-' + i}
                role="option"
                aria-selected={i === active}
                className="md-state-layer"
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={pick}
                style={{
                  minHeight: 56,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16,
                  paddingInline: 16,
                  boxSizing: 'border-box',
                  cursor: 'pointer',
                  color: 'var(--md-sys-color-on-surface)',
                  background:
                    i === active
                      ? 'color-mix(in srgb, var(--md-sys-color-on-surface) 8%, transparent)'
                      : 'transparent',
                  ...typeScale('body-large'),
                }}
              >
                <M3Icon
                  name={o.recent ? 'history' : 'search'}
                  size={24}
                  style={{ color: 'var(--md-sys-color-on-surface-variant)' }}
                />
                <span className="md-truncate">{o.label}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
