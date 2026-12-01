// Tier 5 specimens (legacy page lines 1029-1163). Extracted verbatim.
// dialogOpen / sheetOpen (page-level state used only by 5.2) now live inside 5.2. The dialog's confirm action sets the
// shared snackbar message and opens it through useSnackbar().
'use client';

import { useState } from 'react';
import { M3BottomSheet, M3Button, M3Card, M3Dialog, M3Divider } from '@/design-system';
import { useSnackbar, withSnackbarScope } from './shared';

export function Spec_5_1_Cards() {
  return (
    <div
      style={{
        gridColumn: '1 / -1',
        padding: 24,
        borderRadius: 16,
        backgroundColor: 'var(--md-sys-color-surface-container-low)',
        border: '1px solid var(--md-sys-color-outline-variant)',
      }}
    >
      <h3 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 600 }}>5.1 Cards (Elevated, Filled, Outlined)</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
        <M3Card variant="elevated">
          <div style={{ padding: 20 }}>
            <h4 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 600 }}>Elevated Card</h4>
            <p style={{ margin: '0 0 16px', fontSize: 14, color: 'var(--md-sys-color-on-surface-variant)' }}>
              Carries Level 1 elevation shadow in standard mode and outline in high-contrast mode.
            </p>
            <M3Button variant="tonal" label="Inspect Details" onClick={() => {}} />
          </div>
        </M3Card>

        <M3Card variant="filled">
          <div style={{ padding: 20 }}>
            <h4 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 600 }}>Filled Card</h4>
            <p style={{ margin: '0 0 16px', fontSize: 14, color: 'var(--md-sys-color-on-surface-variant)' }}>
              Renders surfaceContainerHighest container tone for quiet surface delineation.
            </p>
            <M3Button variant="outlined" label="Open Record" onClick={() => {}} />
          </div>
        </M3Card>

        <M3Card variant="outlined">
          <div style={{ padding: 20 }}>
            <h4 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 600 }}>Outlined Card</h4>
            <p style={{ margin: '0 0 16px', fontSize: 14, color: 'var(--md-sys-color-on-surface-variant)' }}>
              Uses outlineVariant 1dp border for clean semantic separation without elevation.
            </p>
            <M3Button variant="text" label="Learn More" onClick={() => {}} />
          </div>
        </M3Card>
      </div>
    </div>
  );
}

function Spec_5_2_ModalsSheets_Body() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const { setSnackbarMessage, setSnackbarOpen } = useSnackbar();

  return (
    <div
      style={{
        padding: 24,
        borderRadius: 16,
        backgroundColor: 'var(--md-sys-color-surface-container-low)',
        border: '1px solid var(--md-sys-color-outline-variant)',
      }}
    >
      <h3 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 600 }}>5.2 Modals & Sheets</h3>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <M3Button variant="filled" label="Open Confirm Dialog" onClick={() => setDialogOpen(true)} />
        <M3Button variant="tonal" label="Open Bottom Sheet" onClick={() => setSheetOpen(true)} />
      </div>

      {/* Dialog Demo */}
      {dialogOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'color-mix(in srgb, var(--md-sys-color-scrim) 40%, transparent)',
          }}
        >
          <M3Dialog
            headline="Enterprise Action Confirmation"
            supportingText="Are you sure you want to commit these design system tokens to the production repository?"
            confirmLabel="Confirm & Apply"
            dismissLabel="Cancel"
            onConfirm={() => {
              setDialogOpen(false);
              setSnackbarMessage('Token configuration committed.');
              setSnackbarOpen(true);
            }}
            onDismiss={() => setDialogOpen(false)}
          />
        </div>
      )}

      {/* Bottom Sheet Demo */}
      {sheetOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            display: 'flex',
            alignItems: 'flex-end',
            backgroundColor: 'color-mix(in srgb, var(--md-sys-color-scrim) 40%, transparent)',
          }}
        >
          <M3BottomSheet showDragHandle={true}>
            <div style={{ padding: 24, minWidth: 320 }}>
              <h4 style={{ margin: '0 0 12px', fontSize: 18, fontWeight: 600 }}>Enterprise Metadata Drawer</h4>
              <p style={{ margin: '0 0 20px', fontSize: 14, color: 'var(--md-sys-color-on-surface-variant)' }}>
                This bottom sheet adheres strictly to M3 surfaceContainerLow container color and 28dp top shape.
              </p>
              <M3Button variant="filled" label="Close Sheet" onClick={() => setSheetOpen(false)} />
            </div>
          </M3BottomSheet>
        </div>
      )}
    </div>
  );
}
export const Spec_5_2_ModalsSheets = withSnackbarScope(Spec_5_2_ModalsSheets_Body);

export function Spec_5_3_Dividers() {
  return (
    <div
      style={{
        padding: 24,
        borderRadius: 16,
        backgroundColor: 'var(--md-sys-color-surface-container-low)',
        border: '1px solid var(--md-sys-color-outline-variant)',
      }}
    >
      <h3 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 600 }}>5.3 Dividers & Surfaces</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>Section Alpha</div>
        <M3Divider />
        <div>Section Beta (Inset Divider)</div>
        <M3Divider inset="middle-inset" />
        <div>Section Gamma</div>
      </div>
    </div>
  );
}
