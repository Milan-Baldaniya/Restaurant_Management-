'use client';

// Port of components/lists/lists.card.html. The page's own
// <EntThemeProvider> wrapper is kept; its mode follows the design-system shell (Light / Dark / High contrast).
import * as React from 'react';
import { EntThemeProvider, EntList, EntListItem, EntListSubheader, EntIconButton, EntCheckbox, EntSwitch } from '@/design-system/ent';
import { useDsTheme } from '@/design-system/docs/DsThemeScope';

export const css = ".ds-card{margin:0;padding:16px;background:var(--md-sys-color-surface)}\n.ds-card .g{display:flex;flex-direction:column;gap:14px}\n.ds-card .r{display:flex;align-items:center;gap:12px;flex-wrap:wrap}\n.ds-card .lbl{font-size:11px;font-weight:500;letter-spacing:.5px;color:var(--md-sys-color-on-surface-variant);width:78px;flex:0 0 auto}";

function Demo(){
  const [sel,setSel]=React.useState('b');
  return <div style={{border:'1px solid var(--md-sys-color-outline-variant)',borderRadius:'var(--md-sys-shape-corner-medium)',overflow:'hidden'}}>
    <EntList>
      <EntListSubheader>Overdue</EntListSubheader>
      <EntListItem headline="Invoice 4821" trailingText="3 days" leadingIcon="receipt_long"
        trailing={<EntIconButton icon="more_vert" label="More actions" />} onClick={()=>setSel('a')} selected={sel==='a'} />
      <EntListItem lines={2} headline="Invoice 4820" supportingText="Northwind Traders · $12,480.00"
        leadingAvatar="NT" trailingText="8 days" onClick={()=>setSel('b')} selected={sel==='b'} />
      <EntListSubheader>Drafts</EntListSubheader>
      <EntListItem lines={3} headline="Invoice 4822" leadingIcon="draft"
        supportingText="Awaiting purchase order from the customer before it can be issued. Terms have not been confirmed."
        trailing={<EntIconButton icon="more_vert" label="More actions" />} />
      <EntListItem lines={2} headline="Auto-send reminders" supportingText="Applies to all overdue invoices"
        leading={<EntCheckbox checked />} trailing={<div style={{width:52}}><EntSwitch checked /></div>} />
    </EntList>
  </div>;
}

export default function Card() {
  const { mode } = useDsTheme();
  return <EntThemeProvider mode={mode} baseline="scoped"><Demo /></EntThemeProvider>;
}
