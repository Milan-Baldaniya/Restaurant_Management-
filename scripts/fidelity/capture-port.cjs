// Captures the PORT (Next.js /design-system/embed) in the same states/modes/viewports as the source baseline.
// Usage: node capture-port.cjs --base http://127.0.0.1:3100 --out <dir> [--only kit|templates] [--tpl slug] [--modes light,dark,...] [--state id]
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const BASE = opt('base', 'http://127.0.0.1:3100');
const OUT = opt('out', path.join(L.SP, 'port'));
const ONLY = opt('only', 'all');
const TPL = opt('tpl', null);
const STATE = opt('state', null);
const MODE_LIST = opt('modes', 'light,dark,lightHc,darkHc').split(',');
const KIT_VP = { width: 1440, height: 900 };
const TPL_VP = { width: 1440, height: 960 };

const click = (p, name, opts = {}) => p.getByText(name, { exact: true, ...opts }).first().click({ timeout: 5000 });
const KIT_STATES = [
  { id: 'invoices', item: 'kit/invoices' },
  { id: 'invoices-selected', item: 'kit/invoices', steps: (p) => p.locator('tbody tr').first().getByRole('checkbox').click({ timeout: 5000 }) },
  { id: 'invoices-two-filters', item: 'kit/invoices', steps: (p) => p.getByRole('button', { name: 'Draft', exact: true }).click({ timeout: 5000 }) },
  { id: 'invoices-compact', item: 'kit/invoices', steps: (p) => click(p, 'Compact') },
  { id: 'invoices-menu', item: 'kit/invoices', steps: (p) => p.getByRole('button', { name: 'More actions for invoice 4821' }).click({ timeout: 5000 }) },
  { id: 'records', item: 'kit/records', steps: (p) => p.mouse.move(40, 199) }, // source capture navigated by clicking the rail item, leaving the pointer on it
  { id: 'records-lines', item: 'kit/records', steps: (p) => p.getByRole('tab', { name: /Line items/ }).click({ timeout: 5000 }) },
  { id: 'records-history', item: 'kit/records', steps: (p) => p.getByRole('tab', { name: 'History' }).click({ timeout: 5000 }) },
  { id: 'records-nopanel', item: 'kit/records', steps: (p) => p.getByRole('button', { name: 'Hide details panel' }).click({ timeout: 5000 }) },
  { id: 'dashboard', item: 'kit/dashboard', steps: (p) => p.mouse.move(40, 277) },
  { id: 'settings', item: 'kit/settings', steps: (p) => p.mouse.move(40, 355) },
  { id: 'settings-general', item: 'kit/settings', steps: (p) => click(p, 'General') },
  { id: 'settings-billing', item: 'kit/settings', steps: (p) => click(p, 'Billing') },
  { id: 'settings-access', item: 'kit/settings', steps: (p) => click(p, 'Access') },
  { id: 'create-dialog', item: 'kit/invoices', steps: (p) => p.getByText('Create invoice').first().click({ timeout: 5000 }) },
];

const T = (name, file, states) => ({ name, states });
const TEMPLATES = [
  T('console-screen', null, [{ id: 'default', props: {} }]),
  T('dashboard', null, [{ id: 'default', props: { loading: false } }, { id: 'loading', props: { loading: true } }]),
  T('error-page', null, ['not-found', 'permission-denied', 'offline', 'server-error'].map((k) => ({ id: k, props: { kind: k } }))),
  T('form-page', null, [
    { id: 'outlined', props: { fieldVariant: 'outlined', showErrors: false } }, { id: 'filled', props: { fieldVariant: 'filled', showErrors: false } },
    { id: 'outlined-errors', props: { fieldVariant: 'outlined', showErrors: true } }, { id: 'filled-errors', props: { fieldVariant: 'filled', showErrors: true } }]),
  T('list-page', null, [
    ...['populated', 'loading', 'empty', 'filtered-zero', 'error'].map((k) => ({ id: k, props: { opState: k, density: '0', selectable: true } })),
    { id: 'populated-d-2', props: { opState: 'populated', density: '-2', selectable: true } },
    { id: 'populated-d-4', props: { opState: 'populated', density: '-4', selectable: true } },
    { id: 'populated-noselect', props: { opState: 'populated', density: '0', selectable: false } }]),
  T('record-detail', null, [
    ...['Draft', 'Sent', 'Paid', 'Overdue'].map((k) => ({ id: k.toLowerCase(), props: { status: k, sidePanel: true } })),
    { id: 'sent-nopanel', props: { status: 'Sent', sidePanel: false } }]),
  T('settings-page', null, ['0', '-2', '-4'].map((d) => ({ id: 'density' + d, props: { density: d } }))),
  T('wizard', null, [{ id: 'step1', props: {} }, { id: 'step2', props: {}, clicks: 1 }, { id: 'step3', props: {}, clicks: 2 }]),
];

