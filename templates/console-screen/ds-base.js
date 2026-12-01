// Loads this design system into the template. In a consuming project, point
// base at the bound DS folder relative to this file (e.g. '_ds/<folder>' at
// the project root, '../_ds/<folder>' one level down) — one line to edit.
(() => {
  const base = '../..';
  for (const p of ["styles.css"]) {
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = base + '/' + p;
    document.head.appendChild(l);
  }
  // MUI is the component runtime: the UMD bundle and the M3 theme must both be
  // evaluated BEFORE _ds_bundle.js, because every Ent* component reads
  // `window.MaterialUI` at render time.
  //
  // These are appended in order with `async = false`. That matters: a script
  // element created via createElement defaults to async, so appending three of
  // them races — the DS bundle could evaluate before MUI exists, leaving
  // window.<Namespace> undefined when x-import resolves it (React error #130,
  // "element type is invalid ... got: undefined"). Setting async = false opts
  // into ordered execution, which is what a plain <script src> in markup gives.
  const srcs = [
    'https://unpkg.com/@mui/material@5.15.20/umd/material-ui.development.js',
    base + '/mui/mui-m3-theme.js',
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
  // Kept for anything that wants to await readiness; resolution order is now
  // guaranteed by async = false, not by this promise.
  window.__entDsReady = Promise.all(loaded);
})();
