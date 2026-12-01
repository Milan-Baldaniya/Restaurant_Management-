// Oracle capture: renders the SOURCE kit + templates in real Chrome with the source's pinned runtime.
// Usage: node capture-source.cjs [--only kit|templates] [--tpl name] [--modes light,dark,...] [--out dir]
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const ROOT = (process.env.DS_SOURCE || 'D:/dev/design system/Enterprise M3 Design System');
const PORT = 5057;
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const ONLY = opt('only', 'all');
const TPL = opt('tpl', null);
const MODE_LIST = opt('modes', 'light,dark,lightHc,darkHc').split(',');
const OUT = opt('out', path.join(L.SP, 'baseline'));
const KIT_VP = { width: 1440, height: 900 };
const TPL_VP = { width: 1440, height: 960 };
const THUMB = args.includes("--thumb");
const THUMB_VP = { "form-page": { width: 1280, height: 864 } };

const TEMPLATES = [
  { name: 'console-screen', file: 'ConsoleScreen.dc.html', states: [{ id: 'default', props: {} }] },
  { name: 'dashboard', file: 'Dashboard.dc.html', states: [{ id: 'default', props: { loading: false } }, { id: 'loading', props: { loading: true } }] },
  { name: 'error-page', file: 'ErrorPage.dc.html', states: ['not-found', 'permission-denied', 'offline', 'server-error'].map((k) => ({ id: k, props: { kind: k } })) },
  { name: 'form-page', file: 'FormPage.dc.html', states: [
    { id: 'outlined', props: { fieldVariant: 'outlined', showErrors: false } }, { id: 'filled', props: { fieldVariant: 'filled', showErrors: false } },
    { id: 'outlined-errors', props: { fieldVariant: 'outlined', showErrors: true } }, { id: 'filled-errors', props: { fieldVariant: 'filled', showErrors: true } }] },
  { name: 'list-page', file: 'ListPage.dc.html', states: [
    ...['populated', 'loading', 'empty', 'filtered-zero', 'error'].map((k) => ({ id: k, props: { opState: k, density: '0', selectable: true } })),
    { id: 'populated-d-2', props: { opState: 'populated', density: '-2', selectable: true } },
    { id: 'populated-d-4', props: { opState: 'populated', density: '-4', selectable: true } },
    { id: 'populated-noselect', props: { opState: 'populated', density: '0', selectable: false } }] },
  { name: 'record-detail', thumbState: 'sent', file: 'RecordDetail.dc.html', states: [
    ...['Draft', 'Sent', 'Paid', 'Overdue'].map((k) => ({ id: k.toLowerCase(), props: { status: k, sidePanel: true } })),
    { id: 'sent-nopanel', props: { status: 'Sent', sidePanel: false } }] },
  { name: 'settings-page', file: 'SettingsPage.dc.html', states: ['0', '-2', '-4'].map((d) => ({ id: 'density' + d, props: { density: d } })) },
  { name: 'wizard', file: 'Wizard.dc.html', states: [{ id: 'step1', props: {} }, { id: 'step2', props: {}, click: 'Next' }, { id: 'step3', props: {}, click: 'Next' }] },
];

const manifest = { generatedAt: new Date().toISOString(), runtime: 'source pinned: react 18.3.1, mui 5.15.20 UMD, babel 7.29.0 (disk-cached CDN)', shots: [] };

async function compliance(page) {
  try {
    if (!(await page.evaluate(() => typeof window.verifyCompliance === 'function'))) {
      await page.addScriptTag({ path: path.join(ROOT, 'audit/verifyCompliance.js') });
    }
    return await page.evaluate(() => {
      const r = window.verifyCompliance(document.body);
      return { passed: r.passed, counts: r.counts, total: r.findings.length, findings: r.findings.slice(0, 40).map((f) => ({ rule: f.rule, severity: f.severity, message: f.message, element: f.element })) };
    });
  } catch (e) { return { error: String(e).slice(0, 200) }; }
}

