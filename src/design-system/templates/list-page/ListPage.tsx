'use client';

// Port of templates/list-page/ListPage.dc.html (Pass A: faithful 1:1 port, defects preserved).
// Workspace list: navigation rail, page header, search and filters, M3 data table with selection,
// bulk actions and pagination.

import * as React from 'react';
import {
  M3Button,
  M3DataTable,
  M3FilterChip,
  M3NavigationRail,
  M3TextField,
  type M3DataTableBulkAction,
  type M3DataTableColumn,
  type M3DataTableOpState,
  type M3DataTablePagination,
  type M3DataTableSort,
} from '@/design-system';
import { ScHost } from '../dc-runtime';
import type { TemplateProp } from '../types';

export type ListPageDensity = '0' | '-2' | '-4';

export interface ListPageProps {
  /** Operational state of the table. Source default: 'populated'. */
  opState?: M3DataTableOpState;
  /** Row density as the source's string enum ('0' | '-2' | '-4'); converted with Number(). Source default: '0'. */
  density?: ListPageDensity;
  /** Show the selection checkboxes and bulk bar. Source default: true. */
  selectable?: boolean;
}

/** Mirrors the source `data-props` block. */
export const LIST_PAGE_PROPS: Record<string, TemplateProp> = {
  opState: {
    editor: 'enum',
    options: ['populated', 'loading', 'empty', 'filtered-zero', 'error'],
    default: 'populated',
    section: 'Table state',
  },
  density: { editor: 'enum', options: ['0', '-2', '-4'], default: '0', section: 'Table state' },
  selectable: { editor: 'boolean', default: true, section: 'Table state' },
};

interface InvoiceRow {
  id: string;
  number: string;
  customer: string;
  status: string;
  issued: string;
  due: string;
  amount: string;
}

// Source lines 36-37: status badge cell. React.createElement('span', { style: {...} }, label), verbatim.
const STATUS: Record<string, [string, string]> = {
  Paid: ['tertiary-container', 'on-tertiary-container'],
  Sent: ['secondary-container', 'on-secondary-container'],
  Draft: ['surface-container-highest', 'on-surface-variant'],
  Overdue: ['error-container', 'on-error-container'],
};
const badge = (label: string, bg: string, ink: string) => (
  <span style={{ background: `var(--md-sys-color-${bg})`, color: `var(--md-sys-color-${ink})`, borderRadius: 8, padding: '4px 10px', fontSize: 12, lineHeight: '16px', letterSpacing: '0.5px', fontWeight: 500, whiteSpace: 'nowrap' }}>{label}</span>
);

// Source lines 44-74 (`renderVals`), verbatim. Hoisted: they do not depend on props or state.
const DEFAULT_SORT: M3DataTableSort = { key: 'issued', dir: 'desc' };

const NAV_ITEMS: Array<Record<string, unknown>> = [
  { labelText: 'Invoices', icon: 'Mail', badge: 'large', badgeCount: 3 },
  { labelText: 'Records', icon: 'Folder' },
  { labelText: 'Reports', icon: 'Schedule' },
  { labelText: 'Settings', icon: 'Settings' },
];

const COLUMNS: M3DataTableColumn<InvoiceRow>[] = [
  { key: 'number', header: 'Invoice', priority: 1, sortable: true },
  { key: 'customer', header: 'Customer', priority: 2, sortable: true },
  { key: 'status', header: 'Status', priority: 2, render: (r) => badge(r.status, ...STATUS[r.status]) },
  { key: 'issued', header: 'Issued', priority: 3, sortable: true },
  { key: 'due', header: 'Due', priority: 4 },
  { key: 'amount', header: 'Amount', priority: 2, numeric: true, sortable: true },
];

