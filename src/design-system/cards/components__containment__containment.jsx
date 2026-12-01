'use client';

// Port of components/containment/containment.card.html. The page's own
// <EntThemeProvider> wrapper is kept; its mode follows the design-system shell (Light / Dark / High contrast).
import * as React from 'react';
import { EntThemeProvider, EntCard, EntCardHeader, EntCardActions, EntDialog, EntDivider, EntButton, EntIconButton } from '@/design-system/ent';
import { useDsTheme } from '@/design-system/docs/DsThemeScope';

export const css = ".ds-card{margin:0;padding:16px;background:var(--md-sys-color-surface)}\n.ds-card .g{display:flex;flex-direction:column;gap:14px}\n.ds-card .r{display:flex;align-items:center;gap:12px;flex-wrap:wrap}\n.ds-card .lbl{font-size:11px;font-weight:500;letter-spacing:.5px;color:var(--md-sys-color-on-surface-variant);width:78px;flex:0 0 auto}";

function Demo(){
  return <div className="g">
    <div className="r" style={{alignItems:'stretch'}}>
      {['elevated','filled','outlined'].map(v =>
        <EntCard key={v} variant={v} sx={{width:200}}>
          <EntCardHeader title={'Invoice 4821'} subhead={v[0].toUpperCase()+v.slice(1)+' card'} trailing={<EntIconButton icon="more_vert" label="More actions" />} />
          <div className="md-body-medium" style={{marginTop:8,color:'var(--md-sys-color-on-surface-variant)'}}>Northwind Traders · net 30</div>
          <EntCardActions><EntButton variant="text">View</EntButton></EntCardActions>
        </EntCard>)}
    </div>
    <div className="r"><span className="lbl">Dividers</span>
      <div style={{flex:1}}><EntDivider /><div className="md-body-small" style={{padding:'6px 0',color:'var(--md-sys-color-on-surface-variant)'}}>full-width</div><EntDivider variant="inset" /></div>
      <EntDivider orientation="vertical" sx={{height:40}} />
      <span className="md-body-small" style={{color:'var(--md-sys-color-on-surface-variant)'}}>vertical</span></div>
    <div style={{position:'relative',height:210,border:'1px solid var(--md-sys-color-outline-variant)',borderRadius:'var(--md-sys-shape-corner-medium)',overflow:'hidden'}}>
      <EntDialog title="Delete 3 invoices?" destructive disablePortal hideBackdrop
        actions={<><EntButton variant="text">Cancel</EntButton><EntButton variant="text">Delete</EntButton></>}
        sx={{position:'absolute',inset:0,'& .MuiDialog-container':{alignItems:'center'}}}>Deleting is permanent. The invoices can't be recovered.</EntDialog>
    </div>
  </div>;
}

export default function Card() {
  const { mode } = useDsTheme();
  return <EntThemeProvider mode={mode} baseline="scoped"><Demo /></EntThemeProvider>;
}
