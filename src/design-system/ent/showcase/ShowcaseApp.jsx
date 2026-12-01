'use client';

// Port of showcase/app.html — the Kitchen sink app. It lives behind /design-system/showcase-app and is embedded in an
// <iframe> by cards/showcase__index.jsx, because its window-size class (and every Ent media query) comes from ITS OWN viewport.
// The page's <style> is scoped under .ds-card exactly like a card's, and html/body/#root map onto the wrapper below.
import * as React from 'react';
import { EntThemeProvider, EntScaffold, EntGrid, EntGridItem, EntCard, EntCardHeader, EntCardActions, EntButton, EntIconButton, EntFab, EntExtendedFab, EntSegmentedButtons, EntSplitButton, EntCheckbox, EntRadio, EntSwitch, EntSlider, EntChip, EntChipGroup, EntTextField, EntSearch, EntList, EntListItem, EntDivider, EntProgress, EntLoadingIndicator, EntSnackbar, EntTooltip, EntDialog, EntBottomSheet, EntCarousel, EntBadge, EntTabs, EntTabPanel } from '@/design-system/ent';
import { useDsTheme } from '@/design-system/docs/DsThemeScope';

export const css = ".ds-card,.ds-card{margin:0;height:100%}\n.ds-card{background:var(--md-sys-color-surface)}\n.ds-card #root{height:100%}\n.ds-card h3{font-size:11px;letter-spacing:.6px;font-weight:500;color:var(--md-sys-color-primary);margin:0 0 8px}\n.ds-card .sw{display:flex;flex-wrap:wrap;gap:8px}\n.ds-card .sw figure{margin:0;width:76px}\n.ds-card .sw i{display:block;width:100%;height:32px;border-radius:8px}\n.ds-card .sw figcaption{font-size:9px;line-height:1.3;margin-top:3px;color:var(--md-sys-color-on-surface-variant);word-break:break-word}\n.ds-card .ty{display:flex;flex-direction:column;gap:2px}\n.ds-card .sh{display:flex;gap:8px;align-items:flex-end}\n.ds-card .sh b{background:var(--md-sys-color-secondary-container);width:46px;height:46px;display:grid;place-items:center;font-size:9px;font-weight:600;color:var(--md-sys-color-on-secondary-container)}\n.ds-card .row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}";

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
  { value:'tokens', label:'Tokens', icon:'palette' },
  { value:'actions', label:'Actions', icon:'touch_app' },
  { value:'forms', label:'Forms', icon:'edit_note' },
  { value:'data', label:'Data', icon:'table_rows' },
];
// The swatch is pure colour and the name sits BELOW it in on-surface. Printing a label INSIDE a
// swatch means inventing an on-role for every token — and roles like outline have none, which is how
// two labels ended up at 1.8:1 and 3.7:1 against the AA rule this system publishes.
const COLORS = ['primary','primary-container','secondary','secondary-container','tertiary','tertiary-container','error','error-container','surface-container','surface-container-high','outline','outline-variant'];
const TYPE = [['Display small','display-small'],['Headline small','headline-small'],['Title medium','title-medium'],['Body large','body-large'],['Label large','label-large']];
const SHAPE = [['XS','extra-small'],['SM','small'],['MD','medium'],['LG','large'],['XL','extra-large']];

function Section({ title, children }) {
  return <EntGridItem span={{ compact: 4, medium: 8, expanded: 6 }}>
    <EntCard variant="outlined" sx={{ padding: 4, height: '100%' }}>
      <h3>{title}</h3>{children}
    </EntCard>
  </EntGridItem>;
}

