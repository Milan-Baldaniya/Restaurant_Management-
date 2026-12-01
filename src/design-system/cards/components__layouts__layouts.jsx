'use client';

// Port of components/layouts/layouts.card.html. The page's own
// <EntThemeProvider> wrapper is kept; its mode follows the design-system shell (Light / Dark / High contrast).
import * as React from 'react';
import { EntThemeProvider, EntScaffold, EntGrid, EntGridItem, EntDashboardLayout, EntCard, EntCardHeader, EntIconButton, EntFab, EntButton } from '@/design-system/ent';
import { useDsTheme } from '@/design-system/docs/DsThemeScope';

export const css = ".ds-card{margin:0;padding:16px;background:var(--md-sys-color-surface)}\n.ds-card .wrap{display:flex;flex-direction:column;gap:14px;height:calc(100vh - 32px)}\n.ds-card .spec{display:flex;gap:8px}\n.ds-card .sc{flex:1;border:1px solid var(--md-sys-color-outline-variant);border-radius:12px;padding:10px 12px;background:var(--md-sys-color-surface-container-low)}\n.ds-card .sc b{display:block;font-size:11px;letter-spacing:.5px;color:var(--md-sys-color-primary);margin-bottom:4px}\n.ds-card .sc span{font-size:12px;color:var(--md-sys-color-on-surface-variant);line-height:1.5}\n.ds-card .cols{display:flex;gap:3px;margin-top:7px}\n.ds-card .cols i{flex:1;height:16px;border-radius:3px;background:var(--md-sys-color-secondary-container)}\n.ds-card .stage{flex:1;min-height:0;border:1px solid var(--md-sys-color-outline-variant);border-radius:14px;overflow:hidden}";

// The design-system browser namespace only exposes CAPITALISED exports, so the useWindowSizeClass /
// useGridSpec hooks are not reachable from card HTML (they work normally when imported from the npm
// package). This demo-local equivalent uses the same M3 breakpoints.
const GRID_SPEC = { compact:{columns:4,margin:16,gutter:16}, medium:{columns:8,margin:24,gutter:24},
  expanded:{columns:12,margin:24,gutter:24}, large:{columns:12,margin:24,gutter:24}, xlarge:{columns:12,margin:24,gutter:24} };
function useSizeClass(){
  const [w, setW] = React.useState(0); // port: window is read after mount, not during (server) render
  React.useEffect(() => {
    const on = () => setW(window.innerWidth);
    on();
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return w >= 1600 ? 'xlarge' : w >= 1200 ? 'large' : w >= 840 ? 'expanded' : w >= 600 ? 'medium' : 'compact';
}


const NAV = [
  { value: 'home', label: 'Overview', icon: 'dashboard' },
  { value: 'inv', label: 'Invoices', icon: 'receipt_long', badge: 4 },
  { value: 'cust', label: 'Customers', icon: 'group' },
  { value: 'rep', label: 'Reports', icon: 'bar_chart' },
];

function Live(){
  const cls = useSizeClass();
  const g = GRID_SPEC[cls];
  const [tab, setTab] = React.useState('inv');
  return (
    <EntScaffold
      title="Invoices" items={NAV} value={tab} onChange={setTab}
      actions={<EntIconButton icon="notifications" label="Notifications" badge={3} />}
      fab={<EntFab icon="add" label="New invoice" />}>
      <EntDashboardLayout header={
        <div style={{fontSize:13,color:'var(--md-sys-color-on-surface-variant)'}}>
          Size class <b style={{color:'var(--md-sys-color-primary)'}}>{cls}</b> — {g.columns} columns, {g.margin}dp margins, {g.gutter}dp gutters
        </div>}>
        <EntGridItem span={{ compact: 4, medium: 4, expanded: 3 }}>
          <EntCard variant="outlined"><EntCardHeader title="Outstanding" subhead="£ 48,200" /></EntCard>
        </EntGridItem>
        <EntGridItem span={{ compact: 4, medium: 4, expanded: 3 }}>
          <EntCard variant="outlined"><EntCardHeader title="Overdue" subhead="£ 6,410" /></EntCard>
        </EntGridItem>
        <EntGridItem span={{ compact: 4, medium: 8, expanded: 6 }}>
          <EntCard variant="filled"><EntCardHeader title="Needs attention" subhead="4 invoices past due" /></EntCard>
        </EntGridItem>
      </EntDashboardLayout>
    </EntScaffold>
  );
}

function Demo(){
  return <div className="wrap">
    <div className="spec">
      <div className="sc"><b>COMPACT &lt; 600</b><span>4 columns · 16dp · bottom bar</span>
        <div className="cols"><i/><i/><i/><i/></div></div>
      <div className="sc"><b>MEDIUM 600–839</b><span>8 columns · 24dp · rail</span>
        <div className="cols"><i/><i/><i/><i/><i/><i/><i/><i/></div></div>
      <div className="sc"><b>EXPANDED 840+</b><span>12 columns · 24dp · rail</span>
        <div className="cols"><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/></div></div>
      <div className="sc"><b>LARGE 1200+</b><span>12 columns · 24dp · docked drawer</span>
        <div className="cols"><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/></div></div>
    </div>
    <div className="stage"><Live /></div>
  </div>;
}

export default function Card() {
  const { mode } = useDsTheme();
  return <EntThemeProvider mode={mode} baseline="scoped"><Demo /></EntThemeProvider>;
}
