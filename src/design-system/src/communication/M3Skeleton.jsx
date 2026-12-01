import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme';

/* M3Skeleton — OWNED EXTENSION (ruling #307): the kit ships no skeleton family; the operational-states
   standard (design-system/docs/1-foundations/operational-states.md) prescribes structural placeholders
   for the `loading` state. Fill: surface-container-highest; wave sweep: surface-container-high → surface.
   Shapes follow the shape scale (text 4dp, rect 12dp, circle full).
   A11Y: every skeleton is aria-hidden decoration — the HOST region carries aria-busy="true" and an
   accessible "Loading" name; the skeleton itself is never announced and never focusable.
   Reduced motion: static fill, no animation (media query in the injected keyframes). */

const KF_ID = 'm3-skeleton-keyframes';
const KF_CSS = '@keyframes m3sk-pulse{0%,100%{opacity:1}50%{opacity:.45}}' +
  '@keyframes m3sk-wave{0%{transform:translateX(-100%)}100%{transform:translateX(100%)}}' +
  '@media (prefers-reduced-motion:reduce){[data-m3-skeleton]{animation:none!important}[data-m3-skeleton]>span{display:none!important}}';

function useSkeletonKeyframes() {
  React.useEffect(() => {
    if (document.getElementById(KF_ID)) return;
    const s = document.createElement('style');
    s.id = KF_ID; s.textContent = KF_CSS;
    document.head.appendChild(s);
  }, []);
}

export const SKELETON_MEASURED = { textHeight: 16, textRadius: 4, rectHeight: 96, rectRadius: 12, circleSize: 40, lineGap: 8, lastLineWidth: '60%', pulseMs: 1200, waveMs: 1600 };
export const SKELETON_SHAPES = ['text', 'rect', 'circle'];
export const SKELETON_ANIMATIONS = ['pulse', 'wave', 'none'];

export function M3Skeleton({ shape = 'text', animation = 'pulse', width, height, lines = 1, radius, gap, style }) {
  const theme = useM3Theme();
  useSkeletonKeyframes();
  const v = theme.vars.palette.m3;
  const m = SKELETON_MEASURED;
  const wave = animation === 'wave'
    ? React.createElement('span', { key: 'w', style: { position: 'absolute', inset: 0, transform: 'translateX(-100%)', animation: 'm3sk-wave ' + m.waveMs + 'ms linear infinite', background: 'linear-gradient(90deg, transparent, ' + v.surfaceContainerHigh + ', ' + v.surface + ', ' + v.surfaceContainerHigh + ', transparent)', opacity: 0.7 } })
    : null;
  const block = (extra, key) => React.createElement('div', {
    key, 'data-m3-skeleton': '',
    style: Object.assign({
      position: 'relative', overflow: 'hidden', background: v.surfaceContainerHighest,
      animation: animation === 'pulse' ? 'm3sk-pulse ' + m.pulseMs + 'ms ease-in-out infinite' : undefined,
    }, extra),
  }, wave);
  let body;
  if (shape === 'circle') {
    const s = width ?? height ?? m.circleSize;
    body = block({ width: s, height: s, borderRadius: '50%', flex: 'none' });
  } else if (shape === 'rect') {
    body = block({ width: width ?? '100%', height: height ?? m.rectHeight, borderRadius: radius ?? m.rectRadius });
  } else {
    const rows = [];
    for (let i = 0; i < lines; i++) {
      rows.push(block({
        height: height ?? m.textHeight, borderRadius: radius ?? m.textRadius,
        width: lines > 1 && i === lines - 1 ? m.lastLineWidth : (width ?? '100%'),
      }, 'l' + i));
    }
    body = lines > 1
      ? React.createElement('div', { style: { display: 'flex', flexDirection: 'column', gap: gap ?? m.lineGap } }, rows)
      : rows[0];
  }
  return React.createElement('div', { 'aria-hidden': 'true', style: Object.assign({ display: shape === 'circle' ? 'inline-block' : 'block' }, style) }, body);
}
export default M3Skeleton;
