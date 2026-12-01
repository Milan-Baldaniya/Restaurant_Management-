'use client';

// Port of templates/settings-page/SettingsPage.dc.html (Pass A: faithful 1:1 port, defects preserved).
// Settings: rail, section tabs, grouped toggle rows with supporting text.

import * as React from 'react';
import { M3ListItem, M3NavigationRail, M3Tabs } from '@/design-system';
import { ScHost } from '../dc-runtime';
import type { TemplateProp } from '../types';

export type SettingsPageDensity = '0' | '-2' | '-4';

export interface SettingsPageProps {
  /** Row density as the source's string enum ('0' | '-2' | '-4'); converted with Number(). Source default: '0'. */
  density?: SettingsPageDensity;
}

/** Mirrors the source `data-props` block. */
export const SETTINGS_PAGE_PROPS: Record<string, TemplateProp> = {
  density: { editor: 'enum', options: ['0', '-2', '-4'], default: '0', section: 'Rows' },
};

type ToggleKey = 'alerts' | 'digest' | 'reminders' | 'mentions' | 'sounds';

// Source lines 47, 57-62 (`renderVals`), verbatim.
const TABS = ['General', 'Notifications', 'Security'];
const NAV_ITEMS: Array<Record<string, unknown>> = [
  { labelText: 'Invoices', icon: 'Mail', badge: 'large', badgeCount: 3 },
  { labelText: 'Records', icon: 'Folder' },
  { labelText: 'Reports', icon: 'Schedule' },
  { labelText: 'Settings', icon: 'Settings' },
];

// Row definitions (source lines 48-56): key, title, body, divider.
const EMAIL_ROWS: Array<[ToggleKey, string, string, boolean]> = [
  ['alerts', 'Payment alerts', 'Email when an invoice is paid or bounces', true],
  ['digest', 'Weekly digest', 'Summary of workspace activity every Monday', true],
  ['reminders', 'Due-date reminders', 'Email three days before an invoice falls due', false],
];
const APP_ROWS: Array<[ToggleKey, string, string, boolean]> = [
  ['mentions', 'Mentions', 'Notify when someone mentions you in a note', true],
  ['sounds', 'Notification sounds', 'Play a sound for in-app notifications', false],
];

export function SettingsPage({ density: densityProp }: SettingsPageProps) {
  // state = { toggles: { alerts: true, digest: false, reminders: true, mentions: true, sounds: false } }
  const [t, setToggles] = React.useState<Record<ToggleKey, boolean>>({ alerts: true, digest: false, reminders: true, mentions: true, sounds: false });

  const density = Number(densityProp ?? 0) as 0 | -2 | -4;
  const flip = (k: ToggleKey) => () => setToggles((s) => ({ ...s, [k]: !s[k] }));
  const row = (k: ToggleKey, title: string, body: string, divider: boolean) => ({ title, body, on: t[k], toggle: flip(k), divider });
  const emailRows = EMAIL_ROWS.map((r) => row(...r));
  const appRows = APP_ROWS.map((r) => row(...r));

  return (
    <div style={{ display: 'flex', height: '100vh', background: 'var(--md-sys-color-surface)', color: 'var(--md-sys-color-on-surface)', fontFamily: 'Roboto,sans-serif' }}>
      {/* source: style="flex:none;border-inline-end:1px solid var(--md-sys-color-outline-variant)" is dropped by the runtime (no host-style props), so it is not applied */}
      <ScHost>
        <M3NavigationRail items={NAV_ITEMS} selectedIndex={3} label="Workspace" height="100vh" />
      </ScHost>
      <main style={{ flex: '1', minWidth: '0', overflow: 'auto', padding: '24px 32px 32px' }}>
        <div style={{ maxWidth: '840px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <h1 style={{ margin: '0', fontSize: '32px', lineHeight: '40px', fontWeight: '400' }}>Settings</h1>
          {/* source: style="border-bottom:1px solid var(--md-sys-color-outline-variant)" is dropped by the runtime, so it is not applied */}
          <ScHost>
            <M3Tabs variant="secondary" configuration="fixed" layout="label" tabs={TABS} defaultIndex={1} ariaLabel="Settings sections" />
          </ScHost>
          <section style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <h2 style={{ margin: '0 0 4px', fontSize: '14px', lineHeight: '20px', fontWeight: '500', color: 'var(--md-sys-color-on-surface-variant)' }}>Email</h2>
            <div style={{ border: '1px solid var(--md-sys-color-outline-variant)', borderRadius: '12px', overflow: 'hidden' }}>
              {emailRows.map((r, i) => (
                <ScHost key={i}>
                  <M3ListItem condition="2" leading="none" trailing="switch" supportingText headlineText={r.title} supportingLineText={r.body} selected={r.on} onToggle={r.toggle} selectionOwner="row" interactive showDivider={r.divider} density={density} />
                </ScHost>
              ))}
            </div>
          </section>
          <section style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <h2 style={{ margin: '0 0 4px', fontSize: '14px', lineHeight: '20px', fontWeight: '500', color: 'var(--md-sys-color-on-surface-variant)' }}>In-app</h2>
            <div style={{ border: '1px solid var(--md-sys-color-outline-variant)', borderRadius: '12px', overflow: 'hidden' }}>
              {appRows.map((r, i) => (
                <ScHost key={i}>
                  <M3ListItem condition="2" leading="none" trailing="switch" supportingText headlineText={r.title} supportingLineText={r.body} selected={r.on} onToggle={r.toggle} selectionOwner="row" interactive showDivider={r.divider} density={density} />
                </ScHost>
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default SettingsPage;