async function shot(page, dir, id, mode, vp, extra) {
  fs.mkdirSync(dir, { recursive: true });
  const base = path.join(dir, `${id}-${mode}`);
  await L.settle(page);
  await page.screenshot({ path: base + '.png', animations: 'disabled', caret: 'hide' });
  const landmarks = await page.evaluate(L.collectLandmarks);
  const comp = await compliance(page);
  fs.writeFileSync(base + '.json', JSON.stringify({ id, mode, viewport: vp, landmarks, compliance: comp, ...extra }, null, 1));
  manifest.shots.push({ id, mode, file: path.relative(OUT, base + '.png').replace(/\\/g, '/'), landmarks: landmarks.length, compliance: comp.error ? comp : { passed: comp.passed, total: comp.total, counts: comp.counts }, ...extra });
  console.log('shot', id, mode, 'landmarks=' + landmarks.length, 'findings=' + (comp.total ?? comp.error));
}

function attachLogs(page) {
  const logs = [];
  page.on('console', (m) => { if (m.type() === 'error') logs.push('console.error: ' + m.text().slice(0, 300)); });
  page.on('pageerror', (e) => logs.push('pageerror: ' + String(e).slice(0, 300)));
  page.on('requestfailed', (r) => logs.push('requestfailed: ' + r.url().slice(0, 200)));
  return logs;
}

async function runKit(browser) {
  for (const mode of MODE_LIST) {
    const ctx = await browser.newContext({ viewport: KIT_VP, deviceScaleFactor: 1, reducedMotion: 'reduce', colorScheme: 'light', serviceWorkers: 'block' });
    await L.installNetCache(ctx);
    await ctx.route('**/ui_kits/enterprise-console/index.html*', async (route) => {
      const resp = await route.fetch();
      let body = await resp.text();
      body = body.replace('<EntThemeProvider><App /></EntThemeProvider>', "<EntThemeProvider mode={new URLSearchParams(location.search).get('mode')||'light'}><App /></EntThemeProvider>");
      await route.fulfill({ response: resp, body, headers: { ...resp.headers(), 'content-type': 'text/html; charset=utf-8' } });
    });
    const page = await ctx.newPage();
    const logs = attachLogs(page);
    await page.goto(`http://127.0.0.1:${PORT}/ui_kits/enterprise-console/index.html?mode=${L.MODES[mode].entMode}`, { waitUntil: 'load', timeout: 90000 });
    await page.waitForFunction(() => document.querySelector('#root') && document.querySelector('#root').children.length > 0, null, { timeout: 90000 });
    await L.applyMode(page, mode);
    const dir = path.join(OUT, 'kit');
    const go = async (label) => { await page.getByText(label, { exact: true }).first().click(); };
    await shot(page, dir, 'invoices', mode, KIT_VP, { kind: 'kit' });
    try { await page.locator('tbody tr').first().getByRole('checkbox').click({ timeout: 4000 }); await shot(page, dir, 'invoices-selected', mode, KIT_VP, { kind: 'kit' }); await page.locator('tbody tr').first().getByRole('checkbox').click({ timeout: 4000 }); } catch (e) { console.log('skip invoices-selected', mode, String(e).slice(0, 80)); }
    await go('Records'); await shot(page, dir, 'records', mode, KIT_VP, { kind: 'kit' });
    await go('Dashboard'); await shot(page, dir, 'dashboard', mode, KIT_VP, { kind: 'kit' });
    await go('Settings'); await shot(page, dir, 'settings', mode, KIT_VP, { kind: 'kit' });
    await go('Invoices');
    try { await page.getByText('Create invoice').first().click({ timeout: 4000 }); await page.waitForTimeout(600); await shot(page, dir, 'create-dialog', mode, KIT_VP, { kind: 'kit' }); } catch (e) { console.log('skip create-dialog', mode, String(e).slice(0, 80)); }
    const tryStep = async (name, fn) => { try { await fn(); } catch (e) { console.log('skip', name, mode, String(e).slice(0, 90)); } };
    await tryStep('close-dialog', async () => { await page.getByRole('button', { name: 'Cancel', exact: true }).click({ timeout: 3000 }); await page.waitForTimeout(400); });
    await tryStep('invoices-two-filters', async () => { await page.getByRole('checkbox', { name: 'Draft' }).click({ timeout: 3000 }); await shot(page, dir, 'invoices-two-filters', mode, KIT_VP, { kind: 'kit' }); await page.getByRole('checkbox', { name: 'Draft' }).click(); });
    await tryStep('invoices-compact', async () => { await page.getByText('Compact', { exact: true }).first().click({ timeout: 3000 }); await shot(page, dir, 'invoices-compact', mode, KIT_VP, { kind: 'kit' }); await page.getByText('Comfortable', { exact: true }).first().click(); });
    await tryStep('invoices-menu', async () => { await page.getByRole('button', { name: 'More actions for invoice 4821' }).click({ timeout: 3000 }); await shot(page, dir, 'invoices-menu', mode, KIT_VP, { kind: 'kit' }); await page.getByRole('button', { name: 'More actions for invoice 4821' }).click(); });
    await go('Records');
    await tryStep('records-lines', async () => { await page.getByRole('tab', { name: /Line items/ }).click({ timeout: 3000 }); await shot(page, dir, 'records-lines', mode, KIT_VP, { kind: 'kit' }); });
    await tryStep('records-history', async () => { await page.getByRole('tab', { name: 'History' }).click({ timeout: 3000 }); await shot(page, dir, 'records-history', mode, KIT_VP, { kind: 'kit' }); });
    await tryStep('records-nopanel', async () => { await page.getByRole('tab', { name: 'Overview' }).click(); await page.getByRole('button', { name: 'Hide details panel' }).click({ timeout: 3000 }); await shot(page, dir, 'records-nopanel', mode, KIT_VP, { kind: 'kit' }); });
    await go('Settings');
    for (const sec of ['General', 'Billing', 'Access']) await tryStep('settings-' + sec, async () => { await page.getByText(sec, { exact: true }).first().click({ timeout: 3000 }); await shot(page, dir, 'settings-' + sec.toLowerCase(), mode, KIT_VP, { kind: 'kit' }); });
    manifest.shots.push({ kind: 'kit-log', mode, logs: logs.slice(0, 20) });
    await ctx.close();
  }
}

