'use client';

import * as React from 'react';
import {
  M3AssistiveChip,
  M3Badge,
  M3Card,
  M3InputChip,
  M3SideSheet,
  M3Tabs,
} from '@/design-system';
import { ROWS, initials, usd } from './data';
import { StatusLabel } from './DataTableWorkspace';
import {
  cardBody, KitButton,
  KitCardHeader,
  KitChipGroup,
  KitDivider,
  KitIconButton,
  KitList,
  KitListItem,
  KitListSubheader,
  KitTabPanel,
} from './composed';
import { KitSplitButton } from './composed-overlays';

type Tab = 'overview' | 'lines' | 'history';
const TAB_ORDER: Tab[] = ['overview', 'lines', 'history'];

export interface ListDetailProps {
  initialId?: string | null;
  onArchive: (id: string) => void;
}

export function ListDetail({ initialId, onArchive }: ListDetailProps) {
  const [sel, setSel] = React.useState<string>(initialId || '4821');
  const [tab, setTab] = React.useState<Tab>('overview');
  const [sheet, setSheet] = React.useState(true);
  const row = ROWS.filter((r) => r.id === sel)[0] || ROWS[0];

  const field = (label: string, value: string) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <span
        style={{
          color: 'var(--md-sys-color-on-surface-variant)',
          fontSize: 'var(--md-sys-typescale-body-small-size)',
          letterSpacing: 'var(--md-sys-typescale-body-small-tracking)',
        }}
      >
        {label}
      </span>
      <span className="md-tabular" style={{ fontSize: 'var(--md-sys-typescale-body-large-size)' }}>
        {value}
      </span>
    </div>
  );

  // M3Tabs takes tabs as { label: string }; "Line items" carries a count badge, which has no slot in
  // M3Tabs, so the label is passed as a node. M3Tab renders `{label}` as a child, so this works at
  // runtime; the cast is the only place the declared `string` type is bypassed (PORT-NOTES.md §3).
  const lineItemsLabel = (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
      Line items
      <M3Badge size="lg" count={4} />
    </span>
  ) as unknown as string;

  return (
    <div style={{ display: 'flex', height: '100%', minHeight: 0 }}>
      <div
        style={{
          width: 'var(--md-sys-layout-pane-fixed)',
          flex: '0 0 auto',
          minHeight: 0,
          overflowY: 'auto',
          borderInlineEnd: '1px solid var(--md-sys-color-outline-variant)',
        }}
      >
        <KitList>
          <KitListSubheader>Overdue</KitListSubheader>
          {ROWS.filter((r) => r.status === 'Overdue').map((r) => (
            <KitListItem
              key={r.id}
              lines={2}
              headline={'Invoice ' + r.id}
              supportingText={r.customer + ' · $' + usd(r.amount)}
              leadingAvatar={initials(r.customer)}
              trailingText={r.due}
              selected={sel === r.id}
              onClick={() => setSel(r.id)}
            />
          ))}
          <KitListSubheader>Open</KitListSubheader>
          {ROWS.filter((r) => r.status !== 'Overdue').map((r) => (
            <KitListItem
              key={r.id}
              lines={2}
              headline={'Invoice ' + r.id}
              supportingText={r.customer + ' · $' + usd(r.amount)}
              leadingAvatar={initials(r.customer)}
              trailingText={r.due}
              selected={sel === r.id}
              onClick={() => setSel(r.id)}
            />
          ))}
        </KitList>
      </div>

      <div style={{ flex: 1, minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        <div
          style={{
            padding: 'var(--md-sys-spacing-6)',
            paddingBlockEnd: 'var(--md-sys-spacing-4)',
            display: 'flex',
            alignItems: 'flex-start',
            gap: 'var(--md-sys-spacing-4)',
          }}
        >
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--md-sys-spacing-3)' }}>
              <h2
                style={{
                  fontSize: 'var(--md-sys-typescale-headline-medium-size)',
                  lineHeight: 'var(--md-sys-typescale-headline-medium-line-height)',
                  fontWeight: 400,
                }}
              >
                {'Invoice ' + row.id}
              </h2>
              <StatusLabel value={row.status} />
            </div>
            <p
              style={{
                marginBlockStart: 4,
                color: 'var(--md-sys-color-on-surface-variant)',
                fontSize: 'var(--md-sys-typescale-body-medium-size)',
              }}
            >
              {row.customer + ' · net 30 · due ' + row.due}
            </p>
          </div>
          <KitSplitButton
            menuLabel="More save options"
            actions={[
              { value: 'a', label: 'Send and archive', icon: 'archive' },
              { value: 'b', label: 'Send a reminder', icon: 'notifications' },
            ]}
          >
            Send
          </KitSplitButton>
          <KitIconButton icon="archive" label={'Archive invoice ' + row.id} onClick={() => onArchive(row.id)} />
          <KitIconButton
            icon={sheet ? 'right_panel_close' : 'right_panel_open'}
            label={sheet ? 'Hide details panel' : 'Show details panel'}
            onClick={() => setSheet((s) => !s)}
          />
        </div>

        <M3Tabs
          variant="secondary"
          layout="label"
          configuration="scrollable"
          defaultIndex={0}
          tabs={[{ label: 'Overview' }, { label: lineItemsLabel }, { label: 'History' }]}
          onChange={(i) => setTab(TAB_ORDER[i])}
          // MUI's Tabs root adds its 1 px bottom border below the 48 dp tablist; M3Tabs paints its divider inside the 48 dp.
          style={{ width: '100%', paddingInline: 'var(--md-sys-spacing-6)', marginBlockEnd: 1 }}
        />

        <div
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            padding: 'var(--md-sys-spacing-6)',
          }}
        >
          {tab === 'overview' ? (
            <KitTabPanel
              value="overview"
              style={{ display: 'flex', flexDirection: 'column', gap: 'var(--md-sys-spacing-6)' }}
            >
              <M3Card variant="outlined">
                <div style={cardBody('outlined')}>
                  <KitCardHeader title="Amounts" subhead="All figures in USD" />
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(4, 1fr)',
                      gap: 'var(--md-sys-spacing-6)',
                      marginBlockStart: 'var(--md-sys-spacing-4)',
                    }}
                  >
                    {field('Subtotal', '$' + usd(row.amount * 0.84))}
                    {field('VAT (19%)', '$' + usd(row.amount * 0.16))}
                    {field('Total', '$' + usd(row.amount))}
                    {field('Paid', '$0.00')}
                  </div>
                </div>
              </M3Card>
              <M3Card variant="outlined">
                <div style={cardBody('outlined')}>
                  <KitCardHeader title="Terms" />
                  <p
                    style={{
                      marginBlockStart: 'var(--md-sys-spacing-2)',
                      maxInlineSize: '72ch',
                      color: 'var(--md-sys-color-on-surface-variant)',
                      fontSize: 'var(--md-sys-typescale-body-large-size)',
                      lineHeight: 'var(--md-sys-typescale-body-large-line-height)',
                    }}
                  >
                    Payment is due 30 days from the issue date. Late payments accrue interest at the statutory rate.
                  </p>
                  <KitChipGroup label="Tags" style={{ marginBlockStart: 'var(--md-sys-spacing-4)' }}>
                    <M3InputChip label="Berlin" onRemove={() => {}} />
                    <M3InputChip label="Q3" onRemove={() => {}} />
                    <M3AssistiveChip chipStyle="outlined" configuration="icon" icon="add" label="Add tag" />
                  </KitChipGroup>
                </div>
              </M3Card>
            </KitTabPanel>
          ) : tab === 'lines' ? (
            <KitTabPanel value="lines">
              <KitList>
                {(
                  [
                    ['Freight forwarding', 4, 1980],
                    ['Customs handling', 1, 640],
                    ['Storage, 14 days', 14, 42],
                    ['Insurance', 1, 310],
                  ] as const
                ).map(([n, q, p]) => (
                  <KitListItem
                    key={n}
                    lines={2}
                    headline={n}
                    supportingText={q + ' × $' + usd(p)}
                    leadingIcon="inventory_2"
                    trailingText={'$' + usd(q * p)}
                  />
                ))}
              </KitList>
            </KitTabPanel>
          ) : (
            <KitTabPanel value="history">
              <KitList>
                {(
                  [
                    ['Issued', '5 Jul 2026 · Ada Lovelace'],
                    ['Sent to customer', '5 Jul 2026 · system'],
                    ['Reminder sent', '2 Aug 2026 · system'],
                    ['Marked overdue', '6 Aug 2026 · system'],
                  ] as const
                ).map(([h, s]) => (
                  <KitListItem key={h} lines={2} headline={h} supportingText={s} leadingIcon="history" />
                ))}
              </KitList>
            </KitTabPanel>
          )}
        </div>
      </div>

      {sheet ? (
        // EntSideSheet's Drawer root (the docked wrapper) carries the 1 px divider; the rounded paper sits inside it.
        <div
          style={{
            width: 'var(--md-sys-layout-pane-fixed)',
            flex: '0 0 auto',
            display: 'flex',
            borderInlineStart: '1px solid var(--md-sys-color-outline-variant)',
          }}
        >
          <M3SideSheet
            type="modal"
            presentation="inline"
            headline="Customer"
            showActions={false}
            onClose={() => setSheet(false)}
            style={{
              width: 'var(--md-sys-layout-pane-fixed)',
              flexShrink: 0,
              borderRadius: 0,
              borderStartStartRadius: 'var(--md-sys-shape-corner-large)',
              borderEndStartRadius: 'var(--md-sys-shape-corner-large)',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--md-sys-spacing-6)',
                paddingInline: 24,
                paddingBlockEnd: 24,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--md-sys-spacing-4)' }}>
                <span
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: '50%',
                    display: 'grid',
                    placeItems: 'center',
                    background: 'var(--md-sys-color-tertiary-container)',
                    color: 'var(--md-sys-color-on-tertiary-container)',
                    fontSize: 'var(--md-sys-typescale-title-large-size)',
                    fontWeight: 500,
                  }}
                >
                  {initials(row.customer)}
                </span>
                <div style={{ minWidth: 0 }}>
                  <div
                    className="md-truncate"
                    style={{ fontSize: 'var(--md-sys-typescale-title-medium-size)', fontWeight: 500 }}
                  >
                    {row.customer}
                  </div>
                  <div
                    style={{
                      color: 'var(--md-sys-color-on-surface-variant)',
                      fontSize: 'var(--md-sys-typescale-body-medium-size)',
                    }}
                  >
                    Customer since 2019
                  </div>
                </div>
              </div>
              <KitDivider semantic />
              {field('Outstanding balance', '$18,720.00')}
              {field('Average days to pay', '34')}
              {field('Credit limit', '$50,000.00')}
              <KitButton variant="outlined" icon="open_in_new" fullWidth>
                Open customer
              </KitButton>
            </div>
          </M3SideSheet>
        </div>
      ) : null}
    </div>
  );
}
