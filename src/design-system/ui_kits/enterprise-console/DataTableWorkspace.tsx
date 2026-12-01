'use client';

import * as React from 'react';
import { M3AssistiveChip, M3Checkbox, M3FilterChip, M3Menu } from '@/design-system';
import { ROWS, STATUS, usd, type InvoiceStatus } from './data';
import {
  KitButton,
  KitChipGroup,
  KitDivider,
  KitIconButton,
  KitSegmentedButtons,
  KitToolbar,
} from './composed';

export interface StatusLabelProps {
  value: string;
}

export function StatusLabel({ value }: StatusLabelProps) {
  const s = STATUS[value as InvoiceStatus] || STATUS.Draft;
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        height: 24,
        paddingInline: 8,
        borderRadius: 'var(--md-sys-shape-corner-small)',
        background: 'var(--md-sys-color-' + s[0] + ')',
        color: 'var(--md-sys-color-' + s[1] + ')',
        fontSize: 'var(--md-sys-typescale-label-medium-size)',
        letterSpacing: 'var(--md-sys-typescale-label-medium-tracking)',
        fontWeight: 500,
      }}
    >
      <span className="material-symbols-rounded" aria-hidden="true" style={{ fontSize: 16, width: 16, height: 16 }}>
        {s[2]}
      </span>
      {value}
    </span>
  );
}

export interface DataTableWorkspaceProps {
  query: string;
  onOpenRow: (id: string) => void;
  onCreate: () => void;
}

type Density = 'comfortable' | 'compact';

// MUI's checkbox root is 46x46 (the 48 dp target is an overlay on its input); M3Checkbox's standalone box is 48x48.
// The 46 dp layout box keeps the table's first column at the baseline width; the glyph and 48 dp target overflow it.
const CHECKBOX_BOX: React.CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'center', width: 46, height: 46 };

