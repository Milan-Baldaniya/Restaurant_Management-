'use client';

// Port of components/navigation/navigation.card.html. The page's own
// <EntThemeProvider> wrapper is kept; its mode follows the design-system shell (Light / Dark / High contrast).
import * as React from 'react';
import { EntThemeProvider, EntAppBar, EntBottomAppBar, EntNavigationRail, EntNavigationBar, EntNavigationDrawer, EntTabs, EntToolbar, EntBadge, EntIconButton, EntButton, EntFab, EntDivider, EntIcon } from '@/design-system/ent';
import { useDsTheme } from '@/design-system/docs/DsThemeScope';

export const css = ".ds-card{margin:0;padding:16px;background:var(--md-sys-color-surface)}\n.ds-card .g{display:flex;flex-direction:column;gap:14px}\n.ds-card .r{display:flex;align-items:center;gap:12px;flex-wrap:wrap}\n.ds-card .lbl{font-size:11px;font-weight:500;letter-spacing:.5px;color:var(--md-sys-color-on-surface-variant);width:78px;flex:0 0 auto}";

const items=[{value:'home',label:'Home',icon:'home'},{value:'inv',label:'Invoices',icon:'receipt_long',badge:3},{value:'pay',label:'Payments',icon:'payments'},{value:'set',label:'Settings',icon:'settings'}];
function Demo(){
  const [nav,setNav]=React.useState('inv');
  const [tab,setTab]=React.useState('overview');
  return <div className="g">
    <div style={{border:'1px solid var(--md-sys-color-outline-variant)',borderRadius:'var(--md-sys-shape-corner-medium)',overflow:'hidden'}}>
      <EntAppBar title="Invoice 4821" leading={<EntIconButton icon="arrow_back" label="Go back" />}
        actions={<><EntIconButton icon="search" label="Search" /><EntBadge count={3}><EntIconButton icon="notifications" label="Notifications, 3 unread" /></EntBadge><EntIconButton icon="more_vert" label="More actions" /></>} />
      <EntTabs value={tab} onChange={setTab} tabs={[{value:'overview',label:'Overview'},{value:'lines',label:'Line items',badge:12},{value:'history',label:'History'}]} />
      <EntToolbar label="Invoice actions" stuck>
        <EntButton variant="tonal" icon="add" size="extra-small">Add line</EntButton>
        <EntDivider orientation="vertical" />
        <EntIconButton icon="filter_list" label="Filter" /><EntIconButton icon="download" label="Export" />
        <span style={{flex:1}} /><span className="md-body-small md-tabular" style={{color:'var(--md-sys-color-on-surface-variant)'}}>1–10 of 240</span>
      </EntToolbar>
    </div>
    <div className="r" style={{alignItems:'flex-start'}}>
      <div style={{border:'1px solid var(--md-sys-color-outline-variant)',borderRadius:'var(--md-sys-shape-corner-medium)',overflow:'hidden'}}>
        <EntNavigationRail items={items} value={nav} onChange={setNav} fab={<EntFab icon="add" label="Create" />} style={{height:280}} /></div>
      <div style={{border:'1px solid var(--md-sys-color-outline-variant)',borderRadius:'var(--md-sys-shape-corner-medium)',overflow:'hidden'}}>
        <EntNavigationRail items={items} value={nav} onChange={setNav} expanded sx={{height:280}} /></div>
      <div style={{flex:1,minWidth:200,display:'flex',flexDirection:'column',gap:12}}>
        <div style={{border:'1px solid var(--md-sys-color-outline-variant)',borderRadius:'var(--md-sys-shape-corner-medium)',overflow:'hidden'}}>
          <EntNavigationBar items={items.slice(0,4)} value={nav} onChange={setNav} /></div>
        <div style={{border:'1px solid var(--md-sys-color-outline-variant)',borderRadius:'var(--md-sys-shape-corner-medium)',overflow:'hidden'}}>
          <EntBottomAppBar actions={<><EntIconButton icon="check_box" label="Select" /><EntIconButton icon="sort" label="Sort" /><EntIconButton icon="more_vert" label="More" /></>} fab={<EntFab icon="add" label="Create" />} /></div>
      </div>
    </div>
  </div>;
}

export default function Card() {
  const { mode } = useDsTheme();
  return <EntThemeProvider mode={mode} baseline="scoped"><Demo /></EntThemeProvider>;
}
