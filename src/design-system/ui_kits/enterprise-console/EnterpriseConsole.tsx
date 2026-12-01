'use client';

// The `App` component from the source's ui_kits/enterprise-console/index.html. Providers
// (M3ThemeProvider / CssVarsProvider) are supplied by the host app — nothing is wrapped here.
// The root is height:100% so a host can give it a 100vh container (the source set #root{height:100vh}).

import * as React from 'react';
import { M3Snackbar } from '@/design-system';
import './kit-icons';
import type { KitPage } from './data';
import { Shell } from './Shell';
import { DataTableWorkspace } from './DataTableWorkspace';
import { ListDetail } from './ListDetail';
import { DashboardScreen } from './DashboardScreen';
import { SettingsScreen } from './SettingsScreen';
import { KitButton } from './composed';
import { KitTextField } from './composed-inputs';
import { KitDialog } from './composed-overlays';
import { KitStyles } from './kit-overrides';

export interface EnterpriseConsoleProps {
  initialPage?: KitPage;
  initialDialogOpen?: boolean;
}

export function EnterpriseConsole({ initialPage = 'invoices', initialDialogOpen = false }: EnterpriseConsoleProps) {
  const [page, setPage] = React.useState<KitPage>(initialPage);
  const [query, setQuery] = React.useState('');
  const [openId, setOpenId] = React.useState<string | null>(null);
  const [create, setCreate] = React.useState(initialDialogOpen);
  const [toast, setToast] = React.useState<string | null>(null);
  const [customer, setCustomer] = React.useState('');

  React.useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  const title =
    page === 'invoices' ? 'Invoices' : page === 'records' ? 'Records' : page === 'dashboard' ? 'Dashboard' : 'Settings';
  const go = (p: KitPage) => {
    setPage(p);
    setOpenId(null);
  };

  return (
    <div
      className="kit-ec"
      style={{
        height: '100%',
        // The source's EntThemeProvider mounted MUI's CssBaseline: body typography = body-large (16/24, 0.5 px)
        // and body colour/background = on-surface / surface. Inline text in the kit relies on that inherited
        // line-height, so the root re-states it (the host body is body-medium 14/20).
        fontSize: 'var(--md-sys-typescale-body-large-size)',
        lineHeight: 'var(--md-sys-typescale-body-large-line-height)',
        letterSpacing: 'var(--md-sys-typescale-body-large-tracking)',
        fontWeight: 400,
        color: 'var(--md-sys-color-on-surface)',
      }}
    >
      <KitStyles />
      <Shell
        page={page}
        onPage={go}
        title={openId ? 'Invoice ' + openId : title}
        query={query}
        onQuery={setQuery}
        onCreate={() => setCreate(true)}
      >
        {page === 'invoices' && !openId ? (
          <DataTableWorkspace
            query={query}
            onOpenRow={(id) => {
              setOpenId(id);
              setPage('records');
            }}
            onCreate={() => setCreate(true)}
          />
        ) : null}
        {page === 'records' ? (
          <ListDetail initialId={openId} onArchive={(id) => setToast('Invoice ' + id + ' archived')} />
        ) : null}
        {page === 'dashboard' ? <DashboardScreen /> : null}
        {page === 'settings' ? <SettingsScreen onToast={setToast} /> : null}
      </Shell>

      <KitDialog
        open={create}
        title="Create invoice"
        onClose={() => setCreate(false)}
        actions={
          <>
            <KitButton variant="text" onClick={() => setCreate(false)}>
              Cancel
            </KitButton>
            <KitButton
              variant="text"
              onClick={() => {
                setCreate(false);
                setToast('Invoice 4822 created');
              }}
            >
              Create
            </KitButton>
          </>
        }
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--md-sys-spacing-4)',
            paddingBlockStart: 8,
          }}
        >
          <KitTextField
            label="Customer"
            value={customer}
            onChange={setCustomer}
            placeholder="Northwind Traders"
            supportingText="Start typing to search existing customers"
          />
          <KitTextField variant="outlined" label="Amount" value="" placeholder="0.00" leadingIcon="attach_money" />
        </div>
      </KitDialog>

      {toast ? (
        // The source's wrapper asks for left:104 / bottom:24, but its EntSnackbar is a MUI Snackbar — itself position:fixed with
        // left:24 / bottom:24 — so the 104 never took effect and the toast rendered at left 24. M3Snackbar is in-flow, so the
        // rendered position (left 24) is stated here directly.
        <div style={{ position: 'fixed', insetBlockEnd: 24, insetInlineStart: 24, zIndex: 'var(--md-sys-z-snackbar)' }}>
          <M3Snackbar
            configuration="text-action"
            lines={1}
            supportingText={toast}
            actionLabel="Undo"
            onAction={() => setToast(null)}
          />
        </div>
      ) : null}
    </div>
  );
}
