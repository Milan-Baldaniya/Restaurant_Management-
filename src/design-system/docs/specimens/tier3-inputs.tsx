// Tier 3 specimens (legacy page lines 786-934). Extracted verbatim.
// Page-level state moved into the block that used it: textInput (3.1); checkboxState, radioState, switchState (3.2);
// sliderValue (3.3); activeFilters (3.4). 3.4's "Download Schema" chip opens the shared snackbar via useSnackbar().
'use client';

import { useState } from 'react';
import { M3AssistiveChip, M3TextField } from '@/design-system';
import { useSnackbar, withSnackbarScope } from './shared';

export function Spec_3_1_TextFields() {
  const [textInput, setTextInput] = useState('Enterprise Material Design 3');

  return (
    <div
      style={{
        padding: 24,
        borderRadius: 16,
        backgroundColor: 'var(--md-sys-color-surface-container-low)',
        border: '1px solid var(--md-sys-color-outline-variant)',
      }}
    >
      <h3 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 600 }}>3.1 Text Fields</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <M3TextField
          label="Enterprise Project Name"
          value={textInput}
          onChange={(e: any) => setTextInput(e.target.value)}
          placeholder="Enter project identifier..."
        />
        <M3TextField
          label="Supporting Information"
          value=""
          placeholder="Optional description"
        />
      </div>
    </div>
  );
}

export function Spec_3_2_SelectionControls() {
  const [checkboxState, setCheckboxState] = useState(true);
  const [radioState, setRadioState] = useState<'opt1' | 'opt2' | 'opt3'>('opt1');
  const [switchState, setSwitchState] = useState(true);

  return (
    <div
      style={{
        padding: 24,
        borderRadius: 16,
        backgroundColor: 'var(--md-sys-color-surface-container-low)',
        border: '1px solid var(--md-sys-color-outline-variant)',
      }}
    >
      <h3 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 600 }}>3.2 Selection Controls</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* Checkbox */}
        <label style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 48, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={checkboxState}
            onChange={(e) => setCheckboxState(e.target.checked)}
            style={{ width: 22, height: 22, accentColor: 'var(--md-sys-color-primary)', cursor: 'pointer' }}
          />
          <span style={{ fontSize: 14 }}>Enable Enterprise Telemetry</span>
        </label>

        {/* Radio Buttons */}
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          {[
            { id: 'opt1', label: 'Standard Mode' },
            { id: 'opt2', label: 'Strict Mode' },
          ].map((opt) => (
            <label key={opt.id} style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 48, cursor: 'pointer' }}>
              <input
                type="radio"
                name="options-group"
                checked={radioState === opt.id}
                onChange={() => setRadioState(opt.id as any)}
                style={{ width: 20, height: 20, accentColor: 'var(--md-sys-color-primary)', cursor: 'pointer' }}
              />
              <span style={{ fontSize: 14 }}>{opt.label}</span>
            </label>
          ))}
        </div>

        {/* Switch */}
        <label style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 48, cursor: 'pointer' }}>
          <input
            type="checkbox"
            role="switch"
            checked={switchState}
            onChange={(e) => setSwitchState(e.target.checked)}
            style={{ width: 36, height: 20, accentColor: 'var(--md-sys-color-primary)', cursor: 'pointer' }}
          />
          <span style={{ fontSize: 14 }}>Real-Time Data Streaming: {switchState ? 'ON' : 'OFF'}</span>
        </label>
      </div>
    </div>
  );
}

export function Spec_3_3_Sliders() {
  const [sliderValue, setSliderValue] = useState(60);

  return (
    <div
      style={{
        padding: 24,
        borderRadius: 16,
        backgroundColor: 'var(--md-sys-color-surface-container-low)',
        border: '1px solid var(--md-sys-color-outline-variant)',
      }}
    >
      <h3 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 600 }}>3.3 Continuous Sliders</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
          <span>Capacity Allocation</span>
          <strong>{sliderValue}%</strong>
        </div>
        <input
          type="range"
          min="0"
          max="100"
          value={sliderValue}
          onChange={(e) => setSliderValue(Number(e.target.value))}
          style={{ width: '100%', minHeight: 48, accentColor: 'var(--md-sys-color-primary)', cursor: 'pointer' }}
        />
      </div>
    </div>
  );
}

function Spec_3_4_Chips_Body() {
  const [activeFilters, setActiveFilters] = useState<Record<string, boolean>>({
    Enterprise: true,
    Compliant: true,
    Production: false,
  });
  const { setSnackbarOpen } = useSnackbar();

  return (
    <div
      style={{
        padding: 24,
        borderRadius: 16,
        backgroundColor: 'var(--md-sys-color-surface-container-low)',
        border: '1px solid var(--md-sys-color-outline-variant)',
      }}
    >
      <h3 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 600 }}>3.4 M3 Filter & Assist Chips</h3>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        {Object.keys(activeFilters).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveFilters((prev) => ({ ...prev, [key]: !prev[key] }))}
            style={{
              minHeight: 48,
              padding: '0 16px',
              borderRadius: 12,
              border: '1px solid var(--md-sys-color-outline)',
              backgroundColor: activeFilters[key] ? 'var(--md-sys-color-secondary-container)' : 'transparent',
              color: activeFilters[key] ? 'var(--md-sys-color-on-secondary-container)' : 'var(--md-sys-color-on-surface)',
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 500,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            {activeFilters[key] && <span>&#10003;</span>}
            <span>{key}</span>
          </button>
        ))}
        <M3AssistiveChip label="Download Schema" icon="download" onClick={() => setSnackbarOpen(true)} />
      </div>
    </div>
  );
}
export const Spec_3_4_Chips = withSnackbarScope(Spec_3_4_Chips_Body);
