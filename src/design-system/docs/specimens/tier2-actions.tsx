// Tier 2 specimens (legacy page lines 682-784). Extracted verbatim.
// Page-level state that only one block used (btnCounter, segmentedChoice) now lives inside that block; the shared
// snackbar (opened by "Publish Record") is reached through useSnackbar(), see shared.tsx.
'use client';

import { useState } from 'react';
import { M3Button, M3IconButton, M3IconButtonToggle, M3ExtendedFab, M3Fab, M3SplitButton } from '@/design-system';
import { useSnackbar, withSnackbarScope } from './shared';

export function Spec_2_1_Buttons() {
  const [btnCounter, setBtnCounter] = useState(0);

  return (
    <div
      style={{
        padding: 24,
        borderRadius: 16,
        backgroundColor: 'var(--md-sys-color-surface-container-low)',
        border: '1px solid var(--md-sys-color-outline-variant)',
      }}
    >
      <h3 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 600 }}>2.1 Buttons (Five Emphases)</h3>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <M3Button variant="filled" label="Filled Button" onClick={() => setBtnCounter((c) => c + 1)} />
        <M3Button variant="tonal" label="Tonal Button" onClick={() => setBtnCounter((c) => c + 1)} />
        <M3Button variant="elevated" label="Elevated Button" onClick={() => setBtnCounter((c) => c + 1)} />
        <M3Button variant="outlined" label="Outlined Button" onClick={() => setBtnCounter((c) => c + 1)} />
        <M3Button variant="text" label="Text Button" onClick={() => setBtnCounter((c) => c + 1)} />
      </div>
      <div style={{ marginTop: 12, fontSize: 12, color: 'var(--md-sys-color-on-surface-variant)' }}>
        Interactive clicks registered: <strong>{btnCounter}</strong>
      </div>
    </div>
  );
}

export function Spec_2_2_IconButtons() {
  return (
    <div
      style={{
        padding: 24,
        borderRadius: 16,
        backgroundColor: 'var(--md-sys-color-surface-container-low)',
        border: '1px solid var(--md-sys-color-outline-variant)',
      }}
    >
      <h3 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 600 }}>2.2 Icon Buttons & Toggles</h3>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <M3IconButton generation="standard" icon="star" label="Favorite standard" />
        <M3IconButton generation="filled" icon="bookmark" label="Bookmark filled" />
        <M3IconButton generation="tonal" icon="share" label="Share tonal" />
        <M3IconButton generation="outlined" icon="settings" label="Settings outlined" />
        <M3IconButtonToggle icon="favorite" aria-label="Toggle favorite" />
      </div>
    </div>
  );
}

export function Spec_2_3_Fabs() {
  return (
    <div
      style={{
        padding: 24,
        borderRadius: 16,
        backgroundColor: 'var(--md-sys-color-surface-container-low)',
        border: '1px solid var(--md-sys-color-outline-variant)',
      }}
    >
      <h3 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 600 }}>2.3 Floating Action Buttons (FAB)</h3>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
        <M3Fab icon="add" size="default" label="Default add fab" />
        <M3Fab icon="edit" size="medium" label="Medium edit fab" />
        <M3Fab icon="send" size="large" label="Large send fab" />
        <M3ExtendedFab icon="add" label="New Record" />
      </div>
    </div>
  );
}

function Spec_2_4_SegmentedSplit_Body() {
  const [segmentedChoice, setSegmentedChoice] = useState('grid');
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
      <h3 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 600 }}>2.4 Segmented & Split Buttons</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {['grid', 'list', 'table'].map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setSegmentedChoice(v)}
              style={{
                minHeight: 48,
                padding: '0 20px',
                borderRadius: 24,
                border: '1px solid var(--md-sys-color-outline)',
                backgroundColor: segmentedChoice === v ? 'var(--md-sys-color-secondary-container)' : 'transparent',
                color: segmentedChoice === v ? 'var(--md-sys-color-on-secondary-container)' : 'var(--md-sys-color-on-surface)',
                cursor: 'pointer',
                fontWeight: 500,
              }}
            >
              View: {v.toUpperCase()}
            </button>
          ))}
        </div>
        <M3SplitButton
          label="Publish Record"
          onLeadingClick={() => setSnackbarOpen(true)}
          onTrailingClick={() => setSnackbarOpen(true)}
        />
      </div>
    </div>
  );
}
export const Spec_2_4_SegmentedSplit = withSnackbarScope(Spec_2_4_SegmentedSplit_Body);
