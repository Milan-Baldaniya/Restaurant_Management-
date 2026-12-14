// Shared settings of the speed harness: where the repo is, which server is measured, what the e2e test accounts are.
// Nothing here prints a secret; .env / .env.local are read the same way scripts/tenants.mjs reads them.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
export const PERF_DIR = path.join(ROOT, 'docs', 'perf');
export const RESULTS_DIR = path.join(PERF_DIR, 'results');

export function loadEnv() {
  const out = {};
  for (const file of ['.env', '.env.local']) {
    const full = path.join(ROOT, file);
    if (!fs.existsSync(full)) continue;
    for (const line of fs.readFileSync(full, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^([A-Za-z_]\w*)=(.*)$/);
      if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
  return out;
}

/** The server under test: PERF_BASE_URL (a deployed site; the only way to see Vercel region and function effects) or the local `next start`. */
export function baseUrl() {
  if (process.env.PERF_BASE_URL) return process.env.PERF_BASE_URL.replace(/\/+$/, '');
  return `http://localhost:${Number(process.env.PERF_PORT ?? 3190)}`;
}

export const isRemote = () => Boolean(process.env.PERF_BASE_URL);

/** Parses `--name value`, `--name=value` and bare `--flag` arguments. */
export function parseArgs(argv = process.argv.slice(2)) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) {
      out._.push(a);
      continue;
    }
    const eq = a.indexOf('=');
    if (eq > 0) out[a.slice(2, eq)] = a.slice(eq + 1);
    else if (argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')) out[a.slice(2)] = argv[++i];
    else out[a.slice(2)] = true;
  }
  return out;
}

const git = (...args) => {
  try {
    return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
};

/**
 * Which code was measured. `dirty` lists changes under src/, public/, supabase/ and vercel.json (what the app does); `configChanged` lists the
 * build/config files (next.config.mjs, package.json, tsconfig.json), which are reported but do not make a result "dirty" by themselves.
 */
export function gitInfo() {
  const sha = git('rev-parse', 'HEAD');
  const lines = (...paths) => git('status', '--porcelain', '--', ...paths).split(/\r?\n/).filter(Boolean);
  return {
    sha,
    shortSha: sha.slice(0, 7),
    branch: git('rev-parse', '--abbrev-ref', 'HEAD'),
    tags: git('tag', '--points-at', 'HEAD').split(/\r?\n/).filter(Boolean),
    dirty: lines('src', 'public', 'supabase', 'vercel.json'),
    configChanged: lines('next.config.mjs', 'package.json', 'tsconfig.json'),
    // App code (src, public, vercel.json) that differs from the `perf-baseline` tag: empty means this build runs exactly the baseline's app code.
    appChangedSinceBaseline: git('diff', '--name-only', 'perf-baseline', '--', 'src', 'public', 'vercel.json').split(/\r?\n/).filter(Boolean),
    baselineTag: git('rev-parse', '--short', 'perf-baseline'),
  };
}

export const todayStamp = () => new Date().toISOString().slice(0, 10);
export const ensureDir = (dir) => fs.mkdirSync(dir, { recursive: true });
export const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
export const writeJson = (file, value) => {
  ensureDir(path.dirname(file));
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
};

/** Resolves the browser: PW_CHANNEL=chrome|msedge uses the installed one; otherwise Playwright's own, falling back to installed Chrome. */
export async function launchBrowser(extraArgs = []) {
  const { chromium } = await import('playwright-core');
  let channel = process.env.PW_CHANNEL || undefined;
  if (!channel) {
    let bundled = false;
    try {
      bundled = fs.existsSync(chromium.executablePath());
    } catch {
      bundled = false;
    }
    if (!bundled) {
      channel = 'chrome';
      console.error('No Playwright-managed Chromium found; using the installed Chrome (set PW_CHANNEL=msedge to use Edge).');
    }
  }
  return chromium.launch({ channel, headless: true, args: ['--disable-extensions', '--disable-background-networking', '--no-default-browser-check', ...extraArgs] });
}
