'use client';

// Port of components/selection/selection.card.html. The page's own
// <EntThemeProvider> wrapper is kept; its mode follows the design-system shell (Light / Dark / High contrast).
import * as React from 'react';
import { EntThemeProvider, EntCheckbox, EntRadio, EntRadioGroup, EntSwitch, EntSlider, EntChip, EntChipGroup } from '@/design-system/ent';
import { useDsTheme } from '@/design-system/docs/DsThemeScope';

export const css = ".ds-card{margin:0;padding:16px;background:var(--md-sys-color-surface)}\n.ds-card .g{display:flex;flex-direction:column;gap:14px}\n.ds-card .r{display:flex;align-items:center;gap:12px;flex-wrap:wrap}\n.ds-card .lbl{font-size:11px;font-weight:500;letter-spacing:.5px;color:var(--md-sys-color-on-surface-variant);width:78px;flex:0 0 auto}";

function Demo(){
  const [cb,setCb]=React.useState(true);
  const [cycle,setCycle]=React.useState('m');
  const [sw,setSw]=React.useState(true);
  const [v,setV]=React.useState(25000);
  const [filters,setFilters]=React.useState({overdue:true,draft:false});
  return <div className="g">
    <div className="r"><span className="lbl">Checkbox</span>
      <EntCheckbox label="Selected" checked={cb} onChange={e=>setCb(e.target.checked)} />
      <EntCheckbox label="Unselected" checked={false} />
      <EntCheckbox label="Indeterminate" indeterminate checked={false} />
      <EntCheckbox label="Error" error checked={false} supportingText="Accept the terms to continue." />
      <EntCheckbox label="Disabled" disabled checked /></div>
    <div className="r"><span className="lbl">Radio</span>
      <EntRadioGroup legend="Billing cycle" sx={{flexDirection:'row',alignItems:'center',gap:4}}>
        <EntRadio name="c" label="Monthly" checked={cycle==='m'} onChange={()=>setCycle('m')} />
        <EntRadio name="c" label="Annual" checked={cycle==='y'} onChange={()=>setCycle('y')} />
        <EntRadio name="c" label="Disabled" disabled />
      </EntRadioGroup></div>
    <div className="r"><span className="lbl">Switch</span>
      <div style={{width:280}}><EntSwitch label="Email notifications" checked={sw} onChange={e=>setSw(e.target.checked)} /></div>
      <div style={{width:200}}><EntSwitch label="Off" checked={false} /></div></div>
    <div className="r" style={{alignItems:'flex-end'}}><span className="lbl">Slider</span>
      <div style={{width:260}}><EntSlider label="Credit limit" min={0} max={50000} step={5000} value={v} valueText={'$'+v.toLocaleString()} showStops onChange={e=>setV(+e.target.value)} /></div></div>
    <div className="r"><span className="lbl">Chips</span>
      <EntChipGroup label="Chip types">
        <EntChip type="filter" label="Overdue" selected={filters.overdue} onClick={()=>setFilters({...filters,overdue:!filters.overdue})} />
        <EntChip type="filter" label="Draft" icon="draft" selected={filters.draft} onClick={()=>setFilters({...filters,draft:!filters.draft})} />
        <EntChip type="assistive" label="Add to calendar" icon="event" />
        <EntChip type="suggestion" label="Net 30" elevated />
        <EntChip type="input" label="ada@acme.com" avatar="AL" onRemove={()=>{}} />
        <EntChip type="filter" label="Disabled" disabled />
      </EntChipGroup></div>
  </div>;
}

export default function Card() {
  const { mode } = useDsTheme();
  return <EntThemeProvider mode={mode} baseline="scoped"><Demo /></EntThemeProvider>;
}
