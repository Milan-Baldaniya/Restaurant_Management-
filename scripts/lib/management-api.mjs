// Runs SQL and reads settings through the Supabase Management API, using SUPABASE_ACCESS_TOKEN from .env. This is how migrations in
// supabase/migrations are applied from a developer's machine. The token is read at run time and never printed: every key-shaped string in
// anything this module returns for display is masked.
import fs from 'node:fs';

const ROOT = new URL('../../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

export function loadEnv() {
  const out = {};
  for (const file of ['.env', '.env.local']) {
    const path = `${ROOT}${file}`;
    if (!fs.existsSync(path)) continue;
    for (const line of fs.readFileSync(path, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^([A-Za-z_]\w*)=(.*)$/);
      if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
  return out;
}

const env = loadEnv();
export const projectRef = env.NEXT_PUBLIC_SUPABASE_URL ? new URL(env.NEXT_PUBLIC_SUPABASE_URL).hostname.split('.')[0] : null;

export const mask = (text) =>
  String(text)
    .replace(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, '<jwt-masked>')
    .replace(/sbp_[A-Za-z0-9]+/g, '<token-masked>')
    .replace(/sb_(secret|publishable)_[A-Za-z0-9_-]+/g, '<key-masked>');

async function call(method, path, body) {
  if (!env.SUPABASE_ACCESS_TOKEN || !projectRef) throw new Error('SUPABASE_ACCESS_TOKEN and NEXT_PUBLIC_SUPABASE_URL must be set in .env');
  const res = await fetch(`https://api.supabase.com/v1/${path.replace('{ref}', projectRef)}`, {
    method,
    headers: { Authorization: `Bearer ${env.SUPABASE_ACCESS_TOKEN}`, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path}: HTTP ${res.status} ${mask(text.slice(0, 300))}`);
  return text ? JSON.parse(text) : null;
}

/** Runs one SQL batch (a single transaction) and returns the rows of its last statement. Retries a dropped connection. */
export async function sql(query, attempts = 3) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await call('POST', 'projects/{ref}/database/query', { query });
    } catch (error) {
      if (attempt >= attempts || !/fetch failed|ECONNRESET|HTTP 5\d\d/.test(String(error))) throw error;
    }
  }
}

export const get = (path) => call('GET', path);
export const patch = (path, body) => call('PATCH', path, body);
