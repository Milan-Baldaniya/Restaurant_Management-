'use client';

// Port of components/inputs/inputs.card.html. The page's own
// <EntThemeProvider> wrapper is kept; its mode follows the design-system shell (Light / Dark / High contrast).
import * as React from 'react';
import { EntThemeProvider, EntTextField, EntSearch, EntMenu, EntDatePicker, EntTimePicker } from '@/design-system/ent';
import { useDsTheme } from '@/design-system/docs/DsThemeScope';

export const css = ".ds-card{margin:0;padding:16px;background:var(--md-sys-color-surface)}\n.ds-card .g{display:flex;flex-direction:column;gap:14px}\n.ds-card .r{display:flex;align-items:center;gap:12px;flex-wrap:wrap}\n.ds-card .lbl{font-size:11px;font-weight:500;letter-spacing:.5px;color:var(--md-sys-color-on-surface-variant);width:78px;flex:0 0 auto}";

function Demo(){
  const [a,setA]=React.useState('ada@acme.com');
  const [b,setB]=React.useState('');
  const [q,setQ]=React.useState('');
  return <div className="g">
    <div className="r" style={{alignItems:'flex-start'}}>
      <div style={{width:210}}><EntTextField label="Email address" value={a} onChange={e=>setA(e.target.value)} supportingText="We'll send the receipt here" leadingIcon="mail" /></div>
      <div style={{width:210}}><EntTextField variant="outlined" label="Purchase order" value={b} onChange={e=>setB(e.target.value)} placeholder="PO-0000" /></div>
      <div style={{width:210}}><EntTextField label="Amount" value="12.00" error errorText="Enter an amount above $25.00." /></div></div>
    <div className="r" style={{alignItems:'flex-start'}}>
      <div style={{width:210}}><EntTextField label="Disabled" value="Locked" disabled /></div>
      <div style={{width:210}}><EntTextField label="Note" value="" multiline rows={2} counterMax={120} /></div>
      <EntSearch label="Search invoices" width={210} value={q} onChange={e=>setQ(e.target.value)} onClear={()=>setQ('')} /></div>
    <div className="r" style={{alignItems:'flex-start'}}>
      <EntMenu items={[{value:'e',label:'Edit',icon:'edit',shortcut:'⌘E'},{value:'d',label:'Duplicate',icon:'content_copy'},{value:'s',label:'Move to…',icon:'drive_file_move',submenu:true},{divider:true},{value:'x',label:'Delete',icon:'delete',destructive:true}]} />
      <EntDatePicker variant="docked" month="August 2026" selected={12} today={8} firstDayOffset={6} />
      <EntTimePicker hour={10} minute={30} period="AM" /></div>
  </div>;
}

export default function Card() {
  const { mode } = useDsTheme();
  return <EntThemeProvider mode={mode} baseline="scoped"><Demo /></EntThemeProvider>;
}
