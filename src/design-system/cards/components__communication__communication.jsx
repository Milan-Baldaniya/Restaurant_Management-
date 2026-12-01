'use client';

// Port of components/communication/communication.card.html. The page's own
// <EntThemeProvider> wrapper is kept; its mode follows the design-system shell (Light / Dark / High contrast).
import * as React from 'react';
import { EntThemeProvider, EntSnackbar, EntTooltip, EntProgress, EntLoadingIndicator, EntIconButton, EntButton, EntIcon } from '@/design-system/ent';
import { useDsTheme } from '@/design-system/docs/DsThemeScope';

export const css = ".ds-card{margin:0;padding:16px;background:var(--md-sys-color-surface)}\n.ds-card .g{display:flex;flex-direction:column;gap:14px}\n.ds-card .r{display:flex;align-items:center;gap:12px;flex-wrap:wrap}\n.ds-card .lbl{font-size:11px;font-weight:500;letter-spacing:.5px;color:var(--md-sys-color-on-surface-variant);width:78px;flex:0 0 auto}";

function Demo(){
  return <div className="g">
    <EntSnackbar message="Invoice 4821 archived" action="Undo" onClose={()=>{}} />
    <div className="r"><span className="lbl">Tooltips</span>
      <EntTooltip text="Archive" placement="bottom"><EntIconButton icon="archive" label="Archive" /></EntTooltip>
      <EntTooltip rich placement="bottom" title="Bulk actions" text="Select rows to enable bulk operations."
        actions={<EntButton variant="text" size="extra-small">Learn more</EntButton>}>
        <EntIconButton icon="help" label="About bulk actions" /></EntTooltip>
      <span className="md-body-small" style={{color:'var(--md-sys-color-on-surface-variant)'}}>hover or focus</span></div>
    <div className="r" style={{alignItems:'center'}}><span className="lbl">Progress</span>
      <div style={{width:200}}><EntProgress value={62} label="Importing invoices" /></div>
      <div style={{width:200}}><EntProgress label="Importing invoices" /></div>
      <EntProgress variant="circular" value={62} size={40} />
      <EntProgress variant="circular" size={24} />
      <EntLoadingIndicator /></div>
  </div>;
}

export default function Card() {
  const { mode } = useDsTheme();
  return <EntThemeProvider mode={mode} baseline="scoped"><Demo /></EntThemeProvider>;
}
