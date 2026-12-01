import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme';

/* M3Chart — OWNED EXTENSION (ruling #308): the kit ships no data-visualization family; the dashboard
   skeletons presuppose one. Token-strict: series ink from the scheme's role ladder
   (primary → tertiary → secondary → error → container pairs), grid outline-variant, labels
   on-surface-variant, numbers tabular. Six types: bar, stacked-bar, line, area, donut, sparkline.
   A11Y: role="img" + aria-label; a chart is a VISUAL of data that must also exist as text nearby —
   pair with M3DataTable or a caption. No entry animations, so reduced motion needs no branch. */

export const CHART_TYPES = ['bar', 'stacked-bar', 'line', 'area', 'donut', 'sparkline'];
export const CHART_MEASURED = {
  width: 640, height: 240, sparkHeight: 48,
  pad: { top: 8, right: 8, bottom: 28, left: 48 },
  bar: { gap: 4, groupGap: 24, radius: 4, maxWidth: 28, stackedMaxWidth: 40 },
  line: { stroke: 2.5, dot: 3.5 },
  donut: { thickness: 28 },
  areaOpacity: 0.24, gridLines: 4, label: { size: 11 },
};
const ROLES = ['primary', 'tertiary', 'secondary', 'error', 'primaryContainer', 'tertiaryContainer'];

function niceMax(x) {
  if (!(x > 0)) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(x)));
  const n = x / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

