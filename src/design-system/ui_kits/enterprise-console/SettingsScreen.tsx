'use client';

import * as React from 'react';
import { M3Card, M3RadioGroup } from '@/design-system';
import { SECTIONS, type SettingsSection } from './data';
import { cardBody, KitButton, KitCardHeader, KitDivider, KitList, KitListItem } from './composed';
import { KitCheckboxField, KitDatePicker, KitSlider, KitSwitch, KitTextField } from './composed-inputs';

type SwitchKey = 'email' | 'digest' | 'overdue';
type Cycle = 'm' | 'y';

export interface SettingsScreenProps {
  onToast: (message: string) => void;
}

export function SettingsScreen({ onToast }: SettingsScreenProps) {
  const [section, setSection] = React.useState<SettingsSection>('notifications');
  const [switches, setSwitches] = React.useState<Record<SwitchKey, boolean>>({
    email: true,
    digest: false,
    overdue: true,
  });
  const [cycle, setCycle] = React.useState<Cycle>('m');
  const [limit, setLimit] = React.useState(25000);
  const [name, setName] = React.useState('Berlin workspace');

  const flip = (k: SwitchKey, label: string) => {
    setSwitches((s) => ({ ...s, [k]: !s[k] }));
    onToast(switches[k] ? label + ' turned off' : label + ' turned on');
  };

  return (
    <div style={{ display: 'flex', minHeight: '100%' }}>
      <div
        style={{
          width: 280,
          flex: '0 0 auto',
          paddingBlock: 'var(--md-sys-spacing-3)',
          borderInlineEnd: '1px solid var(--md-sys-color-outline-variant)',
        }}
      >
        <KitList>
          {SECTIONS.map((s) => (
            <KitListItem
              key={s.value}
              headline={s.label}
              leadingIcon={s.icon}
              selected={section === s.value}
              onClick={() => setSection(s.value)}
            />
          ))}
        </KitList>
      </div>

      <div style={{ flex: 1, minWidth: 0, padding: 'var(--md-sys-spacing-6)', maxWidth: 840 }}>
        <h2
          style={{
            fontSize: 'var(--md-sys-typescale-headline-medium-size)',
            lineHeight: 'var(--md-sys-typescale-headline-medium-line-height)',
            fontWeight: 400,
          }}
        >
          {SECTIONS.filter((s) => s.value === section)[0].label}
        </h2>
        <p
          style={{
            marginBlockStart: 4,
            marginBlockEnd: 'var(--md-sys-spacing-8)',
            color: 'var(--md-sys-color-on-surface-variant)',
            // PASS B (improvement): the source wrote `var(--md-sys-typescale-body-medium)`, which is not a defined custom
            // property (the tokens publish -size / -line-height / -tracking / -weight), so the declaration was invalid at
            // computed-value time and the paragraph silently inherited 16 px. It now uses the defined body-medium size.
            fontSize: 'var(--md-sys-typescale-body-medium-size)',
          }}
        >
          Changes to switches apply immediately. Fields save when you select Save changes.
        </p>

        {section === 'notifications' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--md-sys-spacing-2)' }}>
            <KitSwitch
              label="Email notifications"
              supportingText="Sent to ada@acme.com"
              checked={switches.email}
              onChange={() => flip('email', 'Email notifications')}
            />
            <KitDivider />
            <KitSwitch
              label="Weekly digest"
              supportingText="Every Monday at 09:00"
              checked={switches.digest}
              onChange={() => flip('digest', 'Weekly digest')}
            />
            <KitDivider />
            <KitSwitch
              label="Overdue alerts"
              supportingText="As soon as an invoice passes its due date"
              checked={switches.overdue}
              onChange={() => flip('overdue', 'Overdue alerts')}
            />
          </div>
        ) : section === 'billing' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--md-sys-spacing-6)' }}>
            <M3RadioGroup
              name="cycle"
              label="Billing cycle"
              value={cycle}
              onChange={(v: Cycle) => setCycle(v)}
              options={[
                { value: 'm', label: 'Monthly' },
                { value: 'y', label: 'Annual — 2 months free' },
              ]}
            />
            <div style={{ maxWidth: 480 }}>
              <KitSlider
                label="Default credit limit"
                min={0}
                max={50000}
                step={5000}
                value={limit}
                valueText={'$' + limit.toLocaleString()}
                showStops
                onChange={setLimit}
              />
            </div>
            <M3Card variant="outlined">
              <div style={cardBody('outlined')}>
                <KitCardHeader title="Next invoice date" subhead="Docked date picker, per §3.9" />
                <div style={{ marginBlockStart: 'var(--md-sys-spacing-4)' }}>
                  <KitDatePicker month="September 2026" selected={1} today={8} firstDayOffset={2} days={30} />
                </div>
              </div>
            </M3Card>
          </div>
        ) : section === 'access' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--md-sys-spacing-4)', maxWidth: 480 }}>
            <KitCheckboxField
              checked
              label="Require two-factor authentication"
              supportingText="Applies to every member of this workspace"
            />
            <KitCheckboxField checked={false} label="Allow API tokens" />
            <KitCheckboxField checked={false} label="Restrict export to admins" />
            <KitTextField
              variant="outlined"
              label="Allowed email domains"
              value="acme.com, acme.de"
              supportingText="Comma-separated"
            />
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--md-sys-spacing-6)', maxWidth: 480 }}>
            <KitTextField label="Workspace name" value={name} onChange={setName} counterMax={40} />
            <KitTextField
              label="Tax identifier"
              value="DE 123 456 789"
              supportingText="Shown on every issued invoice"
              leadingIcon="badge"
            />
            <KitTextField label="Billing address" value={'Chausseestraße 1\n10115 Berlin'} multiline rows={3} />
          </div>
        )}

        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: 'var(--md-sys-spacing-2)',
            marginBlockStart: 'var(--md-sys-spacing-8)',
            paddingBlockStart: 'var(--md-sys-spacing-4)',
            borderBlockStart: '1px solid var(--md-sys-color-outline-variant)',
          }}
        >
          <KitButton variant="text">Discard</KitButton>
          <KitButton variant="filled" onClick={() => onToast('Settings saved')}>
            Save changes
          </KitButton>
        </div>
      </div>
    </div>
  );
}
