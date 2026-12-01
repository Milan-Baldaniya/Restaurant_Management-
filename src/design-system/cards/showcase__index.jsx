'use client';

// Port of showcase/index.html — the "Kitchen sink" frame: a bar with three viewport buttons (aria-pressed) and a
// width-controlled frame around an <iframe>. The iframe is required (not inline): the showcase app's window-size class
// comes from its own viewport width, so it has to live in its own document — /design-system/showcase-app.
import * as React from 'react';
import { useDsTheme } from '@/design-system/docs/DsThemeScope';
import { DEFAULT_SEED } from '@/design-system/theme';

export const css = ".ds-card,.ds-card{margin:0;height:100%}\n.ds-card{background:var(--md-sys-color-surface-container-low);font-family:var(--md-ref-typeface-plain);display:flex;flex-direction:column}\n.ds-card .bar{display:flex;align-items:center;gap:10px;padding:12px 16px;flex:0 0 auto}\n.ds-card .bar h1{font-family:var(--md-ref-typeface-brand);font-size:18px;font-weight:400;margin:0;color:var(--md-sys-color-on-surface)}\n.ds-card .seg{display:flex;background:var(--md-sys-color-surface-container);border-radius:1000px;padding:3px;gap:2px;margin-inline-start:auto}\n.ds-card .seg button{appearance:none;border:0;background:transparent;cursor:pointer;font:inherit;font-size:12px;font-weight:500;padding:7px 14px;border-radius:1000px;color:var(--md-sys-color-on-surface-variant);min-height:34px}\n.ds-card .seg button[aria-pressed=\"true\"]{background:var(--md-sys-color-secondary-container);color:var(--md-sys-color-on-secondary-container)}\n.ds-card .stage{flex:1;min-height:0;display:grid;place-items:center;padding:0 16px 16px}\n.ds-card .frame{background:var(--md-sys-color-surface);border:1px solid var(--md-sys-color-outline-variant);border-radius:16px;overflow:hidden;height:100%;transition:width var(--md-sys-motion-duration-medium4) var(--md-sys-motion-easing-emphasized)}\n.ds-card iframe{width:100%;height:100%;border:0;display:block}\n/* port: the source page has no CSS reset, so a <button> keeps the browser default letter-spacing:normal; the host's Tailwind preflight makes buttons inherit it instead */\n.ds-card .seg button{letter-spacing:normal}\n/* port: the source body is the 1180x760 viewport; inside the shell the card has no definite height, so keep the declared 760 */\n.ds-card{min-height:760px}";

const SIZES = [['400', 'Compact 400'], ['760', 'Medium 760'], ['1140', 'Expanded 1140']];
// The app follows the shell's mode (and brand seed) through its query string, like /design-system/embed does.

export default function Card() {
  const { mode, seed } = useDsTheme();
  const [width, setWidth] = React.useState('1140');
  const src = '/design-system/showcase-app?mode=' + encodeURIComponent(mode)
    + (seed && seed.toUpperCase() !== DEFAULT_SEED ? '&seed=' + encodeURIComponent(seed) : '');
  return (
    <>
      <div className="bar"><h1>Kitchen sink</h1>
        <div className="seg" role="group" aria-label="Viewport size">
          {SIZES.map(([w, label]) => (
            <button key={w} type="button" data-w={w} aria-pressed={String(width === w)} onClick={() => setWidth(w)}>{label}</button>
          ))}
        </div>
      </div>
      <div className="stage"><div className="frame" id="frame" style={{ width: width + 'px' }}><iframe src={src} title="Component showcase" /></div></div>
    </>
  );
}
