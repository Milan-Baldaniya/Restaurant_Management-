// Tier 7 specimens (legacy page lines 1259-1375). Extracted verbatim; no page-level state.
'use client';

import { M3Divider, M3IconButton, M3ListItem } from '@/design-system';

export function Spec_7_1_DataTable() {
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
      <h3 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 600 }}>7.1 Enterprise Data Table</h3>
      <div
        style={{
          overflowX: 'auto',
          borderRadius: 12,
          border: '1px solid var(--md-sys-color-outline-variant)',
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 14 }}>
          <thead>
            <tr style={{ backgroundColor: 'var(--md-sys-color-surface-container)', borderBottom: '1px solid var(--md-sys-color-outline-variant)' }}>
              <th style={{ padding: '14px 16px', fontWeight: 600 }}>Module ID</th>
              <th style={{ padding: '14px 16px', fontWeight: 600 }}>Specification</th>
              <th style={{ padding: '14px 16px', fontWeight: 600 }}>Status</th>
              <th style={{ padding: '14px 16px', fontWeight: 600 }}>Adherence</th>
              <th style={{ padding: '14px 16px', fontWeight: 600 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {[
              { id: 'MOD-001', spec: 'M3 Action Ladders', status: 'Active', adherence: '100% Tokenized' },
              { id: 'MOD-002', spec: 'Next.js Emotion SSR', status: 'Active', adherence: 'Zero-FOUC' },
              { id: 'MOD-003', spec: 'Indic Multi-Script', status: 'Active', adherence: 'Zero Tracking' },
              { id: 'MOD-004', spec: 'WCAG 2.2 AA Contrast', status: 'Passed', adherence: '>= 4.5:1 AA' },
            ].map((row) => (
              <tr key={row.id} style={{ borderBottom: '1px solid var(--md-sys-color-outline-variant)' }}>
                <td style={{ padding: '14px 16px', fontFamily: 'var(--md-ref-typeface-mono, monospace)', fontSize: 13 }}>{row.id}</td>
                <td style={{ padding: '14px 16px', fontWeight: 500 }}>{row.spec}</td>
                <td style={{ padding: '14px 16px' }}>
                  <span style={{ padding: '4px 10px', borderRadius: 8, backgroundColor: 'var(--md-sys-color-primary-container)', color: 'var(--md-sys-color-on-primary-container)', fontSize: 12, fontWeight: 600 }}>
                    {row.status}
                  </span>
                </td>
                <td style={{ padding: '14px 16px', color: 'var(--md-sys-color-on-surface-variant)' }}>{row.adherence}</td>
                <td style={{ padding: '14px 16px' }}>
                  <M3IconButton generation="standard" icon="more_vert" label={`Actions for ${row.id}`} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function Spec_7_2_ListsAvatars() {
  return (
    <div
      style={{
        padding: 24,
        borderRadius: 16,
        backgroundColor: 'var(--md-sys-color-surface-container-low)',
        border: '1px solid var(--md-sys-color-outline-variant)',
      }}
    >
      <h3 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 600 }}>7.2 Lists & Avatars</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <M3ListItem
          headlineText="Dr. Priya Patel"
          supportingText={true}
          supportingLineText="Principal Systems Architect &bull; Security Lead"
          leading="monogram"
          trailing="icon"
          trailingIcon="chevron_right"
        />
        <M3Divider />
        <M3ListItem
          headlineText="Devanagari Localisation Node"
          supportingText={true}
          supportingLineText="54 locale tokens synchronized"
          leading="icon"
          trailing="icon"
          trailingIcon="chevron_right"
        />
      </div>
    </div>
  );
}

export function Spec_7_3_Charts() {
  return (
    <div
      style={{
        padding: 24,
        borderRadius: 16,
        backgroundColor: 'var(--md-sys-color-surface-container-low)',
        border: '1px solid var(--md-sys-color-outline-variant)',
      }}
    >
      <h3 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 600 }}>7.3 Data Analytics Visualization</h3>
      <div style={{ height: 180, display: 'flex', alignItems: 'flex-end', gap: 16, padding: '16px 8px' }}>
        {[40, 75, 55, 90, 65, 85, 95].map((val, idx) => (
          <div key={idx} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <div
              style={{
                width: '100%',
                height: `${val * 1.5}px`,
                backgroundColor: idx === 6 ? 'var(--md-sys-color-primary)' : 'var(--md-sys-color-secondary-container)',
                borderRadius: '6px 6px 0 0',
                transition: 'height 300ms ease',
              }}
            />
            <span style={{ fontSize: 11, color: 'var(--md-sys-color-on-surface-variant)' }}>D{idx + 1}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
