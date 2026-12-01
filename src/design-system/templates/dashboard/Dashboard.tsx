'use client';

// Port of templates/dashboard/Dashboard.dc.html (Pass A: faithful 1:1 port, defects preserved).
// KPI tiles, charts and a compact table — with a loading tweak that swaps in skeletons.

import * as React from 'react';
import {
  M3Button,
  M3Chart,
  M3DataTable,
  M3NavigationRail,
  M3Skeleton,
  type M3ChartSeries,
  type M3DataTableColumn,
} from '@/design-system';
import { Interp, ScHost } from '../dc-runtime';
import type { TemplateProp } from '../types';

export interface DashboardProps {
  /** Swap the charts and table for skeletons. Source default: false. */
  loading?: boolean;
}

/** Mirrors the source `data-props` block. */
export const DASHBOARD_PROPS: Record<string, TemplateProp> = {
  loading: { editor: 'boolean', default: false, section: 'State' },
};

// Source lines 58-83 (`renderVals`), verbatim. Hoisted: they do not depend on props or state.
const NAV_ITEMS: Array<Record<string, unknown>> = [
  { labelText: 'Invoices', icon: 'Mail', badge: 'large', badgeCount: 3 },
  { labelText: 'Records', icon: 'Folder' },
  { labelText: 'Reports', icon: 'Schedule' },
  { labelText: 'Settings', icon: 'Settings' },
];

// PASS B (improvement): the source data was ALL CAPS ('OPEN INVOICES', 'OUTSTANDING', ...), which the system's own rule
// forbids (.clauderules §7 "Sentence case everywhere. Never Title Case, never ALL CAPS").
const KPIS = [
  { label: 'Open invoices', value: '30', delta: '−4 vs last month' },
  { label: 'Outstanding', value: '€48.2k', delta: '+€3.1k vs last month' },
  { label: 'Avg days to pay', value: '11.4', delta: '−0.8 vs last quarter' },
  { label: 'Overdue', value: '3', delta: 'oldest 7 days' },
];

const QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4'];
const REVENUE_SERIES: M3ChartSeries[] = [
  { label: 'Berlin', values: [42, 55, 48, 61] },
  { label: 'Hamburg', values: [28, 31, 39, 35] },
];
const STATUS_SERIES: M3ChartSeries[] = [
  { label: 'Paid', values: [96] },
  { label: 'Sent', values: [21] },
  { label: 'Draft', values: [6] },
  { label: 'Overdue', values: [3], color: 'error' },
];

const COLUMNS: M3DataTableColumn[] = [
  { key: 'number', header: 'Invoice', priority: 1 },
  { key: 'customer', header: 'Customer', priority: 2 },
  { key: 'due', header: 'Due', priority: 3 },
  { key: 'amount', header: 'Amount', priority: 2, numeric: true },
];
const ROWS = [
  { id: 'INV-2039', number: 'INV-2039', customer: 'Cantor Labs', due: '11 Aug 2026', amount: '€9,300.00' },
  { id: 'INV-2041', number: 'INV-2041', customer: 'Acme GmbH', due: '26 Aug 2026', amount: '€4,820.00' },
  { id: 'INV-2036', number: 'INV-2036', customer: 'Fahrwerk OHG', due: '31 Jul 2026', amount: '€3,410.00' },
];

export function Dashboard({ loading: loadingProp }: DashboardProps) {
  const loading = loadingProp ?? false;
  const populated = !loading;

  return (
    <div style={{ display: 'flex', height: '100vh', background: 'var(--md-sys-color-surface)', color: 'var(--md-sys-color-on-surface)', fontFamily: 'Roboto,sans-serif' }}>
      {/* source: style="flex:none;border-inline-end:1px solid var(--md-sys-color-outline-variant)" is dropped by the runtime (no host-style props), so it is not applied */}
      <ScHost>
        <M3NavigationRail items={NAV_ITEMS} selectedIndex={2} label="Workspace" height="100vh" />
      </ScHost>
      <main aria-busy={loading} style={{ flex: '1', minWidth: '0', overflow: 'auto', padding: '24px 32px 32px', display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '1440px' }}>
        <header style={{ display: 'flex', alignItems: 'flex-end', gap: '16px', flexWrap: 'wrap' }}>
          <div style={{ flex: '1', minWidth: '240px' }}>
            <h1 style={{ margin: '0', fontSize: '32px', lineHeight: '40px', fontWeight: '400' }}>Overview</h1>
            <p style={{ margin: '4px 0 0', color: 'var(--md-sys-color-on-surface-variant)', fontSize: '14px', lineHeight: '20px', letterSpacing: '0.25px' }}>Berlin workspace · updated 2 minutes ago</p>
          </div>
          <ScHost>
            <M3Button variant="tonal" showIcon icon="Download" label="Export report" />
          </ScHost>
        </header>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: '16px' }}>
          {KPIS.map((k, i) => (
            <div key={i} style={{ border: '1px solid var(--md-sys-color-outline-variant)', borderRadius: '12px', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <p style={{ margin: '0', fontSize: '12px', lineHeight: '16px', letterSpacing: '0.4px', color: 'var(--md-sys-color-on-surface-variant)' }}>
                <Interp>{k.label}</Interp>
              </p>
              <p style={{ margin: '0', fontSize: '28px', lineHeight: '36px', fontVariantNumeric: 'tabular-nums' }}>
                <Interp>{k.value}</Interp>
              </p>
              <p style={{ margin: '0', fontSize: '12px', lineHeight: '16px', color: 'var(--md-sys-color-on-surface-variant)' }}>
                <Interp>{k.delta}</Interp>
              </p>
            </div>
          ))}
        </div>
        {loading && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '16px' }}>
              <ScHost>
                <M3Skeleton shape="rect" height={280} animation="wave" />
              </ScHost>
              <ScHost>
                <M3Skeleton shape="rect" height={280} animation="wave" />
              </ScHost>
            </div>
            <ScHost>
              <M3Skeleton shape="rect" height={320} animation="wave" />
            </ScHost>
          </>
        )}
        {populated && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '16px', alignItems: 'start' }}>
              <div style={{ border: '1px solid var(--md-sys-color-outline-variant)', borderRadius: '12px', padding: '20px 24px' }}>
                <ScHost>
                  <M3Chart type="bar" title="Revenue by quarter (€k)" series={REVENUE_SERIES} categories={QUARTERS} />
                </ScHost>
              </div>
              <div style={{ border: '1px solid var(--md-sys-color-outline-variant)', borderRadius: '12px', padding: '20px 24px' }}>
                <ScHost>
                  <M3Chart type="donut" title="Invoice status" series={STATUS_SERIES} height={220} />
                </ScHost>
              </div>
            </div>
            <ScHost>
              {/* source: density="-2" is a static STRING attribute; M3DataTable only multiplies it (`row + density * step`), so the number -2 is equivalent */}
              <M3DataTable caption="Largest open invoices" columns={COLUMNS} rows={ROWS} density={-2} />
            </ScHost>
          </>
        )}
      </main>
    </div>
  );
}

export default Dashboard;
