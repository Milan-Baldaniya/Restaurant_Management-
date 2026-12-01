'use client';

// Port of templates/console-screen/ConsoleScreen.dc.html (Pass A: faithful port, defects preserved).
// M3 scaffold: top app bar, navigation rail, page header, toolbar and content region.
//
// The source composes the `Ent*` wrapper components (EntThemeProvider, EntNavigationRail, EntAppBar,
// EntButton, EntToolbar, EntIconButton), which do not exist in this project. No M3* component reaches their
// geometry, so ./EntCompat reproduces them locally from tokens (+ M3Icon / M3IconButton for glyphs). See
// PORT-NOTES.md section 2 for the mapping and the remaining differences against the baseline.

import * as React from 'react';
import { ScHost } from '../dc-runtime';
import type { TemplateProp } from '../types';
import { ConsoleAppBar, ConsoleButton, ConsoleIconButton, ConsoleNavigationRail, ConsoleToolbar, type ConsoleNavItem } from './EntCompat';
// Side effect: registers the Material Symbols ligature names this template passes unchanged
// (receipt_long, folder_open, monitoring, settings, add, filter_list, sort, download).
import '../../ui_kits/enterprise-console/kit-icons';

// The source declares no `data-props`: the console screen has no template props.
export type ConsoleScreenProps = Record<string, never>;

/** The source has no `data-props` block, so there is nothing to edit. */
export const CONSOLE_SCREEN_PROPS: Record<string, TemplateProp> = {};

// Source lines 45-50 (`renderVals.navItems`), verbatim: the EntNavigationRail item shape.
const NAV_ITEMS: ConsoleNavItem[] = [
  { value: 'invoices', label: 'Invoices', icon: 'receipt_long', badge: 3 },
  { value: 'records', label: 'Records', icon: 'folder_open' },
  { value: 'dashboard', label: 'Dashboard', icon: 'monitoring' },
  { value: 'settings', label: 'Settings', icon: 'settings' },
];

export function ConsoleScreen(_props: ConsoleScreenProps) {
  // state = { page: 'invoices' }
  const [page, setPage] = React.useState('invoices');

  // The EntThemeProvider x-import wrapper (CssVarsProvider + CssBaseline, no DOM of its own) is kept as a
  // layout-inert ScHost. Its CssBaseline gave <body> the bodyLarge type (16/24, tracking 0.5) that every
  // un-sized element in the template inherits; that is applied on the root div instead (the host app's body
  // is body-medium 14/20, which would shift every inherited line-height by 4px).
  return (
    <>
      <ScHost>
      <div
        style={{
          display: 'flex',
          height: '100vh',
          background: 'var(--md-sys-color-surface)',
          color: 'var(--md-sys-color-on-surface)',
          fontFamily: 'var(--md-ref-typeface-plain)',
          fontSize: 'var(--md-sys-typescale-body-large-size)',
          lineHeight: 'var(--md-sys-typescale-body-large-line-height)',
          fontWeight: 'var(--md-sys-typescale-body-large-weight)',
          letterSpacing: 'var(--md-sys-typescale-body-large-tracking)',
        }}
      >
        {/* source: style="border-inline-end:1px solid var(--md-sys-color-outline-variant)" is dropped by the runtime (no host-style props), so it is not applied */}
        <ScHost>
          <ConsoleNavigationRail items={NAV_ITEMS} value={page} onChange={setPage} />
        </ScHost>
        <div style={{ flex: '1', minWidth: '0', display: 'flex', flexDirection: 'column' }}>
          <ScHost>
            <ConsoleAppBar title="Invoices" />
          </ScHost>
          <main style={{ flex: '1', minHeight: '0', overflow: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '1440px' }}>
            <header style={{ display: 'flex', alignItems: 'flex-end', gap: '16px' }}>
              <div style={{ flex: '1', minWidth: '0' }}>
                <h2 style={{ fontSize: '28px', lineHeight: '36px', fontWeight: '400', margin: '0' }}>Accounts receivable</h2>
                <p style={{ margin: '4px 0 0', color: 'var(--md-sys-color-on-surface-variant)', fontSize: '14px', letterSpacing: '0.25px' }}>Invoices issued from the Berlin workspace.</p>
              </div>
              <ScHost>
                <ConsoleButton variant="filled" icon="add">Create invoice</ConsoleButton>
              </ScHost>
            </header>
            {/* source: style="background:var(--md-sys-color-surface-container);border-radius:12px" is dropped by the runtime, so it is not applied */}
            <ScHost>
              <ConsoleToolbar label="Table actions">
                <ScHost>
                  <ConsoleButton variant="tonal" icon="filter_list">Filter</ConsoleButton>
                </ScHost>
                <ScHost>
                  <ConsoleIconButton icon="sort" label="Sort" />
                </ScHost>
                <ScHost>
                  <ConsoleIconButton icon="download" label="Export" />
                </ScHost>
              </ConsoleToolbar>
            </ScHost>
            <div style={{ border: '1px solid var(--md-sys-color-outline-variant)', borderRadius: '12px', padding: '24px', minHeight: '240px' }}>
              <p style={{ margin: '0', color: 'var(--md-sys-color-on-surface-variant)', fontSize: '16px', letterSpacing: '0.5px' }}>Content region. Replace this with a table, list-detail pane or card grid — the canonical skeletons are in the design system's reference/DESIGN.md §1.6.6.</p>
            </div>
          </main>
        </div>
      </div>
      </ScHost>
    </>
  );
}

export default ConsoleScreen;
