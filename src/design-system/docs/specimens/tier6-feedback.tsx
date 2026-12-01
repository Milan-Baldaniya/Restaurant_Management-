// Tier 6 specimens (legacy page lines 1165-1257). Extracted verbatim.
// The page-level snackbar render (legacy lines 1245-1254) is hosted by SnackbarProvider in shared.tsx so every
// specimen that triggers it works wherever it is mounted; 6.3 keeps its trigger button unchanged.
'use client';

import { M3Badge, M3Button, M3CircularProgress, M3IconButton, M3LinearProgress, M3LoadingIndicator, M3Skeleton, M3Tooltip } from '@/design-system';
import { useSnackbar, withSnackbarScope } from './shared';

export function Spec_6_1_BadgesTooltips() {
  return (
    <div
      style={{
        padding: 24,
        borderRadius: 16,
        backgroundColor: 'var(--md-sys-color-surface-container-low)',
        border: '1px solid var(--md-sys-color-outline-variant)',
      }}
    >
      <h3 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 600 }}>6.1 Badges & Tooltips</h3>
      <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', display: 'inline-block' }}>
          <M3IconButton generation="tonal" icon="mail" label="Mail inbox" />
          <div style={{ position: 'absolute', top: -4, right: -4 }}>
            <M3Badge count={3} />
          </div>
        </div>
        <div style={{ position: 'relative', display: 'inline-block' }}>
          <M3IconButton generation="tonal" icon="notifications" label="Notifications" />
          <div style={{ position: 'absolute', top: -4, right: -4 }}>
            <M3Badge count={99} />
          </div>
        </div>
        <M3Tooltip title="Full WCAG 2.2 AA Compliance Guaranteed">
          <M3Button variant="outlined" label="Hover for Tooltip" />
        </M3Tooltip>
      </div>
    </div>
  );
}

export function Spec_6_2_Progress() {
  return (
    <div
      style={{
        padding: 24,
        borderRadius: 16,
        backgroundColor: 'var(--md-sys-color-surface-container-low)',
        border: '1px solid var(--md-sys-color-outline-variant)',
      }}
    >
      <h3 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 600 }}>6.2 Progress & Loading Indicators</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          <M3CircularProgress value={80} />
          <M3CircularProgress indeterminate={true} />
          <M3LoadingIndicator step={1} animated={true} />
        </div>
        <div>
          <div style={{ fontSize: 12, marginBottom: 6 }}>Linear Progress (60%)</div>
          <M3LinearProgress value={60} />
        </div>
      </div>
    </div>
  );
}

function Spec_6_3_SkeletonsSnackbar_Body() {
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
      <h3 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 600 }}>6.3 Skeletons & Snackbar Toast</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <M3Skeleton shape="text" width="80%" height={24} />
        <M3Skeleton shape="rect" width="100%" height={48} />
        <div style={{ marginTop: 8 }}>
          <M3Button
            variant="tonal"
            label="Trigger Toast Notification"
            onClick={() => {
              setSnackbarMessage('Real-time event notification delivered.');
              setSnackbarOpen(true);
            }}
          />
        </div>
      </div>
    </div>
  );
}
export const Spec_6_3_SkeletonsSnackbar = withSnackbarScope(Spec_6_3_SkeletonsSnackbar_Body);