const ROWS: InvoiceRow[] = [
  { id: 'INV-2041', number: 'INV-2041', customer: 'Acme GmbH', status: 'Sent', issued: '12 Aug 2026', due: '26 Aug 2026', amount: '€4,820.00' },
  { id: 'INV-2040', number: 'INV-2040', customer: 'Borealis AG', status: 'Paid', issued: '08 Aug 2026', due: '22 Aug 2026', amount: '€1,150.00' },
  { id: 'INV-2039', number: 'INV-2039', customer: 'Cantor Labs', status: 'Overdue', issued: '28 Jul 2026', due: '11 Aug 2026', amount: '€9,300.00' },
  { id: 'INV-2038', number: 'INV-2038', customer: 'Delta Werke', status: 'Paid', issued: '24 Jul 2026', due: '07 Aug 2026', amount: '€2,675.50' },
  { id: 'INV-2037', number: 'INV-2037', customer: 'Eismann & Co', status: 'Draft', issued: '21 Jul 2026', due: '—', amount: '€780.00' },
  { id: 'INV-2036', number: 'INV-2036', customer: 'Fahrwerk OHG', status: 'Sent', issued: '17 Jul 2026', due: '31 Jul 2026', amount: '€3,410.00' },
  { id: 'INV-2035', number: 'INV-2035', customer: 'Glashaus KG', status: 'Paid', issued: '10 Jul 2026', due: '24 Jul 2026', amount: '€12,940.00' },
  { id: 'INV-2034', number: 'INV-2034', customer: 'Hanse Marine', status: 'Paid', issued: '02 Jul 2026', due: '16 Jul 2026', amount: '€560.25' },
];

// onClick handlers are empty no-ops in the source.
const BULK_ACTIONS: M3DataTableBulkAction[] = [
  { label: 'Export', icon: 'Download', onClick: () => {} },
  { label: 'Send reminder', icon: 'Send', onClick: () => {} },
  { label: 'Delete', icon: 'Delete', destructive: true, onClick: () => {} },
];

const PAGINATION: M3DataTablePagination = { from: 1, to: 8, total: 126 };

export function ListPage({ opState: opStateProp, density: densityProp, selectable: selectableProp }: ListPageProps) {
  // state = { navIndex: 0 }
  const [navIndex, setNavIndex] = React.useState(0);

  const opState = opStateProp ?? 'populated';
  const density = Number(densityProp ?? 0) as 0 | -2 | -4;
  const selectable = selectableProp ?? true;

  return (
    <div style={{ display: 'flex', height: '100vh', background: 'var(--md-sys-color-surface)', color: 'var(--md-sys-color-on-surface)', fontFamily: 'Roboto,sans-serif' }}>
      {/* source: style="flex:none;border-inline-end:1px solid var(--md-sys-color-outline-variant)" is dropped by the runtime (no host-style props), so it is not applied */}
      <ScHost>
        <M3NavigationRail items={NAV_ITEMS} selectedIndex={navIndex} onSelect={setNavIndex} label="Workspace" height="100vh" />
      </ScHost>
      <main style={{ flex: '1', minWidth: '0', overflow: 'auto', padding: '24px 32px 32px', display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '1440px' }}>
        <header style={{ display: 'flex', alignItems: 'flex-end', gap: '16px', flexWrap: 'wrap' }}>
          <div style={{ flex: '1', minWidth: '240px' }}>
            <h1 style={{ margin: '0', fontSize: '32px', lineHeight: '40px', fontWeight: '400' }}>Invoices</h1>
            <p style={{ margin: '4px 0 0', color: 'var(--md-sys-color-on-surface-variant)', fontSize: '14px', lineHeight: '20px', letterSpacing: '0.25px' }}>126 records · Berlin workspace</p>
          </div>
          <ScHost>
            <M3Button variant="filled" showIcon icon="Add" label="Create invoice" />
          </ScHost>
        </header>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {/* source: style="width:360px;flex:none" -> only width:360px reaches the host wrapper; the field stays 210px wide */}
          <ScHost hostStyle={{ width: '360px' }}>
            <M3TextField variant="outlined" label="Search invoices" leadingIcon showSupporting={false} />
          </ScHost>
          <ScHost>
            <M3FilterChip label="Status" showTrailingIcon />
          </ScHost>
          <ScHost>
            <M3FilterChip label="Owner" showTrailingIcon />
          </ScHost>
          <ScHost>
            <M3FilterChip label="Issued date" showTrailingIcon />
          </ScHost>
        </div>
        <ScHost>
          <M3DataTable
            caption="Invoices"
            columns={COLUMNS}
            rows={ROWS}
            selectable={selectable}
            bulkActions={BULK_ACTIONS}
            pagination={PAGINATION}
            defaultSort={DEFAULT_SORT}
            opState={opState}
            density={density}
            stateIcon="Archive"
            stateText="No invoices yet — create the first one for this workspace."
            stateActionLabel="Create invoice"
          />
        </ScHost>
      </main>
    </div>
  );
}

export default ListPage;
