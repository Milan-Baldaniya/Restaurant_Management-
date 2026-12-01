'use client';

// Port of components/icon/icon.card.html. The page's own
// <EntThemeProvider> wrapper is kept; its mode follows the design-system shell (Light / Dark / High contrast).
import * as React from 'react';
import { EntThemeProvider, EntIcon } from '@/design-system/ent';
import { useDsTheme } from '@/design-system/docs/DsThemeScope';

export const css = ".ds-card{margin:0;padding:16px;background:var(--md-sys-color-surface)}\n.ds-card .g{display:flex;flex-direction:column;gap:14px}\n.ds-card .r{display:flex;align-items:center;gap:12px;flex-wrap:wrap}\n.ds-card .lbl{font-size:11px;font-weight:500;letter-spacing:.5px;color:var(--md-sys-color-on-surface-variant);width:78px;flex:0 0 auto}";

function Demo(){
  const names=['home','receipt_long','payments','group','settings','search','filter_list','more_vert','delete','download'];
  return <div className="g">
    <div className="r">{names.map(n=><EntIcon key={n} name={n} color="var(--md-sys-color-on-surface-variant)" />)}</div>
    <div className="r"><span className="lbl">Sizes</span>
      {[20,24,40,48].map(s=><EntIcon key={s} name="receipt_long" size={s} color="var(--md-sys-color-on-surface-variant)" />)}</div>
    <div className="r"><span className="lbl">Fill axis</span>
      <EntIcon name="home" size={24} fill={0} color="var(--md-sys-color-on-surface-variant)" />
      <EntIcon name="home" size={24} fill={1} color="var(--md-sys-color-primary)" />
      <span className="md-body-small" style={{color:'var(--md-sys-color-on-surface-variant)'}}>FILL 0 unselected · FILL 1 selected</span></div>
  </div>;
}

export default function Card() {
  const { mode } = useDsTheme();
  return <EntThemeProvider mode={mode} baseline="scoped"><Demo /></EntThemeProvider>;
}
