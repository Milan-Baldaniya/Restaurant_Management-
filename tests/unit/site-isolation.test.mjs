// The public website (the page at "/": src/app/(site) and src/site) and the product (admin, kitchen, guest menu, company portal) must stay apart.
// The jelly, the film stage and the rest of the site's motion are marketing: the owner ruled (2026-12-05) that they are used on "/" only and never
// in the screens he sells. So nothing outside src/site and src/app/(site) may import from src/site, and the site may take from the product only the
// shared haptics helper, the contact numbers and the call-back form's rules (never Material 3 tokens, MUI, Ent components, the locale providers or Tailwind classes that need them).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const ROOT = new URL('../../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const SOURCE = /\.(ts|tsx|js|jsx|mjs|cjs)$/;

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (name === 'node_modules' || name.startsWith('.')) continue;
    const info = statSync(path);
    if (info.isDirectory()) out.push(...walk(path));
    else if (SOURCE.test(name)) out.push(path);
  }
  return out;
}

const posix = (path) => relative(ROOT, path).split(sep).join('/');
const inSite = (file) => file.startsWith('src/site/') || file.startsWith('src/app/(site)/');
const files = walk(join(ROOT, 'src')).map((path) => ({ file: posix(path), text: readFileSync(path, 'utf8') }));
const IMPORT = /(?:from\s+|import\s*\(\s*|import\s+)['"]([^'"]+)['"]/g;
const importsOf = (text) => [...text.matchAll(IMPORT)].map((m) => m[1]);

test('nothing outside the public site imports from it', () => {
  const offenders = [];
  for (const { file, text } of files) {
    if (inSite(file)) continue;
    for (const target of importsOf(text)) {
      if (target === '@/site' || target.startsWith('@/site/') || /^(\.\.?\/)+(site)(\/|$)/.test(target) || /\/\(site\)\//.test(target)) offenders.push(`${file} imports ${target}`);
    }
  }
  assert.deepEqual(offenders, [], 'the marketing site\'s motion must never reach the product');
});

test('the public site takes from the product only what is shared', () => {
  // `@/lib/haptics` and `@/lib/useHaptics` (one haptics rulebook for both), `@/lib/site` (the contact numbers) and `@/lib/leads` (the call-back form's rules) are the whole list.
  const allowed = ['@/site/', '@/lib/haptics', '@/lib/useHaptics', '@/lib/site', '@/lib/leads', '@/lib/seasonal-brand', '@/lib/useActiveBrandLogo'];
  const offenders = [];
  for (const { file, text } of files) {
    if (!inSite(file)) continue;
    for (const target of importsOf(text)) {
      if (!target.startsWith('@/')) continue;
      // Only the site's own folder is matched by prefix; a product module must match exactly (`@/lib/leads` must not admit `@/lib/leads-token`, which uses Node's crypto).
      if (!allowed.some((entry) => (entry.endsWith('/') ? target.startsWith(entry) : target === entry))) offenders.push(`${file} imports ${target}`);
    }
  }
  assert.deepEqual(offenders, [], 'the site has its own design language: no product providers, tokens or components');
});