export function DataTableWorkspace({ query, onOpenRow, onCreate }: DataTableWorkspaceProps) {
  const [filters, setFilters] = React.useState<Record<string, boolean>>({ Overdue: true, Draft: false });
  const [selected, setSelected] = React.useState<string[]>([]);
  const [menuFor, setMenuFor] = React.useState<string | null>(null);
  const [density, setDensity] = React.useState<Density>('comfortable');
  const rowH = density === 'compact' ? 44 : 56;

  const rows = ROWS.filter((r) => {
    const active = Object.keys(filters).filter((k) => filters[k]);
    const byFilter = active.length === 0 || active.indexOf(r.status) > -1;
    const q = query.trim().toLowerCase();
    return byFilter && (!q || r.id.indexOf(q) > -1 || r.customer.toLowerCase().indexOf(q) > -1);
  });
  const allOn = selected.length === rows.length && rows.length > 0;
  const toggle = (id: string) =>
    setSelected((s) => (s.indexOf(id) > -1 ? s.filter((x) => x !== id) : s.concat([id])));

  const cell: React.CSSProperties = {
    padding: '0 16px',
    fontSize: 'var(--md-sys-typescale-body-medium-size)',
    letterSpacing: 'var(--md-sys-typescale-body-medium-tracking)',
    color: 'var(--md-sys-color-on-surface)',
  };
  const head: React.CSSProperties = {
    padding: '0 16px',
    textAlign: 'start',
    height: 48,
    fontSize: 'var(--md-sys-typescale-title-small-size)',
    letterSpacing: 'var(--md-sys-typescale-title-small-tracking)',
    fontWeight: 500,
    color: 'var(--md-sys-color-on-surface-variant)',
    background: 'var(--md-sys-color-surface)',
    position: 'sticky',
    top: 0,
    zIndex: 10,
    borderBlockEnd: '1px solid var(--md-sys-color-outline-variant)',
  };

  return (
    <div
      style={{
        padding: 'var(--md-sys-spacing-6)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--md-sys-spacing-4)',
        maxWidth: 'var(--md-sys-layout-max-content)',
      }}
    >
      <header style={{ display: 'flex', alignItems: 'flex-end', gap: 'var(--md-sys-spacing-4)' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h2
            style={{
              fontSize: 'var(--md-sys-typescale-headline-medium-size)',
              lineHeight: 'var(--md-sys-typescale-headline-medium-line-height)',
              fontWeight: 400,
            }}
          >
            Accounts receivable
          </h2>
          <p
            style={{
              marginBlockStart: 4,
              color: 'var(--md-sys-color-on-surface-variant)',
              fontSize: 'var(--md-sys-typescale-body-medium-size)',
            }}
          >
            Invoices issued from the Berlin workspace.
          </p>
        </div>
        <KitButton variant="filled" icon="add" onClick={onCreate}>
          Create invoice
        </KitButton>
      </header>

      {selected.length > 0 ? (
        <KitToolbar
          label="Bulk invoice actions"
          style={{
            background: 'var(--md-sys-color-secondary-container)',
            borderRadius: 'var(--md-sys-shape-corner-medium)',
            color: 'var(--md-sys-color-on-secondary-container)',
          }}
        >
          <KitIconButton icon="close" label="Exit selection" onClick={() => setSelected([])} />
          <span
            aria-live="polite"
            style={{ fontSize: 'var(--md-sys-typescale-title-medium-size)', fontWeight: 500 }}
          >
            {selected.length + ' of 240 selected'}
          </span>
          <span style={{ flex: 1 }} />
          <KitButton variant="text" icon="send">
            Send
          </KitButton>
          <KitButton variant="text" icon="download">
            Export
          </KitButton>
          <KitDivider orientation="vertical" />
          <KitButton variant="text" icon="archive">
            Archive
          </KitButton>
          <KitIconButton icon="delete" label={'Delete ' + selected.length + ' invoices'} />
        </KitToolbar>
      ) : (
        <KitToolbar
          label="Invoice table actions"
          style={{
            background: 'var(--md-sys-color-surface-container)',
            borderRadius: 'var(--md-sys-shape-corner-medium)',
          }}
        >
          <KitButton variant="tonal" icon="filter_list">
            Filter
          </KitButton>
          <KitDivider orientation="vertical" />
          <KitIconButton icon="sort" label="Sort" />
          <KitIconButton icon="download" label="Export" />
          <KitIconButton icon="print" label="Print" />
          <span style={{ flex: 1 }} />
          <KitSegmentedButtons<Density>
            label="Row density"
            value={density}
            onChange={setDensity}
            segments={[
              { value: 'comfortable', label: 'Comfortable' },
              { value: 'compact', label: 'Compact' },
            ]}
          />
        </KitToolbar>
      )}

      <KitChipGroup label="Applied filters">
        {Object.keys(STATUS).map((k) => (
          <M3FilterChip
            key={k}
            chipStyle="outlined"
            label={k}
            selected={!!filters[k]}
            onClick={() => setFilters((f) => ({ ...f, [k]: !f[k] }))}
          />
        ))}
        {Object.keys(filters).filter((k) => filters[k]).length >= 2 ? (
          <M3AssistiveChip
            chipStyle="outlined"
            configuration="icon"
            icon="close"
            label="Clear all"
            onClick={() => setFilters({})}
          />
        ) : null}
      </KitChipGroup>

      <div
        style={{
          border: '1px solid var(--md-sys-color-outline-variant)',
          borderRadius: 'var(--md-sys-shape-corner-medium)',
          overflow: 'hidden',
          background: 'var(--md-sys-color-surface)',
        }}
      >
        <table style={{ width: '100%' }}>
          <caption
            className="md-truncate"
            style={{
              captionSide: 'top',
              textAlign: 'start',
              padding: '12px 16px',
              color: 'var(--md-sys-color-on-surface-variant)',
              fontSize: 'var(--md-sys-typescale-body-small-size)',
            }}
          >
            Invoices, sorted by due date
          </caption>
          <thead>
            <tr>
              <th scope="col" style={{ ...head, width: 56 }}>
                <M3Checkbox
                  type={selected.length > 0 && !allOn ? 'indeterminate' : allOn ? 'selected' : 'unselected'}
                  onChange={() => setSelected(allOn ? [] : rows.map((r) => r.id))}
                  style={CHECKBOX_BOX}
                />
              </th>
              <th scope="col" style={head}>
                Invoice
              </th>
              <th scope="col" style={head}>
                Customer
              </th>
              <th scope="col" style={head}>
                Status
              </th>
              <th scope="col" style={head}>
                Due
              </th>
              <th scope="col" style={{ ...head, textAlign: 'end' }}>
                Amount
              </th>
              <th scope="col" style={{ ...head, width: 56 }}>
                <span className="md-truncate" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden' }}>
                  Actions
                </span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const on = selected.indexOf(r.id) > -1;
              return (
                <tr
                  key={r.id}
                  className="md-state-layer"
                  aria-selected={on}
                  style={{
                    height: rowH,
                    background: on ? 'var(--md-sys-color-secondary-container)' : 'transparent',
                    borderBlockEnd: '1px solid var(--md-sys-color-outline-variant)',
                    cursor: 'pointer',
                  }}
                >
                  <td style={cell}>
                    <M3Checkbox type={on ? 'selected' : 'unselected'} onChange={() => toggle(r.id)} style={CHECKBOX_BOX} />
                  </td>
                  <td style={cell}>
                    <a
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenRow(r.id);
                      }}
                      style={{ fontWeight: 500 }}
                    >
                      {'Invoice ' + r.id}
                    </a>
                  </td>
                  <td style={{ ...cell, maxWidth: 220 }}>
                    <span className="md-truncate" style={{ display: 'block' }}>
                      {r.customer}
                    </span>
                  </td>
                  <td style={cell}>
                    <StatusLabel value={r.status} />
                  </td>
                  <td style={{ ...cell }} className="md-tabular">
                    {r.due}
                  </td>
                  <td style={{ ...cell, textAlign: 'end' }} className="md-tabular">
                    {'$' + usd(r.amount)}
                  </td>
                  <td style={{ ...cell, position: 'relative' }}>
                    <KitIconButton
                      icon="more_vert"
                      label={'More actions for invoice ' + r.id}
                      width="narrow"
                      onClick={() => setMenuFor(menuFor === r.id ? null : r.id)}
                    />
                    {menuFor === r.id ? (
                      <span style={{ position: 'absolute', insetInlineEnd: 8, insetBlockStart: 44 }}>
                        <M3Menu
                          width={143}
                          groups={[
                            [
                              { labelText: 'Open', leadingIcon: 'open_in_new', onSelect: () => setMenuFor(null) },
                              { labelText: 'Duplicate', leadingIcon: 'content_copy', onSelect: () => setMenuFor(null) },
                              { labelText: 'Send…', leadingIcon: 'send', onSelect: () => setMenuFor(null) },
                            ],
                            // `destructive` has no M3MenuItem prop: the item is tagged and kit-overrides gives it the error ink.
                            [{ 'data-kit-destructive': 'true', labelText: 'Delete', leadingIcon: 'delete', onSelect: () => setMenuFor(null) }],
                          ]}
                        />
                      </span>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 'var(--md-sys-spacing-4)',
            height: 56,
            paddingInline: 'var(--md-sys-spacing-4)',
          }}
        >
          <span
            className="md-tabular"
            style={{
              color: 'var(--md-sys-color-on-surface-variant)',
              fontSize: 'var(--md-sys-typescale-body-medium-size)',
            }}
          >
            {'1–' + rows.length + ' of 240'}
          </span>
          <KitIconButton icon="chevron_left" label="Previous page" disabled />
          <KitIconButton icon="chevron_right" label="Next page" />
        </div>
      </div>
    </div>
  );
}