function App(){
  const cls = useSizeClass();
  const [tab, setTab] = React.useState('tokens');
  const [checked, setChecked] = React.useState(true);
  const [on, setOn] = React.useState(true);
  const [val, setVal] = React.useState(40);
  const [q, setQ] = React.useState('');
  const [snack, setSnack] = React.useState(false);
  const [dlg, setDlg] = React.useState(false);
  const [range, setRange] = React.useState('m');
  const [filters, setFilters] = React.useState({ Overdue: true, Paid: false });

  return (
    <EntScaffold title="Design system showcase" items={NAV} value={tab} onChange={setTab}
      actions={<EntIconButton icon="notifications" label="Notifications" badge={3} />}
      fab={<EntFab icon="add" label="New item" />}
      snackbar={<EntSnackbar open={snack} message="Invoice sent to Northwind Traders." action="Undo" onAction={()=>setSnack(false)} onClose={()=>setSnack(false)} />}>
      <EntGrid sx={{ paddingBlock: 4 }}>
        <EntGridItem span={{ compact: 4, medium: 8, expanded: 12 }}>
          <div style={{fontSize:12,color:'var(--md-sys-color-on-surface-variant)'}}>
            Window size class <b style={{color:'var(--md-sys-color-primary)'}}>{cls}</b> — resize the frame to watch navigation and grid re-flow.
          </div>
        </EntGridItem>

        <Section title="COLOR ROLES">
          <div className="sw">{COLORS.map(c =>
            <figure key={c} title={'--md-sys-color-' + c}>
              <i style={{background:'var(--md-sys-color-'+c+')', border:'1px solid var(--md-sys-color-outline-variant)'}}></i>
              <figcaption>{c}</figcaption>
            </figure>)}
          </div>
        </Section>

        <Section title="TYPE SCALE">
          <div className="ty">{TYPE.map(([label, t]) =>
            <div key={t} style={{fontSize:'var(--md-sys-typescale-'+t+'-size)',lineHeight:'var(--md-sys-typescale-'+t+'-line-height)',fontWeight:'var(--md-sys-typescale-'+t+'-weight)'}}>{label}</div>)}
          </div>
        </Section>

        <Section title="SHAPE SCALE">
          <div className="sh">{SHAPE.map(([l, s]) =>
            <b key={s} style={{borderRadius:'var(--md-sys-shape-corner-'+s+')'}}>{l}</b>)}
          </div>
        </Section>

        <Section title="BUTTONS">
          <div className="row">
            <EntButton variant="filled" icon="send">Send</EntButton>
            <EntButton variant="tonal">Draft</EntButton>
            <EntButton variant="elevated">Export</EntButton>
            <EntButton variant="outlined">Cancel</EntButton>
            <EntButton variant="text">Learn more</EntButton>
          </div>
          <div className="row" style={{marginTop:10}}>
            <EntIconButton icon="edit" label="Edit" />
            <EntIconButton icon="delete" label="Delete" variant="tonal" />
            <EntFab icon="add" label="Add" size="small" />
            <EntExtendedFab icon="add" label="New invoice" />
            <EntSplitButton menuLabel="More save options" actions={[{value:'a',label:'Save and close'},{value:'b',label:'Save as draft'}]}>Save</EntSplitButton>
          </div>
          <div className="row" style={{marginTop:10}}>
            <EntSegmentedButtons value={range} onChange={setRange} label="Date range"
              segments={[{value:'d',label:'Day'},{value:'w',label:'Week'},{value:'m',label:'Month'}]} />
          </div>
        </Section>

        <Section title="SELECTION">
          <div className="row">
            <EntCheckbox label="Include drafts" checked={checked} onChange={e=>setChecked(e.target.checked)} />
            <EntRadio label="Monthly" name="freq" value="m" checked />
            <EntSwitch label="Auto-send" checked={on} onChange={e=>setOn(e.target.checked)} />
          </div>
          <div style={{marginTop:10}}>
            <EntSlider value={val} onChange={(e,v)=>setVal(v)} label="Threshold" valueText={val + '%'} showStops />
          </div>
          <EntChipGroup label="Filters" sx={{marginTop:2}}>
            {Object.keys(filters).map(k =>
              <EntChip key={k} type="filter" label={k} selected={filters[k]}
                onClick={()=>setFilters(f=>({...f,[k]:!f[k]}))} />)}
            <EntChip type="assistive" label="Export" icon="download" onClick={()=>setSnack(true)} />
          </EntChipGroup>
        </Section>

        <Section title="INPUTS">
          <div style={{display:'flex',flexDirection:'column',gap:14}}>
            <EntTextField label="Customer" value={q} onChange={e=>setQ(e.target.value)} placeholder="Northwind Traders" supportingText="Start typing to search" leadingIcon="person" />
            <EntTextField variant="outlined" label="Amount" value="" placeholder="0.00" leadingIcon="attach_money" counterMax={12} />
            <EntTextField label="Reference" value="INV-" error errorText="Reference already exists" />
            <EntSearch value={q} onChange={setQ} placeholder="Search invoices" suggestions={['Overdue','Northwind','Q3 summary']} />
          </div>
        </Section>

        <Section title="FEEDBACK">
          <div className="row">
            <EntTooltip title="Plain tooltip"><EntButton variant="outlined">Hover me</EntButton></EntTooltip>
            <EntButton variant="tonal" onClick={()=>setSnack(true)}>Show snackbar</EntButton>
            <EntButton variant="outlined" onClick={()=>setDlg(true)}>Open dialog</EntButton>
          </div>
          <div style={{marginTop:14,display:'flex',flexDirection:'column',gap:12}}>
            <EntProgress variant="linear" value={62} label="Uploading" />
            <div className="row">
              <EntProgress variant="circular" value={62} label="Sync" />
              <EntProgress variant="circular" label="Working" />
              <EntLoadingIndicator label="Loading" />
            </div>
          </div>
        </Section>

        <Section title="LISTS">
          <EntList>
            <EntListItem lines={2} headline="Northwind Traders" supportingText="INV-4471 · Overdue 12 days" leadingIcon="receipt_long" trailingText="£12,400" />
            <EntDivider />
            <EntListItem lines={2} headline="Fabrikam" supportingText="INV-4468 · Due tomorrow" leadingIcon="receipt_long" trailingText="£3,150" />
            <EntDivider />
            <EntListItem lines={2} headline="Contoso" supportingText="INV-4462 · Paid" leadingIcon="receipt_long" trailingText="£8,900" />
          </EntList>
        </Section>
      </EntGrid>

      <EntDialog open={dlg} title="Delete 3 invoices?" destructive onClose={()=>setDlg(false)}
        actions={<><EntButton variant="text" onClick={()=>setDlg(false)}>Cancel</EntButton><EntButton variant="text" onClick={()=>setDlg(false)}>Delete</EntButton></>}>
        Deleting is permanent. The invoices cannot be recovered.
      </EntDialog>
    </EntScaffold>
  );
}

export default function ShowcaseApp() {
  const { mode } = useDsTheme();
  return (
    <div className="ds-card" style={{ height: '100vh' }}>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div id="root"><EntThemeProvider mode={mode}><App /></EntThemeProvider></div>
    </div>
  );
}