async function runTemplates(browser) {
  for (const t of TEMPLATES) {
    if (TPL && TPL !== t.name) continue;
    for (const mode of MODE_LIST) {
      const vpT = THUMB ? (THUMB_VP[t.name] || { width: 1280, height: 854 }) : TPL_VP;
      const ctx = await browser.newContext({ viewport: vpT, deviceScaleFactor: THUMB ? 0.5 : 1, reducedMotion: 'reduce', colorScheme: 'light', serviceWorkers: 'block' });
      await L.installNetCache(ctx);
      const page = await ctx.newPage();
      const logs = attachLogs(page);
      await page.goto(`http://127.0.0.1:${PORT}/templates/${t.name}/${t.file}`, { waitUntil: 'load', timeout: 90000 });
      await page.waitForFunction(() => typeof window.__dcRootName === 'function' && document.querySelector('#dc-root') && document.querySelector('#dc-root').children.length > 0, null, { timeout: 90000 });
      await page.evaluate(() => window.__m3DsReady || null);
      await page.waitForTimeout(800);
      await L.applyMode(page, mode);
      for (const s of (THUMB ? [t.states.find((x) => x.id === (t.thumbState || x.id)) || t.states[0]] : t.states)) {
        if (s.click) { await page.getByRole('button', { name: s.click, exact: true }).first().click(); }
        else if (Object.keys(s.props).length) { await page.evaluate((p) => window.__dcSetProps(window.__dcRootName(), p), s.props); }
        await shot(page, path.join(OUT, 'templates', t.name), s.id, mode, vpT, { kind: 'template', template: t.name, props: s.props });
      }
      manifest.shots.push({ kind: 'template-log', template: t.name, mode, logs: logs.slice(0, 20) });
      await ctx.close();
    }
  }
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = await L.serve(ROOT, PORT);
  const browser = await L.playwright().chromium.launch({ channel: 'chrome', headless: true, args: ['--force-color-profile=srgb', '--font-render-hinting=none', '--disable-lcd-text'] });
  try {
    if (ONLY === 'all' || ONLY === 'kit') await runKit(browser);
    if (ONLY === 'all' || ONLY === 'templates') await runTemplates(browser);
  } finally {
    await browser.close();
    server.close();
    const mf = path.join(OUT, `manifest${ONLY === 'all' ? '' : '-' + ONLY}${TPL ? '-' + TPL : ''}.json`);
    fs.writeFileSync(mf, JSON.stringify(manifest, null, 1));
    console.log('wrote', mf, 'shots=' + manifest.shots.filter((s) => s.file).length);
  }
})().catch((e) => { console.error(e); process.exit(1); });
