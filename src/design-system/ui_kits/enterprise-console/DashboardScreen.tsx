'use client';

import * as React from 'react';
import { M3Card, M3Icon } from '@/design-system';
import { ROWS, initials, usd } from './data';
import {
  cardBody, KitButton,
  KitCardActions,
  KitCardHeader,
  KitIconButton,
  KitList,
  KitListItem,
  KitProgress,
  KitSegmentedButtons,
  KitTooltip,
} from './composed';

export interface MetricProps {
  label: string;
  value: string;
  caption: string;
  tone?: string;
}

export function Metric({ label, value, caption, tone = 'on-surface' }: MetricProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <span
        style={{
          color: 'var(--md-sys-color-on-surface-variant)',
          fontSize: 'var(--md-sys-typescale-label-medium-size)',
          letterSpacing: 'var(--md-sys-typescale-label-medium-tracking)',
          fontWeight: 500,
        }}
      >
        {label}
      </span>
      <span
        className="md-tabular"
        style={{
          color: 'var(--md-sys-color-' + tone + ')',
          fontSize: 'var(--md-sys-typescale-display-small-size)',
          lineHeight: 'var(--md-sys-typescale-display-small-line-height)',
        }}
      >
        {value}
      </span>
      <span
        style={{
          color: 'var(--md-sys-color-on-surface-variant)',
          fontSize: 'var(--md-sys-typescale-label-medium-size)',
        }}
      >
        {caption}
      </span>
    </div>
  );
}

type Range = 'w' | 'm' | 'q';

export function DashboardScreen() {
  const [range, setRange] = React.useState<Range>('m');
  return (
    <div
      style={{
        padding: 'var(--md-sys-spacing-6)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--md-sys-spacing-6)',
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
            Receivables overview
          </h2>
          <p
            style={{
              marginBlockStart: 4,
              color: 'var(--md-sys-color-on-surface-variant)',
              fontSize: 'var(--md-sys-typescale-body-medium-size)',
            }}
          >
            Berlin workspace · updated 4 minutes ago
          </p>
        </div>
        <KitSegmentedButtons<Range>
          label="Time range"
          value={range}
          onChange={setRange}
          segments={[
            { value: 'w', label: 'Week' },
            { value: 'm', label: 'Month' },
            { value: 'q', label: 'Quarter' },
          ]}
        />
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: 'var(--md-sys-spacing-6)' }}>
        {(
          [
            ['Outstanding', '$108,006', '240 open invoices', 'on-surface'],
            ['Overdue', '$18,720', '2 invoices past due', 'error'],
            ['Collected this month', '$68,315', '+12% vs July', 'on-surface'],
            ['Average days to pay', '34', 'target 30', 'on-surface'],
          ] as const
        ).map(([l, v, c, t]) => (
          <M3Card key={l} variant="filled" style={{ gridColumn: 'span 3' }}>
            <div style={cardBody('filled')}>
              <Metric label={l} value={v} caption={c} tone={t} />
            </div>
          </M3Card>
        ))}

        <M3Card variant="outlined" style={{ gridColumn: 'span 6' }}>
          <div style={cardBody('outlined')}>
            <KitCardHeader
              title="Ageing"
              subhead="Share of the outstanding balance by bucket"
              trailing={
                <KitTooltip text="Buckets follow the statutory reporting periods" placement="bottom">
                  <KitIconButton icon="help" label="About ageing buckets" />
                </KitTooltip>
              }
            />
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--md-sys-spacing-4)',
                marginBlockStart: 'var(--md-sys-spacing-4)',
              }}
            >
              {(
                [
                  ['Current', 62],
                  ['1–30 days', 24],
                  ['31–60 days', 9],
                  ['60+ days', 5],
                ] as const
              ).map(([l, v]) => (
                <div
                  key={l}
                  style={{ display: 'flex', alignItems: 'center', gap: 'var(--md-sys-spacing-4)' }}
                >
                  <span
                    style={{ width: 100, flex: '0 0 auto', fontSize: 'var(--md-sys-typescale-body-medium-size)' }}
                  >
                    {l}
                  </span>
                  <KitProgress value={v} label={l + ' share of balance'} />
                  <span
                    className="md-tabular"
                    style={{
                      width: 40,
                      flex: '0 0 auto',
                      textAlign: 'end',
                      color: 'var(--md-sys-color-on-surface-variant)',
                      fontSize: 'var(--md-sys-typescale-body-medium-size)',
                    }}
                  >
                    {v + '%'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </M3Card>

        <M3Card variant="outlined" style={{ gridColumn: 'span 6' }}>
          <div style={cardBody('outlined')}>
            <KitCardHeader title="Needs attention" subhead="Sorted by days overdue" />
            <KitList style={{ marginInline: '-16px', marginBlockStart: '8px', background: 'transparent' }}>
              {ROWS.slice(0, 4).map((r) => (
                <KitListItem
                  key={r.id}
                  lines={2}
                  headline={'Invoice ' + r.id}
                  supportingText={r.customer}
                  leadingAvatar={initials(r.customer)}
                  trailingText={'$' + usd(r.amount)}
                  trailing={<KitIconButton icon="chevron_right" label={'Open invoice ' + r.id} />}
                />
              ))}
            </KitList>
            <KitCardActions>
              <KitButton variant="text">View all</KitButton>
            </KitCardActions>
          </div>
        </M3Card>

        <M3Card variant="outlined" style={{ gridColumn: 'span 12' }}>
          <div style={cardBody('outlined')}>
            <KitCardHeader title="Collections trend" subhead="Left blank deliberately" />
            <div
              style={{
                marginBlockStart: 'var(--md-sys-spacing-4)',
                height: 140,
                display: 'grid',
                placeItems: 'center',
                gap: 8,
                border: '1px dashed var(--md-sys-color-outline-variant)',
                borderRadius: 'var(--md-sys-shape-corner-medium)',
                textAlign: 'center',
                padding: 16,
              }}
            >
              <M3Icon name="show_chart" size={48} style={{ color: 'var(--md-sys-color-on-surface-variant)' }} />
              <p
                style={{
                  maxInlineSize: '52ch',
                  color: 'var(--md-sys-color-on-surface-variant)',
                  fontSize: 'var(--md-sys-typescale-body-medium-size)',
                }}
              >
                The sources define the chart colour ramp and the 3:1 adjacency rule, but no chart component and no
                data-visualisation specs. Nothing is invented here — supply the spec and this slot gets built.
              </p>
            </div>
          </div>
        </M3Card>
      </div>
    </div>
  );
}
