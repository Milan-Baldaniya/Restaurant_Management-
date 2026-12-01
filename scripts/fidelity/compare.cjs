// Compares port captures to the source baseline: pixel diff (in-browser canvas, no image libs), landmark geometry
// and computed-style parity by text key. Usage: node compare.cjs <baselineDir> <portDir> [--only kit|templates] [--out report.json]
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const [BASE, PORT] = [process.argv[2], process.argv[3]];
const args = process.argv.slice(4);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const ONLY = opt('only', 'all');
const REPORT = opt('out', path.join(PORT, 'compare-report.json'));
const PX_THRESHOLD = Number(opt('px', 0.5)); // % of pixels allowed to differ
const BOX_TOL = Number(opt('box', 2));
const STYLE_PROPS = ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'color', 'backgroundColor', 'borderTopLeftRadius', 'paddingTop', 'paddingLeft'];

const walk = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)])) : []);
const norm = (s) => String(s).replace(/\s+/g, ' ').trim().toLowerCase();

function geometry(a, b) {
  // Match landmarks by normalised own-text + occurrence index among same text. Text-less landmarks are ignored.
  const index = (list) => { const seen = {}; const m = new Map(); for (const l of list) { if (!l.text) continue; const k = norm(l.text); seen[k] = (seen[k] || 0) + 1; m.set(k + '#' + seen[k], l); } return m; };
  const A = index(a.landmarks), B = index(b.landmarks);
  let matched = 0, within = 0, styleEq = 0, styleTotal = 0; const worst = [];
  const styleDiffs = {};
  for (const [k, la] of A) {
    const lb = B.get(k); if (!lb) continue; matched++;
    const d = Math.max(...la.box.map((v, i) => Math.abs(v - lb.box[i])));
    if (d <= BOX_TOL) within++; else worst.push({ key: k, delta: +d.toFixed(1), src: la.box, port: lb.box });
    for (const p of STYLE_PROPS) { styleTotal++; if (la.style[p] === lb.style[p]) styleEq++; else (styleDiffs[p] = styleDiffs[p] || []).push({ key: k, src: la.style[p], port: lb.style[p] }); }
  }
  worst.sort((x, y) => y.delta - x.delta);
  return { srcLandmarks: A.size, portLandmarks: B.size, matched, withinTol: within, unmatchedSrc: A.size - matched, styleEqualPct: styleTotal ? +(100 * styleEq / styleTotal).toFixed(1) : null, worst: worst.slice(0, 6), styleDiffSample: Object.fromEntries(Object.entries(styleDiffs).map(([p, v]) => [p, { count: v.length, sample: v.slice(0, 3) }])) };
}

(async () => {
  const browser = await L.playwright().chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage();
  await page.setContent('<canvas id=c></canvas>');
  const rows = [];
  const pairs = walk(BASE).filter((f) => f.endsWith('.png') && !f.endsWith('.diff.png')).map((f) => path.relative(BASE, f))
    .filter((r) => (ONLY === 'all' || r.startsWith(ONLY === 'kit' ? 'kit' : 'templates')));
  for (const rel of pairs) {
    const pa = path.join(BASE, rel), pb = path.join(PORT, rel);
    if (!fs.existsSync(pb)) { rows.push({ shot: rel, status: 'MISSING in port' }); continue; }
    const px = await page.evaluate(async ({ a, b }) => {
      const load = (s) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('img')); i.src = s; });
      const [ia, ib] = await Promise.all([load(a), load(b)]);
      const W = Math.max(ia.naturalWidth, ib.naturalWidth), H = Math.max(ia.naturalHeight, ib.naturalHeight);
      const get = (img) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); return x.getImageData(0, 0, W, H); };
      const da = get(ia), db = get(ib);
      const out = new ImageData(W, H); let bad = 0, sum = 0;
      for (let i = 0; i < da.data.length; i += 4) {
        const d = Math.max(Math.abs(da.data[i] - db.data[i]), Math.abs(da.data[i + 1] - db.data[i + 1]), Math.abs(da.data[i + 2] - db.data[i + 2]));
        sum += d;
        if (d > 16) { bad++; out.data[i] = 255; out.data[i + 1] = 0; out.data[i + 2] = 80; out.data[i + 3] = 255; }
        else { out.data[i] = da.data[i]; out.data[i + 1] = da.data[i + 1]; out.data[i + 2] = da.data[i + 2]; out.data[i + 3] = 70; }
      }
      const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').putImageData(out, 0, 0);
      return { w: W, h: H, mad: sum / (W * H), badPct: 100 * bad / (W * H), diff: bad > 0 ? c.toDataURL('image/png') : null };
    }, { a: 'data:image/png;base64,' + fs.readFileSync(pa).toString('base64'), b: 'data:image/png;base64,' + fs.readFileSync(pb).toString('base64') });
    const ja = JSON.parse(fs.readFileSync(pa.replace(/\.png$/, '.json'), 'utf8'));
    const jbPath = pb.replace(/\.png$/, '.json');
    const geo = fs.existsSync(jbPath) ? geometry(ja, JSON.parse(fs.readFileSync(jbPath, 'utf8'))) : null;
    if (px.diff && px.badPct > PX_THRESHOLD) fs.writeFileSync(pb.replace(/\.png$/, '.diff.png'), Buffer.from(px.diff.split(',')[1], 'base64'));
    rows.push({ shot: rel, status: px.badPct <= PX_THRESHOLD ? 'PASS' : 'DIFF', mad: +px.mad.toFixed(2), badPct: +px.badPct.toFixed(2), geometry: geo });
  }
  await browser.close();
  fs.writeFileSync(REPORT, JSON.stringify(rows, null, 1));
  const ok = rows.filter((r) => r.status === 'PASS').length;
  const table = rows.map((r) => ({ shot: r.shot.replace(/\\/g, '/'), status: r.status, 'diff%': r.badPct, mad: r.mad, 'boxOK': r.geometry ? `${r.geometry.withinTol}/${r.geometry.matched}` : '-', 'styleEq%': r.geometry ? r.geometry.styleEqualPct : '-' }));
  console.table(table);
  console.log(`pixel-PASS ${ok}/${rows.length} (threshold ${PX_THRESHOLD}% pixels >16/255; box tol ${BOX_TOL}px). report: ${REPORT}`);
})().catch((e) => { console.error(e); process.exit(1); });