export function M3Chart({ type = 'bar', series = [], categories = [], height, title, ariaLabel, showLegend = true, showGrid = true, valueFormat, style }) {
  const theme = useM3Theme();
  const v = theme.vars.palette.m3;
  const M = CHART_MEASURED;
  const color = (s, i) => (s.color ? (v[s.color] || s.color) : v[ROLES[i % ROLES.length]]);
  const fmt = valueFormat || ((n) => (Math.round(n * 100) / 100).toLocaleString());
  const spark = type === 'sparkline', donut = type === 'donut', stacked = type === 'stacked-bar';
  const W = M.width, H = height ?? (spark ? M.sparkHeight : M.height);
  const pad = spark || donut ? { top: 4, right: 4, bottom: 4, left: 4 } : M.pad;
  const pw = W - pad.left - pad.right, ph = H - pad.top - pad.bottom;
  const nCat = Math.max(categories.length, 1);
  const catMax = stacked
    ? Math.max(0, ...categories.map((_, ci) => series.reduce((a, s) => a + ((s.values || [])[ci] || 0), 0)))
    : Math.max(0, ...series.flatMap((s) => s.values || []));
  const max = niceMax(catMax);
  const y = (val) => pad.top + ph - (val / max) * ph;
  const x = (ci) => pad.left + (pw / nCat) * (ci + 0.5);
  const kids = [];
  if (showGrid && !spark && !donut) {
    for (let i = 0; i <= M.gridLines; i++) {
      const val = (max / M.gridLines) * i, yy = y(val);
      kids.push(React.createElement('line', { key: 'g' + i, x1: pad.left, x2: W - pad.right, y1: yy, y2: yy, stroke: v.outlineVariant, strokeWidth: 1 }));
      kids.push(React.createElement('text', { key: 'gl' + i, x: pad.left - 8, y: yy + 4, textAnchor: 'end', fontSize: M.label.size, fill: v.onSurfaceVariant, style: { fontVariantNumeric: 'tabular-nums' } }, fmt(val)));
    }
    categories.forEach((c, ci) => kids.push(React.createElement('text', { key: 'x' + ci, x: x(ci), y: H - 8, textAnchor: 'middle', fontSize: M.label.size, fill: v.onSurfaceVariant }, c)));
  }
  if (type === 'bar' || stacked) {
    const slot = pw / nCat;
    if (stacked) {
      const bw = Math.min(slot - M.bar.groupGap, M.bar.stackedMaxWidth);
      categories.forEach((_, ci) => {
        let acc = 0;
        series.forEach((s, si) => {
          const val = (s.values || [])[ci] || 0;
          const y1 = y(acc + val), hh = y(acc) - y1; acc += val;
          kids.push(React.createElement('rect', { key: 'b' + si + '-' + ci, x: x(ci) - bw / 2, y: y1, width: bw, height: Math.max(hh, 0), fill: color(s, si), rx: si === series.length - 1 ? M.bar.radius : 0 }));
        });
      });
    } else {
      const bw = Math.max(4, Math.min((slot - M.bar.groupGap) / Math.max(series.length, 1) - M.bar.gap, M.bar.maxWidth));
      const total = series.length * bw + (series.length - 1) * M.bar.gap;
      categories.forEach((_, ci) => {
        series.forEach((s, si) => {
          const val = (s.values || [])[ci] || 0;
          kids.push(React.createElement('rect', { key: 'b' + si + '-' + ci, x: x(ci) - total / 2 + si * (bw + M.bar.gap), y: y(val), width: bw, height: Math.max(pad.top + ph - y(val), 0), fill: color(s, si), rx: M.bar.radius }));
        });
      });
    }
  }
  if (type === 'line' || type === 'area' || spark) {
    const list = spark ? series.slice(0, 1) : series;
    list.forEach((s, si) => {
      const n = (s.values || []).length;
      const pts = (s.values || []).map((val, ci) => [spark ? pad.left + (pw / Math.max(n - 1, 1)) * ci : x(ci), y(val)]);
      if (!pts.length) return;
      const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ');
      if (type === 'area') kids.push(React.createElement('path', { key: 'a' + si, d: d + ' L ' + pts[pts.length - 1][0] + ' ' + (pad.top + ph) + ' L ' + pts[0][0] + ' ' + (pad.top + ph) + ' Z', fill: color(s, si), fillOpacity: M.areaOpacity }));
      kids.push(React.createElement('path', { key: 'l' + si, d, fill: 'none', stroke: color(s, si), strokeWidth: M.line.stroke, strokeLinejoin: 'round', strokeLinecap: 'round' }));
      if (!spark) pts.forEach((p, pi) => kids.push(React.createElement('circle', { key: 'd' + si + '-' + pi, cx: p[0], cy: p[1], r: M.line.dot, fill: color(s, si) })));
    });
  }
  if (donut) {
    const cx = W / 2, cy = H / 2, r = Math.min(pw, ph) / 2 - M.donut.thickness / 2;
    const C = 2 * Math.PI * r;
    const total = series.reduce((a, s) => a + ((s.values || [])[0] || 0), 0) || 1;
    let acc = 0;
    series.forEach((s, si) => {
      const frac = (((s.values || [])[0] || 0)) / total;
      kids.push(React.createElement('circle', { key: 'seg' + si, cx, cy, r, fill: 'none', stroke: color(s, si), strokeWidth: M.donut.thickness, strokeDasharray: frac * C + ' ' + C, strokeDashoffset: -acc * C, transform: 'rotate(-90 ' + cx + ' ' + cy + ')' }));
      acc += frac;
    });
    kids.push(React.createElement('text', { key: 'tot', x: cx, y: cy + 7, textAnchor: 'middle', fontSize: 20, fontWeight: 500, fill: v.onSurface, style: { fontVariantNumeric: 'tabular-nums' } }, fmt(total)));
  }
  const name = ariaLabel || (title ? title : type + ' chart');
  return React.createElement('figure', { style: Object.assign({ margin: 0, fontFamily: 'Roboto, sans-serif' }, style) },
    title ? React.createElement('figcaption', { style: { fontSize: 14, lineHeight: '20px', fontWeight: 500, color: v.onSurface, marginBottom: 8 } }, title) : null,
    React.createElement('svg', { role: 'img', 'aria-label': name, viewBox: '0 0 ' + W + ' ' + H, width: '100%', style: { display: 'block' } },
      React.createElement('title', null, name), kids),
    showLegend && !spark ? React.createElement('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 16, marginTop: 8 } },
      series.map((s, si) => React.createElement('span', { key: si, style: { display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: v.onSurfaceVariant } },
        React.createElement('span', { 'aria-hidden': 'true', style: { width: 10, height: 10, borderRadius: donut || type === 'line' || type === 'area' ? 5 : 2, background: color(s, si), display: 'inline-block' } }), s.label))) : null);
}
export default M3Chart;