const SRC_ROOT = (process.env.DS_SOURCE || 'D:/dev/design system/Enterprise M3 Design System');
async function compliance(page) {
  try {
    await page.addScriptTag({ path: path.join(SRC_ROOT, 'audit/verifyCompliance.js') });
    // EXEMPT_MAP: the source auditor exempts 40dp buttons / 32dp chips / tabs / toggle buttons by MUI class name (project policy,
    // .clauderules §5). The port's equivalent M3* families carry data-m3-* hooks instead, so tag them with the same classes.
    await page.evaluate(() => { const m = { 'MuiButton-root': '[data-m3-variant], [data-m3-split] button, [data-ent-button]', 'MuiToggleButton-root': '[data-m3-segment]', 'MuiChip-root': '[data-m3-chip]', 'MuiTab-root': '[data-m3-tab]', 'MuiInputBase-root': '[data-m3-textfield]', 'MuiSlider-root': '[data-m3-slider]', 'MuiSwitch-root': '[data-m3-switch]' }; for (const [cls, sel] of Object.entries(m)) document.querySelectorAll(sel).forEach((el) => el.classList.add(cls)); });
    return await page.evaluate(() => { const r = window.verifyCompliance(document.body); return { passed: r.passed, counts: r.counts, total: r.findings.length, findings: r.findings.slice(0, 40).map((f) => ({ rule: f.rule, severity: f.severity, message: f.message, element: f.element })) }; });
  } catch (e) { return { error: String(e).slice(0, 200) }; }
}

const manifest = { generatedAt: new Date().toISOString(), base: BASE, shots: [], errors: [] };

function attachLogs(page, sink) {
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') sink.push(m.type() + ': ' + m.text().slice(0, 300)); });
  page.on('pageerror', (e) => sink.push('pageerror: ' + String(e).slice(0, 300)));
  page.on('requestfailed', (r) => sink.push('requestfailed: ' + r.url().slice(0, 160)));
}

async function open(ctx, item, mode, props) {
  const page = await ctx.newPage();
  const logs = [];
  attachLogs(page, logs);
  const qs = new URLSearchParams({ item, mode });
  if (props && Object.keys(props).length) qs.set('p', JSON.stringify(props));
  await page.goto(`${BASE}/design-system/embed?${qs}`, { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction((m) => document.documentElement.getAttribute('data-ds-ready') === m + ':#6750A4', mode, { timeout: 60000 });
  if (process.env.KIT_HOSTFIX) { await page.addStyleTag({ content: '.h-screen{height:100vh}.h-full{height:100%}' }); }
  await page.waitForTimeout(500);
  return { page, logs };
}

async function shot(page, dir, id, mode, vp, logs, extra) {
  fs.mkdirSync(dir, { recursive: true });
  const base = path.join(dir, `${id}-${mode}`);
  await L.settle(page);
  await page.screenshot({ path: base + '.png', animations: 'disabled', caret: 'hide' });
  const landmarks = await page.evaluate(L.collectLandmarks);
  const comp = await compliance(page);
  fs.writeFileSync(base + '.json', JSON.stringify({ id, mode, viewport: vp, landmarks, compliance: comp, console: logs.slice(0, 30), ...extra }, null, 1));
  manifest.shots.push({ id, mode, file: path.relative(OUT, base + '.png').replace(/\\/g, '/'), landmarks: landmarks.length, console: logs.length, compliance: comp.error ? comp : { passed: comp.passed, total: comp.total, counts: comp.counts }, ...extra });
  console.log('shot', extra.kind, id, mode, 'landmarks=' + landmarks.length, 'console=' + logs.length);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await L.playwright().chromium.launch({ channel: 'chrome', headless: true, args: ['--force-color-profile=srgb', '--font-render-hinting=none', '--disable-lcd-text'] });
  const mk = (vp) => browser.newContext({ viewport: vp, deviceScaleFactor: 1, reducedMotion: 'reduce', colorScheme: 'light', serviceWorkers: 'block' }).then(async (c) => { await L.installNetCache(c); return c; });
  try {
    if (ONLY === 'all' || ONLY === 'kit') {
      for (const mode of MODE_LIST) {
        for (const s of KIT_STATES) {
          if (STATE && STATE !== s.id) continue;
          const ctx = await mk(KIT_VP);
          try {
            const { page, logs } = await open(ctx, s.item, mode);
            if (s.steps) { await s.steps(page); await page.waitForTimeout(400); }
            await shot(page, path.join(OUT, 'kit'), s.id, mode, KIT_VP, logs, { kind: 'kit' });
          } catch (e) { console.log('FAIL kit', s.id, mode, String(e).slice(0, 140)); manifest.errors.push({ kind: 'kit', id: s.id, mode, error: String(e).slice(0, 300) }); }
          await ctx.close();
        }
      }
    }
    if (ONLY === 'all' || ONLY === 'templates') {
      for (const t of TEMPLATES) {
        if (TPL && TPL !== t.name) continue;
        for (const mode of MODE_LIST) {
          for (const s of t.states) {
            if (STATE && STATE !== s.id) continue;
            const ctx = await mk(TPL_VP);
            try {
              const { page, logs } = await open(ctx, 'template/' + t.name, mode, s.props);
              for (let i = 0; i < (s.clicks || 0); i++) { await page.getByRole('button', { name: 'Next', exact: true }).first().click({ timeout: 5000 }); await page.waitForTimeout(250); }
              await shot(page, path.join(OUT, 'templates', t.name), s.id, mode, TPL_VP, logs, { kind: 'template', template: t.name, props: s.props });
            } catch (e) { console.log('FAIL tpl', t.name, s.id, mode, String(e).slice(0, 140)); manifest.errors.push({ kind: 'template', id: t.name + '/' + s.id, mode, error: String(e).slice(0, 300) }); }
            await ctx.close();
          }
        }
      }
    }
  } finally {
    await browser.close();
    const mf = path.join(OUT, `manifest${ONLY === 'all' ? '' : '-' + ONLY}${TPL ? '-' + TPL : ''}.json`);
    fs.writeFileSync(mf, JSON.stringify(manifest, null, 1));
    console.log('wrote', mf, 'shots=' + manifest.shots.length, 'errors=' + manifest.errors.length);
  }
})().catch((e) => { console.error(e); process.exit(1); });
