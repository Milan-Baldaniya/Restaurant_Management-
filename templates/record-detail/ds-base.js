// Loads this design system into the template. In a consuming project, point
// base at the bound DS folder relative to this file (e.g. '_ds/<folder>' at
// the project root, '../_ds/<folder>' one level down) — one line to edit.
(() => {
  const base = '../..';
  for (const p of ["design-system/tokens/webfonts.css","design-system/tokens/fig-tokens.css","design-system/tokens/fig-typography.css","design-system/tokens/tokens.css","tokens/fonts.css","tokens/colors.css","tokens/typography.css","tokens/shape.css","tokens/spacing.css","tokens/elevation.css","tokens/motion.css","tokens/state.css","tokens/base.css","styles.css"]) {
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = base + '/' + p;
    document.head.appendChild(l);
  }
  // The M3* library components read window.M3Theme (built by library/theme/m3-theme.js),
  // which needs the @mui/material UMD and both token files loaded FIRST. async = false
  // opts these createElement'd scripts into ordered execution — do not remove.
  document.documentElement.setAttribute('data-mui-color-scheme', 'light');
  const srcs = [
    'https://unpkg.com/@mui/material@5.15.20/umd/material-ui.development.js',
    base + '/library/theme/m3-scheme-tokens.js',
    base + '/library/theme/m3-sys-tokens.js',
    base + '/library/theme/m3-theme.js',
    base + '/_ds_bundle.js',
  ];
  const loaded = [];
  for (const src of srcs) {
    const s = document.createElement('script');
    s.src = src;
    s.async = false; // ordered execution — do not remove
    if (src.startsWith('https://')) s.crossOrigin = 'anonymous';
    s.onerror = () => console.error('ds-base.js: failed to load ' + src);
    document.head.appendChild(s);
    loaded.push(new Promise(res => { s.onload = res; s.onerror = res; }));
  }
  window.__m3DsReady = Promise.all(loaded);
})();
