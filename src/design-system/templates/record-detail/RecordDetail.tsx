'use client';

// Port of templates/record-detail/RecordDetail.dc.html (Pass A: faithful 1:1 port, defects preserved).
// Record detail: back link, header with status and actions, section tabs, content cards and metadata side panel.

import * as React from 'react';
import { M3Button, M3IconButton, M3NavigationRail, M3Tabs } from '@/design-system';
import { Interp, ScHost } from '../dc-runtime';
import type { TemplateProp } from '../types';

export type RecordDetailStatus = 'Draft' | 'Sent' | 'Paid' | 'Overdue';

export interface RecordDetailProps {
  /** Record status chip. Unknown values fall back to 'Sent'. Source default: 'Sent'. */
  status?: RecordDetailStatus;
  /** Show the metadata side panel. Source default: true. */
  sidePanel?: boolean;
}

/** Mirrors the source `data-props` block. */
export const RECORD_DETAIL_PROPS: Record<string, TemplateProp> = {
  status: { editor: 'enum', options: ['Draft', 'Sent', 'Paid', 'Overdue'], default: 'Sent', section: 'Record' },
  sidePanel: { editor: 'boolean', default: true, section: 'Layout' },
};

// Source lines 78-84 (`renderVals`), verbatim.
const TABS = ['Overview', 'Line items', 'Activity'];
const NAV_ITEMS: Array<Record<string, unknown>> = [
  { labelText: 'Invoices', icon: 'Mail', badge: 'large', badgeCount: 3 },
  { labelText: 'Records', icon: 'Folder' },
  { labelText: 'Reports', icon: 'Schedule' },
  { labelText: 'Settings', icon: 'Settings' },
];

// The four status chips (source lines 20-23) share every property except the two colour roles.
const chip = (bg: string, ink: string): React.CSSProperties => ({
  background: `var(--md-sys-color-${bg})`,
  color: `var(--md-sys-color-${ink})`,
  borderRadius: '8px',
  padding: '4px 12px',
  fontSize: '12px',
  lineHeight: '16px',
  letterSpacing: '0.5px',
  fontWeight: '500',
});

// Repeated line-item row / metadata block styles (source lines 38-41, 51-55).
const lineItemLabel: React.CSSProperties = { fontSize: '14px' };
const lineItemAmount: React.CSSProperties = { fontSize: '14px', fontVariantNumeric: 'tabular-nums' };
const metaLabel: React.CSSProperties = { margin: '0', fontSize: '12px', lineHeight: '16px', color: 'var(--md-sys-color-on-surface-variant)', letterSpacing: '0.4px' };
const metaValue: React.CSSProperties = { margin: '2px 0 0', fontSize: '14px', lineHeight: '20px' };

