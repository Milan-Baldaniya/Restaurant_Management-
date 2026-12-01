'use client';

// Port of components/actions/buttons.card.html. The page's own
// <EntThemeProvider> wrapper is kept; its mode follows the design-system shell (Light / Dark / High contrast).
import * as React from 'react';
import { EntThemeProvider, EntButton, EntIconButton, EntFab, EntExtendedFab, EntSegmentedButtons, EntSplitButton, EntButtonGroup } from '@/design-system/ent';
import { useDsTheme } from '@/design-system/docs/DsThemeScope';

export const css = ".ds-card{margin:0;padding:16px;background:var(--md-sys-color-surface)}\n.ds-card .g{display:flex;flex-direction:column;gap:14px}\n.ds-card .r{display:flex;align-items:center;gap:12px;flex-wrap:wrap}\n.ds-card .lbl{font-size:11px;font-weight:500;letter-spacing:.5px;color:var(--md-sys-color-on-surface-variant);width:78px;flex:0 0 auto}";

function Demo(){
  const [range,setRange]=React.useState('w');
  const [star,setStar]=React.useState(true);
  return <div className="g">
    <div className="r"><span className="lbl">Emphasis</span>
      <EntButton variant="filled" icon="send">Send invoice</EntButton>
      <EntButton variant="tonal">Save draft</EntButton>
      <EntButton variant="elevated">Export</EntButton>
      <EntButton variant="outlined">Cancel</EntButton>
      <EntButton variant="text">Learn more</EntButton></div>
    <div className="r"><span className="lbl">States</span>
      <EntButton variant="filled" disabled>Disabled</EntButton>
      <EntButton variant="filled" loading>Sending</EntButton>
      <EntButton variant="outlined" selected>Selected</EntButton>
      <EntButton variant="filled" shape="square">Square</EntButton></div>
    <div className="r"><span className="lbl">Sizes</span>
      <EntButton size="extra-small">XS</EntButton>
      <EntButton size="small">Small</EntButton>
      <EntButton size="medium">Medium</EntButton></div>
    <div className="r"><span className="lbl">Icon</span>
      <EntIconButton icon="edit" label="Edit" />
      <EntIconButton icon="edit" label="Edit" variant="filled" />
      <EntIconButton icon="edit" label="Edit" variant="tonal" />
      <EntIconButton icon="edit" label="Edit" variant="outlined" />
      <EntIconButton icon="star" label="Star" selected={star} onClick={()=>setStar(!star)} />
      <EntIconButton icon="notifications" label="Notifications, 3 unread" badge={3} />
      <EntIconButton icon="edit" label="Edit" disabled /></div>
    <div className="r"><span className="lbl">FAB</span>
      <EntFab icon="add" label="Create" />
      <EntFab icon="add" label="Create" size="medium" color="tertiary-container" />
      <EntFab icon="add" label="Create" color="primary" />
      <EntExtendedFab icon="add">Create invoice</EntExtendedFab></div>
    <div className="r"><span className="lbl">Sets</span>
      <EntSegmentedButtons label="Time range" value={range} onChange={setRange}
        segments={[{value:'d',label:'Day'},{value:'w',label:'Week'},{value:'m',label:'Month'}]} />
      <EntSplitButton actions={[{value:'a',label:'Save and close',icon:'check'},{value:'b',label:'Save as draft',icon:'draft'}]} menuLabel="More save options">Save</EntSplitButton>
      <EntButtonGroup label="Row actions"><EntButton variant="outlined" size="extra-small">Export</EntButton><EntButton variant="outlined" size="extra-small">Print</EntButton></EntButtonGroup></div>
  </div>;
}

export default function Card() {
  const { mode } = useDsTheme();
  return <EntThemeProvider mode={mode} baseline="scoped"><Demo /></EntThemeProvider>;
}
