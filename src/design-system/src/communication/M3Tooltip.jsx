import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3Button } from '../actions/M3Button.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3Tooltip — the Tooltips family, COMPLETE: **3** symbols (54061:33872…33884), verified against
   the .fig first — the smallest family in the kit, and the last one built.
     Type=Single line 33882 · Type=Multi line 33884 · Rich Tooltip 33872
   PLAIN (single/multi, file-read): min 24 high · r4 · `inverse-surface` (50,47,53 ✓) · pad 4/8 ·
   text 12/16 w400 ls .1 `inverse-on-surface` (245,239,247 ✓); single line stays nowrap and hugs
   (the 104 specimen is the string's hug); multi pins width 200 and wraps.
   RICH (file-read): 312 wide · r12 · `surface-container` (243,237,247 ✓) · level-2 shadow
   ("0 1 2 /.3 + 0 2 6 2 /.15" — theme.shadows[2]; HC swaps for the outline hairline) · pad-bottom
   8 · content pad 12/16/4 gap 4 · subhead 14/20 w500 and supporting 14/20 w400, BOTH
   `on-surface-variant` (73,69,79 ✓) · actions row 40 high, pad-inline 4, gap 8, composing the
   library's TEXT M3Button small (#178 — reused, not redrawn).
   Semantics: plain tooltips are `role="tooltip"` (label-only, never interactive content); the
   RICH tooltip is NOT a tooltip to ARIA — it holds buttons, so it is a non-modal dialog surface;
   it ships role="dialog" with its subhead as the accessible name (#147-family reasoning: a control
   you can click must be reachable, and role=tooltip content is not).
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const TOOLTIP_MEASURED = {
  plain: { minH: 24, radius: 4, padX: 8, padY: 4, size: 12, line: 16, ls: '0.1px', multiWidth: 200 },
  rich: { width: 312, radius: 12, padBottom: 8, contentPad: '12px 16px 4px 16px', gap: 4,
    subhead: { size: 14, line: 20, weight: 500 }, supporting: { size: 14, line: 20, weight: 400 },
    actions: { h: 40, padX: 4, gap: 8 } }
};

export const TOOLTIP_VARIANTS = [
  { node: '54061:33882', type: 'plain', lines: 'single' },
  { node: '54061:33884', type: 'plain', lines: 'multi' },
  { node: '54061:33872', type: 'rich', lines: null }
];

export function verifyTooltip() {
  const nodes = new Set(TOOLTIP_VARIANTS.map((v) => v.node));
  const ok = TOOLTIP_VARIANTS.length === 3 && nodes.size === 3 &&
    TOOLTIP_VARIANTS.every((v) => { const x = Number(v.node.split(':')[1]); return x >= 33872 && x <= 33884; });
  return { ok, count: 3, uniqueNodes: nodes.size, frame: '54061:33872…33884' };
}

export function M3Tooltip({
  type = 'plain',
  lines = 'single',
  text = 'Supporting text',
  subhead = 'Title',
  showSubhead = true,
  primaryAction = 'Action',
  secondaryAction,
  showActions = true,
  onPrimaryAction,
  onSecondaryAction,
  node,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const v = theme.vars.palette.m3;
  const hc = theme.m3.highContrast;
  const m = TOOLTIP_MEASURED;
  if (type === 'plain') {
    const multi = lines === 'multi';
    return (
      <div role="tooltip"
        data-m3-tooltip="plain" data-m3-lines={lines} data-m3-node={node}
        style={{ boxSizing: 'border-box', minHeight: m.plain.minH, borderRadius: m.plain.radius,
          paddingInline: m.plain.padX, paddingBlock: m.plain.padY,
          backgroundColor: v.inverseSurface, color: v.inverseOnSurface,
          width: multi ? m.plain.multiWidth : 'fit-content', maxWidth: m.plain.multiWidth,
          display: 'flex', alignItems: 'center',
          fontFamily: theme.typography.fontFamily, fontSize: m.plain.size,
          lineHeight: m.plain.line + 'px', letterSpacing: m.plain.ls, fontWeight: 400,
          whiteSpace: multi ? 'normal' : 'nowrap', ...style }}
        {...rest}
      >{text}</div>
    );
  }
  return (
    <div role="dialog"
      aria-label={showSubhead ? subhead : undefined}
      data-m3-tooltip="rich" data-m3-node={node}
      style={{ boxSizing: 'border-box', width: m.rich.width, borderRadius: m.rich.radius,
        backgroundColor: v.surfaceContainer,
        boxShadow: hc ? 'none' : theme.shadows[2],
        outline: hc ? '1px solid ' + v.outline : 'none',
        paddingBottom: showActions ? m.rich.padBottom : 0, overflow: 'hidden',
        display: 'flex', flexDirection: 'column', gap: 8,
        fontFamily: theme.typography.fontFamily, ...style }}
      {...rest}
    >
      <div data-m3-tooltip-content="" style={{ padding: m.rich.contentPad, display: 'flex',
        flexDirection: 'column', gap: m.rich.gap }}>
        {showSubhead && <span data-m3-tooltip-subhead="" style={{ fontSize: m.rich.subhead.size,
          lineHeight: m.rich.subhead.line + 'px', fontWeight: m.rich.subhead.weight,
          color: v.onSurfaceVariant }}>{subhead}</span>}
        <span data-m3-tooltip-supporting="" style={{ fontSize: m.rich.supporting.size,
          lineHeight: m.rich.supporting.line + 'px', fontWeight: m.rich.supporting.weight,
          color: v.onSurfaceVariant }}>{text}</span>
      </div>
      {showActions && <div data-m3-tooltip-actions="" style={{ height: m.rich.actions.h,
        paddingInline: m.rich.actions.padX, display: 'flex', alignItems: 'center', gap: m.rich.actions.gap }}>
        <M3Button variant="text" size="sm" label={primaryAction} onClick={onPrimaryAction} />
        {secondaryAction && <M3Button variant="text" size="sm" label={secondaryAction} onClick={onSecondaryAction} />}
      </div>}
    </div>
  );
}

export default M3Tooltip;