export function RecordDetail({ status: statusProp, sidePanel: sidePanelProp }: RecordDetailProps) {
  // state = { navIndex: 0 }
  const [navIndex, setNavIndex] = React.useState(0);

  const known = ['Draft', 'Sent', 'Paid', 'Overdue'];
  const raw = statusProp ?? 'Sent';
  const status = known.includes(raw) ? raw : 'Sent';
  const statusLabel = status;
  const isDraft = status === 'Draft';
  const isSent = status === 'Sent';
  const isPaid = status === 'Paid';
  const isOverdue = status === 'Overdue';
  const sidePanel = sidePanelProp ?? true;

  return (
    <div style={{ display: 'flex', height: '100vh', background: 'var(--md-sys-color-surface)', color: 'var(--md-sys-color-on-surface)', fontFamily: 'Roboto,sans-serif' }}>
      {/* source: style="flex:none;border-inline-end:1px solid var(--md-sys-color-outline-variant)" is dropped by the runtime (no host-style props), so it is not applied */}
      <ScHost>
        <M3NavigationRail items={NAV_ITEMS} selectedIndex={navIndex} onSelect={setNavIndex} label="Workspace" height="100vh" />
      </ScHost>
      <main style={{ flex: '1', minWidth: '0', overflow: 'auto', padding: '16px 32px 32px', display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '1440px' }}>
        <div style={{ alignSelf: 'flex-start' }}>
          <ScHost>
            <M3Button variant="text" showIcon icon="ArrowBack" label="Back to invoices" />
          </ScHost>
        </div>
        <header style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', flexWrap: 'wrap' }}>
          <div style={{ flex: '1', minWidth: '280px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <h1 style={{ margin: '0', fontSize: '32px', lineHeight: '40px', fontWeight: '400' }}>INV-2041</h1>
              {isSent && (
                <span style={chip('secondary-container', 'on-secondary-container')}>
                  <Interp>{statusLabel}</Interp>
                </span>
              )}
              {isDraft && (
                <span style={chip('surface-container-highest', 'on-surface-variant')}>
                  <Interp>{statusLabel}</Interp>
                </span>
              )}
              {isPaid && (
                <span style={chip('tertiary-container', 'on-tertiary-container')}>
                  <Interp>{statusLabel}</Interp>
                </span>
              )}
              {isOverdue && (
                <span style={chip('error-container', 'on-error-container')}>
                  <Interp>{statusLabel}</Interp>
                </span>
              )}
            </div>
            <p style={{ margin: '6px 0 0', color: 'var(--md-sys-color-on-surface-variant)', fontSize: '14px', lineHeight: '20px', letterSpacing: '0.25px' }}>Acme GmbH · Issued 12 Aug 2026 · Due 26 Aug 2026</p>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <ScHost>
              <M3Button variant="tonal" showIcon icon="Edit" label="Edit" />
            </ScHost>
            <ScHost>
              <M3Button variant="outlined" showIcon icon="Send" label="Send" />
            </ScHost>
            <ScHost>
              <M3IconButton icon="MoreVert" label="More actions" />
            </ScHost>
          </div>
        </header>
        {/* source: style="border-bottom:1px solid var(--md-sys-color-outline-variant)" is dropped by the runtime, so it is not applied */}
        <ScHost>
          <M3Tabs variant="secondary" configuration="fixed" layout="label" tabs={TABS} defaultIndex={0} ariaLabel="Record sections" />
        </ScHost>
        <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start' }}>
          <div style={{ flex: '1', minWidth: '0', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <section style={{ border: '1px solid var(--md-sys-color-outline-variant)', borderRadius: '12px', padding: '24px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <h2 style={{ margin: '0', fontSize: '16px', lineHeight: '24px', fontWeight: '500' }}>Line items</h2>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', padding: '8px 0', borderBottom: '1px solid var(--md-sys-color-outline-variant)' }}><span style={lineItemLabel}>Consulting — sprint 34</span><span style={lineItemAmount}>€3,200.00</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', padding: '8px 0', borderBottom: '1px solid var(--md-sys-color-outline-variant)' }}><span style={lineItemLabel}>Infrastructure review</span><span style={lineItemAmount}>€1,240.00</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', padding: '8px 0' }}><span style={lineItemLabel}>Travel</span><span style={lineItemAmount}>€380.00</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', padding: '12px 0 0', borderTop: '1px solid var(--md-sys-color-outline)' }}><span style={{ fontSize: '14px', fontWeight: '500' }}>Total</span><span style={{ fontSize: '16px', fontWeight: '500', fontVariantNumeric: 'tabular-nums' }}>€4,820.00</span></div>
            </section>
            <section style={{ border: '1px solid var(--md-sys-color-outline-variant)', borderRadius: '12px', padding: '24px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <h2 style={{ margin: '0', fontSize: '16px', lineHeight: '24px', fontWeight: '500' }}>Notes</h2>
              <p style={{ margin: '0', color: 'var(--md-sys-color-on-surface-variant)', fontSize: '14px', lineHeight: '20px', letterSpacing: '0.25px' }}>Payment terms net 14. Contact procurement before sending reminders — Acme consolidates invoices monthly.</p>
            </section>
          </div>
          {sidePanel && (
            <aside aria-label="Record metadata" style={{ width: '320px', flex: 'none', border: '1px solid var(--md-sys-color-outline-variant)', borderRadius: '12px', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <h2 style={{ margin: '0', fontSize: '14px', lineHeight: '20px', fontWeight: '500', color: 'var(--md-sys-color-on-surface-variant)' }}>Details</h2>
              <div><p style={metaLabel}>Owner</p><p style={metaValue}>L. Okafor</p></div>
              <div><p style={metaLabel}>Workspace</p><p style={metaValue}>Berlin</p></div>
              <div><p style={metaLabel}>Payment terms</p><p style={metaValue}>Net 14</p></div>
              <div><p style={metaLabel}>Created</p><p style={metaValue}>12 Aug 2026, 09:14</p></div>
              <div><p style={metaLabel}>Last updated</p><p style={metaValue}>14 Aug 2026, 16:02</p></div>
            </aside>
          )}
        </div>
      </main>
    </div>
  );
}

export default RecordDetail;
