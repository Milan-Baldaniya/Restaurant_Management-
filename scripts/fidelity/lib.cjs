// Shared harness helpers: static server over a read-only root, disk-cached CDN, landmark collector.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const TARGET = path.resolve(__dirname, '..', '..');
// Output (baseline PNGs, port captures, reports) — large and machine-specific, so it is git-ignored.
const SP = process.env.FIDELITY_OUT || path.join(TARGET, '.fidelity-out');
fs.mkdirSync(SP, { recursive: true });
const NETCACHE = path.join(SP, 'netcache');
fs.mkdirSync(NETCACHE, { recursive: true });

const MODES = {
  light: { theme: 'light', mui: 'light', entMode: 'light' },
  dark: { theme: 'dark', mui: 'dark', entMode: 'dark' },
  lightHc: { theme: 'light-high-contrast', mui: 'light', entMode: 'lightHc' },
  darkHc: { theme: 'dark-high-contrast', mui: 'dark', entMode: 'darkHc' },
};

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.jsx': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.thumbnail': 'image/webp',
  '.woff2': 'font/woff2', '.md': 'text/markdown; charset=utf-8',
};

function playwright() {
  return require(require.resolve('playwright', { paths: [TARGET] }));
}

function serve(root, port) {
  const rootAbs = path.resolve(root);
  const server = http.createServer((req, res) => {
    try {
      const u = new URL(req.url, 'http://x');
      const rel = decodeURIComponent(u.pathname).replace(/^\/+/, '');
      const abs = path.resolve(rootAbs, rel);
      if (!abs.startsWith(rootAbs)) { res.writeHead(403); return res.end(); }
      let file = abs;
      if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
      if (!fs.existsSync(file)) { res.writeHead(404); return res.end('not found'); }
      const ext = path.extname(file).toLowerCase();
      res.writeHead(200, { 'content-type': MIME[ext] || 'application/octet-stream', 'cache-control': 'no-store' });
      fs.createReadStream(file).pipe(res);
    } catch (e) { res.writeHead(500); res.end(String(e)); }
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve(server)));
}

// Cache every non-local response on disk so reruns are offline-deterministic (CDN React/MUI/Babel, Google Fonts).
async function installNetCache(context) {
  await context.route((url) => !/^(localhost|127\.0\.0\.1)$/.test(url.hostname), async (route) => {
    const url = route.request().url();
    const key = crypto.createHash('sha1').update(url).digest('hex');
    const meta = path.join(NETCACHE, key + '.json');
    const bin = path.join(NETCACHE, key + '.bin');
    const strip = (h) => {
      const o = { ...h };
      delete o['content-encoding']; delete o['content-length']; delete o['transfer-encoding'];
      o['access-control-allow-origin'] = '*';
      return o;
    };
    if (fs.existsSync(meta) && fs.existsSync(bin)) {
      const m = JSON.parse(fs.readFileSync(meta, 'utf8'));
      return route.fulfill({ status: m.status, headers: strip(m.headers), body: fs.readFileSync(bin) });
    }
    let resp;
    for (let i = 0; i < 4; i++) {
      try { resp = await route.fetch({ timeout: 60000 }); break; } catch (e) { if (i === 3) return route.abort(); }
    }
    const body = await resp.body();
    if (resp.status() === 200) {
      fs.writeFileSync(bin, body);
      fs.writeFileSync(meta, JSON.stringify({ url, status: 200, headers: resp.headers() }));
    }
    return route.fulfill({ status: resp.status(), headers: strip(resp.headers()), body });
  });
}

// Runs in the page. Collects visible "landmark" elements: text-bearing, interactive, semantic, media.
function collectLandmarks() {
  const PROPS = ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'color', 'backgroundColor',
    'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderTopLeftRadius', 'borderTopWidth',
    'borderTopColor', 'columnGap', 'rowGap', 'opacity'];
  const SEMANTIC = /^(main|nav|header|aside|footer|h1|h2|h3|h4|h5|h6|button|a|input|select|textarea|table|tr|th|td|li|label|svg|img|dialog)$/;
  const out = [];
  const seen = {};
  const all = document.body.querySelectorAll('*');
  for (const el of all) {
    const tag = el.tagName.toLowerCase();
    if (tag === 'script' || tag === 'style' || tag === 'link' || tag === 'x-dc' || tag === 'path' || tag === 'g') continue;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    let own = '';
    for (const n of el.childNodes) if (n.nodeType === 3) own += n.textContent;
    own = own.replace(/\s+/g, ' ').trim().slice(0, 60);
    const role = el.getAttribute('role') || '';
    const aria = el.getAttribute('aria-label') || '';
    if (!(own || role || aria || SEMANTIC.test(tag))) continue;
    const base = [tag, role, own || aria].join('|');
    seen[base] = (seen[base] || 0) + 1;
    const style = {};
    for (const p of PROPS) style[p] = cs[p];
    out.push({
      key: base + '#' + seen[base], tag, role, text: own, aria,
      box: [Math.round(r.x * 10) / 10, Math.round(r.y * 10) / 10, Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10],
      style,
    });
    if (out.length >= 1500) break;
  }
  return out;
}

async function settle(page, ms = 450) {
  await page.evaluate(() => (document.fonts && document.fonts.ready) || null);
  await page.waitForTimeout(ms);
  await page.evaluate(() => (document.fonts && document.fonts.ready) || null);
}

async function applyMode(page, mode) {
  const m = MODES[mode];
  await page.evaluate(({ theme, mui }) => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-mui-color-scheme', mui);
  }, m);
}

module.exports = { TARGET, SP, MODES, playwright, serve, installNetCache, collectLandmarks, settle, applyMode };
