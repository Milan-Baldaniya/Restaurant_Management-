// Validates the baseline harness: each template's default-state light render, downscaled, vs the source's own .thumbnail WebP.
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const ROOT = (process.env.DS_SOURCE || 'D:/dev/design system/Enterprise M3 Design System');
const BASE = process.argv[2] || path.join(L.SP, 'baseline');
const PORT = 5058;
const DEFAULTS = { 'console-screen': 'default', dashboard: 'default', 'error-page': 'not-found', 'form-page': 'outlined', 'list-page': 'populated', 'record-detail': 'sent', 'settings-page': 'density0', wizard: 'step1' };

(async () => {
  const server = await L.serve(ROOT, PORT);
  const browser = await L.playwright().chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${PORT}/thumbnail.html`);
  const results = [];
  for (const [tpl, id] of Object.entries(DEFAULTS)) {
    const png = path.join(BASE, 'templates', tpl, `${id}-light.png`);
    if (!fs.existsSync(png)) { results.push({ tpl, error: 'missing ' + png }); continue; }
    const dataUrl = 'data:image/png;base64,' + fs.readFileSync(png).toString('base64');
    const r = await page.evaluate(async ({ dataUrl, thumb }) => {
      const load = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('load ' + src.slice(0, 60))); i.src = src; });
      const [a, b] = await Promise.all([load(thumb), load(dataUrl)]);
      const W = a.naturalWidth, H = a.naturalHeight;
      const draw = (img, h) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, W, h ?? H); return x.getImageData(0, 0, W, H).data; };
      const da = draw(a);
      // Our render is 1440x960; thumbnails are 640x427 (3:2) or 640x432 — scale to width, crop/pad to H.
      const scaledH = Math.round(b.naturalHeight * (W / b.naturalWidth));
      const db = draw(b, scaledH);
      let sum = 0, bad = 0; const n = W * H;
      for (let i = 0; i < da.length; i += 4) {
        const d = Math.max(Math.abs(da[i] - db[i]), Math.abs(da[i + 1] - db[i + 1]), Math.abs(da[i + 2] - db[i + 2]));
        sum += d; if (d > 32) bad++;
      }
      return { thumb: [W, H], ours: [b.naturalWidth, b.naturalHeight], scaledH, meanAbsDiff: +(sum / n).toFixed(2), badPixelPct: +(100 * bad / n).toFixed(2) };
    }, { dataUrl, thumb: `http://127.0.0.1:${PORT}/templates/${tpl}/.thumbnail` });
    results.push({ tpl, ...r });
  }
  console.table(results);
  fs.writeFileSync(path.join(BASE, 'thumbnail-validation.json'), JSON.stringify(results, null, 1));
  await browser.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
