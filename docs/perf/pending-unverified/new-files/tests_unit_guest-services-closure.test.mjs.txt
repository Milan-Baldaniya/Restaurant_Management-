// The guest bundle must not carry the kitchen/back-office adapters or supabase-js: walk guest.ts's static imports and check what is reachable.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.resolve(import.meta.dirname, '../../src');
const SUFFIXES = ['', '.ts', '.tsx', '/index.ts', '/index.tsx'];
const isFile = (f) => {
  try {
    return fs.statSync(f).isFile();
  } catch {
    return false;
  }
};
const resolveImport = (from, spec) => {
  if (!spec.startsWith('@/') && !spec.startsWith('.')) return { external: spec };
  const base = spec.startsWith('@/') ? path.join(SRC, spec.slice(2)) : path.resolve(path.dirname(from), spec);
  const file = SUFFIXES.map((s) => base + s).find(isFile);
  return file ? { file } : { external: spec };
};
// Static value imports and re-exports only: `import type` and dynamic import() do not put code in the entry's bundle.
const STATIC = /^\s*(?:import|export)\s+(?!type\b)(?:[^'";]*?\sfrom\s+)?['"]([^'"]+)['"]/gm;

function closure(entry) {
  const files = new Set();
  const externals = new Set();
  const visit = (file) => {
    if (files.has(file)) return;
    files.add(file);
    const text = fs.readFileSync(file, 'utf8');
    for (const m of text.matchAll(STATIC)) {
      const r = resolveImport(file, m[1]);
      if (r.file) visit(r.file);
      else externals.add(r.external);
    }
  };
  visit(entry);
  return { files: [...files].map((f) => path.relative(SRC, f).replaceAll('\\', '/')), externals: [...externals] };
}

const BANNED = [/supabase\/admin\.ts$/, /supabase\/kitchen\.ts$/, /supabase\/index\.ts$/, /supabase\/rpc\.ts$/, /lib\/supabase\/client\.ts$/, /services\/index\.ts$/, /services\/mock\//];

for (const entry of ['lib/services/guest.ts', 'lib/services/guest-rpc.ts']) {
  test(`${entry}: no admin, kitchen, supabase client, supabase-js, services barrel or mock in its static import closure`, () => {
    const { files, externals } = closure(path.join(SRC, entry));
    for (const f of files) assert.ok(!BANNED.some((re) => re.test(f)), `${entry} reaches ${f}`);
    for (const e of externals) assert.ok(!e.startsWith('@supabase/'), `${entry} imports ${e}`);
  });
}

test('the guest components and ordering helpers never call getServices( or import the browser Supabase client or the services barrel', () => {
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : /\.(ts|tsx)$/.test(d.name) ? [path.join(dir, d.name)] : []));
  const roots = [path.join(SRC, 'components/guest'), path.join(SRC, 'lib/ordering'), path.join(SRC, 'components/restaurant')];
  for (const file of roots.flatMap(walk)) {
    const text = fs.readFileSync(file, 'utf8');
    assert.ok(!/\bgetServices\(/.test(text), `${file} calls getServices(`);
    assert.ok(!/from '@\/lib\/supabase\/client'/.test(text), `${file} imports the browser Supabase client`);
    assert.ok(!/^import (?!type)[^;]*from '@\/lib\/services';/m.test(text), `${file} imports the full services barrel`);
  }
});
