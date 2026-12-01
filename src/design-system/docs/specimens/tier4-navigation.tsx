// Tier 4 specimens (legacy page lines 936-1027). Extracted verbatim.
// selectedTabIndex (page-level state used only by 4.1) now lives inside 4.1.
'use client';

import { useState } from 'react';
import { M3AppBar, M3DrawerItem, M3Fab, M3RailItem, M3Tabs } from '@/design-system';

export function Spec_4_1_AppBarsTabs() {
  const [selectedTabIndex, setSelectedTabIndex] = useState(0);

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
      <h3 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 600 }}>4.1 App Bars & Tabs</h3>
      <div
        style={{
          borderRadius: 12,
          overflow: 'hidden',
          border: '1px solid var(--md-sys-color-outline-variant)',
          backgroundColor: 'var(--md-sys-color-surface-container)',
        }}
      >
        <M3AppBar
          headline="Enterprise Operations Console"
          leading="menu"
          trailingActions={[
            { icon: 'search', label: 'Search records' },
            { icon: 'notifications', label: 'Alerts' },
          ]}
        />
        <div style={{ padding: '0 16px', borderTop: '1px solid var(--md-sys-color-outline-variant)' }}>
          <M3Tabs
            tabs={[
              { label: 'Overview', icon: 'dashboard' },
              { label: 'Audit Records', icon: 'history' },
              { label: 'System Settings', icon: 'settings' },
            ]}
            selectedIndex={selectedTabIndex}
            onChange={(idx: number) => setSelectedTabIndex(idx)}
          />
        </div>
      </div>
    </div>
  );
}

export function Spec_4_2_NavRail() {
  return (
    <div
      style={{
        padding: 24,
        borderRadius: 16,
        backgroundColor: 'var(--md-sys-color-surface-container-low)',
        border: '1px solid var(--md-sys-color-outline-variant)',
      }}
    >
      <h3 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 600 }}>4.2 Navigation Rail (80dp)</h3>
      <div
        style={{
          width: 80,
          borderRadius: 12,
          backgroundColor: 'var(--md-sys-color-surface-container)',
          border: '1px solid var(--md-sys-color-outline-variant)',
          padding: '16px 0',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <M3Fab icon="add" size="default" label="Quick add" />
        <M3RailItem icon="home" labelText="Home" selected={true} onClick={() => {}} />
        <M3RailItem icon="analytics" labelText="Reports" selected={false} onClick={() => {}} />
        <M3RailItem icon="tune" labelText="Config" selected={false} onClick={() => {}} />
      </div>
    </div>
  );
}

export function Spec_4_3_NavDrawerItems() {
  return (
    <div
      style={{
        padding: 24,
        borderRadius: 16,
        backgroundColor: 'var(--md-sys-color-surface-container-low)',
        border: '1px solid var(--md-sys-color-outline-variant)',
      }}
    >
      <h3 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 600 }}>4.3 Navigation Drawer Items</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <M3DrawerItem icon="inbox" labelText="Primary Records" badgeLabel="24" selected={true} onSelect={() => {}} />
        <M3DrawerItem icon="send" labelText="Dispatched Events" selected={false} onSelect={() => {}} />
        <M3DrawerItem icon="report" labelText="Compliance Logs" badgeLabel="9+" selected={false} onSelect={() => {}} />
      </div>
    </div>
  );
}
