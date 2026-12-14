#!/usr/bin/env node
// Which dictionary strings does each part of the app use, and the files that make exactly those strings reach exactly those pages.
//
//   node --experimental-strip-types --no-warnings scripts/i18n-surfaces.mjs --check     exit 1 when the committed files in src/i18n/surfaces are stale
//   node --experimental-strip-types --no-warnings scripts/i18n-surfaces.mjs --write     regenerate them
//   node --experimental-strip-types --no-warnings scripts/i18n-surfaces.mjs --report     sizes per surface and language
//
// A SURFACE is a part of the app that loads together: the guest pages (src/app/(app)/r/**), the back office (admin), the kitchen display,
// the company portal (platform), the sign-in pages (auth) and the not-found pages (base, with the namespaces every surface needs). For
// each surface the script follows the imports from its route files (the same files the bundler puts in that route's chunks), reads every
// string literal that names a dictionary key (`t('menu.add')`, `labelKey: 'adminShell.nav.menu'`, a template such as
// `order.status.${status}` meaning every key under `order.status.`) and writes:
//   surfaces/<surface>.ts          registers the English of the namespaces the surface uses (static, so the first render has words) and the
//                                  other languages as one lazy chunk each (<surface>.hi.ts, <surface>.gu.ts)
//   surfaces/<surface>.{en,hi,gu}  the namespaces' trees of that surface, one object per language
//   surfaces/meta.ts, keys.generated.ts, loaders.ts   the lists the server reads (src/i18n/server.ts) and the type of a surface
// It also checks that the catalog (src/i18n/catalog.ts) and the folders under messages/ns agree, that hi and gu have exactly the keys of en,
// and (with --check) names the first file that uses a namespace its surface does not register.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');
const I18N = path.join(SRC, 'i18n');
const NS_DIR = path.join(I18N, 'messages/ns');
const OUT = path.join(I18N, 'surfaces');
const APP = path.join(SRC, 'app/(app)');
const LOCALES = ['en', 'hi', 'gu'];
const MODE = process.argv.includes('--write') ? 'write' : process.argv.includes('--report') ? 'report' : 'check';

const posix = (p) => p.split(path.sep).join('/');
const rel = (p) => posix(path.relative(ROOT, p));

// ── The surfaces and where their code starts ────────────────────────────────────────────────────────────────────────────────
const bare = ['admin/login', 'admin/forgot-password', 'admin/set-password', 'platform/login', 'platform/forgot-password', 'platform/set-password'];
const ROOTS = {
  guest: [path.join(APP, 'r')],
  admin: [path.join(APP, 'admin')],
  kitchen: [path.join(APP, 'kitchen')],
  platform: [path.join(APP, 'platform')],
  auth: bare.map((p) => path.join(APP, p, 'page.tsx')),
  // The not-found screens: rendered by Next outside any surface layout, so what they use must be loaded everywhere.
  notFound: [path.join(APP, 'not-found.tsx'), path.join(APP, '[...rest]')],
};
const SURFACES = ['guest', 'admin', 'kitchen', 'platform', 'auth'];

// ── Reading the dictionary ───────────────────────────────────────────────────────────────────────────────────────────────────
const typesText = fs.readFileSync(path.join(I18N, 'messages/types.ts'), 'utf8');
const NAMESPACES = [...typesText.matchAll(/^ {2}(\w+): typeof \w+;$/gm)].map((m) => m[1]);
if (NAMESPACES.length === 0) throw new Error('no namespaces found in messages/types.ts');

const problems = [];
const trees = {}; // trees[locale][ns]
for (const locale of LOCALES) {
  trees[locale] = {};
  for (const ns of NAMESPACES) {
    const file = path.join(NS_DIR, ns, `${locale}.ts`);
    if (!fs.existsSync(file)) {
      problems.push(`missing ${rel(file)}`);
      continue;
    }
    trees[locale][ns] = (await import(pathToFileURL(file).href)).default;
  }
}
const folders = fs.readdirSync(NS_DIR, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
for (const f of folders) if (!NAMESPACES.includes(f)) problems.push(`folder messages/ns/${f} is not listed in messages/types.ts`);

const flatten = (tree, prefix = '') => Object.entries(tree).flatMap(([k, v]) => (typeof v === 'string' ? [`${prefix}${k}`] : flatten(v, `${prefix}${k}.`)));
const flatMap = (tree, prefix = '') => Object.fromEntries(Object.entries(tree).flatMap(([k, v]) => (typeof v === 'string' ? [[`${prefix}${k}`, v]] : Object.entries(flatMap(v, `${prefix}${k}.`)))));
const allKeys = NAMESPACES.flatMap((ns) => flatten(trees.en[ns] ?? {}, `${ns}.`));
const keySet = new Set(allKeys);
const nodeSet = new Set();
for (const key of allKeys) {
  const parts = key.split('.');
  for (let i = 1; i < parts.length; i++) nodeSet.add(parts.slice(0, i).join('.'));
}

// hi and gu must give every key of en (and no key en does not have). The types enforce it at build time; this is the readable report.
for (const locale of ['hi', 'gu']) {
  for (const ns of NAMESPACES) {
    const want = new Set(flatten(trees.en[ns] ?? {}));
    const have = new Set(flatten(trees[locale][ns] ?? {}));
    for (const k of want) if (!have.has(k)) problems.push(`${locale}: ${ns}.${k} is missing`);
    for (const k of have) if (!want.has(k)) problems.push(`${locale}: ${ns}.${k} is not in en`);
  }
}

// catalog.ts must list every namespace with its three loaders.
const catalogText = fs.readFileSync(path.join(I18N, 'catalog.ts'), 'utf8');
for (const ns of NAMESPACES) {
  for (const locale of LOCALES) {
    if (!catalogText.includes(`${locale}: () => import('./messages/ns/${ns}/${locale}')`)) problems.push(`catalog.ts has no loader for ${ns}/${locale}`);
  }
}
for (const m of catalogText.matchAll(/import\('\.\/messages\/ns\/(\w+)\/(\w+)'\)/g)) if (!NAMESPACES.includes(m[1])) problems.push(`catalog.ts loads unknown namespace ${m[1]}`);

// ── Following the imports ───────────────────────────────────────────────────────────────────────────────────────────────────
const EXT = ['', '.ts', '.tsx', '/index.ts', '/index.tsx'];
const isFile = (p) => {
  try {
    return fs.statSync(p).isFile();
  } catch {
    return false;
  }
};
const resolveImport = (from, spec) => {
  let base;
  if (spec.startsWith('@/')) base = path.join(SRC, spec.slice(2));
  else if (spec.startsWith('.')) base = path.resolve(path.dirname(from), spec);
  else return null;
  for (const e of EXT) if (/\.(ts|tsx)$/.test(base + e) && isFile(base + e)) return path.normalize(base + e);
  return null;
};
const walk = (p) => {
  if (!fs.existsSync(p)) return [];
  if (fs.statSync(p).isFile()) return /\.(ts|tsx)$/.test(p) ? [p] : [];
  return fs.readdirSync(p, { withFileTypes: true }).flatMap((d) => walk(path.join(p, d.name)));
};
const importRe = /\b(import|export)\s+(type\s+)?(?:[\w*{}\s,$]*?\bfrom\s+)?['"]([^'"\n]+)['"]/g;
const dynamicRe = /\b(?:import|require)\(\s*['"]([^'"\n]+)['"]\s*\)/g;
const textCache = new Map();
const textOf = (file) => {
  if (!textCache.has(file)) textCache.set(file, fs.readFileSync(file, 'utf8'));
  return textCache.get(file);
};

function closureOf(rootPaths) {
  const seen = new Set();
  const queue = rootPaths.flatMap(walk);
  while (queue.length) {
    const file = queue.pop();
    if (seen.has(file) || file.startsWith(I18N + path.sep)) continue;
    seen.add(file);
    const text = textOf(file);
    const specs = [];
    for (const m of text.matchAll(importRe)) if (!m[2]) specs.push(m[3]);
    for (const m of text.matchAll(dynamicRe)) specs.push(m[1]);
    for (const spec of specs) {
      const target = resolveImport(file, spec);
      if (target && !seen.has(target)) queue.push(target);
    }
  }
  return [...seen].sort();
}

// ── Reading the keys a set of files uses ───────────────────────────────────────────────────────────────────────────────────
const literalRe = new RegExp(`['"\`](${NAMESPACES.join('|')})\\.[A-Za-z0-9_.]*`, 'g');
function usedKeys(files) {
  const used = new Map(); // key -> first file
  const note = (key, file) => {
    if (!used.has(key)) used.set(key, file);
  };
  for (const file of files) {
    const text = textOf(file);
    for (const m of text.matchAll(literalRe)) {
      const literal = m[0].slice(1);
      const templated = text.startsWith('${', m.index + m[0].length);
      if (!templated && !literal.endsWith('.') && keySet.has(literal)) {
        note(literal, file);
      } else if (templated || literal.endsWith('.')) {
        const prefix = literal.endsWith('.') ? literal : `${literal}.`;
        for (const k of allKeys) if (k.startsWith(prefix)) note(k, file);
      } else if (nodeSet.has(literal)) {
        for (const k of allKeys) if (k.startsWith(`${literal}.`)) note(k, file);
      }
    }
  }
  return used;
}

const surfaceFiles = {};
const surfaceUsed = {};
for (const [name, roots] of Object.entries(ROOTS)) {
  surfaceFiles[name] = closureOf(roots);
  surfaceUsed[name] = usedKeys(surfaceFiles[name]);
}
const namespacesOf = (used) => NAMESPACES.filter((ns) => [...used.keys()].some((k) => k.startsWith(`${ns}.`)));
const surfaceNs = Object.fromEntries(Object.entries(surfaceUsed).map(([s, used]) => [s, namespacesOf(used)]));

// What every page needs, wherever it is: the namespaces used by ALL of the four big surfaces, and by the not-found screens. They are
// registered by the root provider itself (surfaces/base.ts); the surface files leave them out so nothing is shipped twice.
const BASE = NAMESPACES.filter((ns) => ['guest', 'admin', 'kitchen', 'platform'].every((s) => surfaceNs[s].includes(ns)) || surfaceNs.notFound.includes(ns));
const ownNs = Object.fromEntries(SURFACES.map((s) => [s, surfaceNs[s].filter((ns) => !BASE.includes(ns))]));

// ── The files ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
const HEADER = `// GENERATED by scripts/i18n-surfaces.mjs from the code each surface loads. Do not edit by hand.\n// Regenerate: node --experimental-strip-types --no-warnings scripts/i18n-surfaces.mjs --write\n`;
const files = new Map();
const put = (name, text) => files.set(name, text);

const groupModule = (locale, namespaces) =>
  `${HEADER}${namespaces.map((ns) => `import ${ns} from '../messages/ns/${ns}/${locale}';`).join('\n')}\n\nconst trees = { ${namespaces.join(', ')} };\n\nexport default trees;\n`;

for (const id of ['base', ...SURFACES]) {
  const namespaces = id === 'base' ? BASE : ownNs[id];
  for (const locale of LOCALES) put(`${id}.${locale}.ts`, groupModule(locale, namespaces));
  put(
    `${id}.ts`,
    `${HEADER}// Importing this file makes the "${id}" surface's words available: its English now (the first render needs it), hi and gu on demand.\nimport { registerSurface } from '../registry';\nimport en from './${id}.en';\n\nregisterSurface('${id}', en, { hi: () => import('./${id}.hi'), gu: () => import('./${id}.gu') });\n`,
  );
}

put(
  'meta.ts',
  `${HEADER}// The surfaces of the app and the dictionary namespaces each one reads. Types and constants only: safe to import from a Server Component,
// a client component or a script.
import type { Namespace } from '../messages/types';

export const SURFACES = [${SURFACES.map((s) => `'${s}'`).join(', ')}] as const;
export type Surface = (typeof SURFACES)[number];

/** Namespaces every page needs (the root provider registers them): used by all four big surfaces or by the not-found screens. */
export const BASE_NAMESPACES: readonly Namespace[] = [${BASE.map((n) => `'${n}'`).join(', ')}];

/** Every namespace the code of a surface uses, base ones included. */
export const SURFACE_NAMESPACES: Record<Surface, readonly Namespace[]> = {
${SURFACES.map((s) => `  ${s}: [${surfaceNs[s].map((n) => `'${n}'`).join(', ')}],`).join('\n')}
};
`,
);

put(
  'keys.generated.ts',
  `${HEADER}// The dictionary keys the code of each surface uses (what \`getSurfaceMessages\` returns). Server use only: do not import it from a client component.
import type { Surface } from './meta';

export const SURFACE_KEYS: Record<Surface, readonly string[]> = {
${SURFACES.map((s) => `  ${s}: [\n${[...surfaceUsed[s].keys()].sort().map((k) => `    '${k}',`).join('\n')}\n  ],`).join('\n')}
};
`,
);

const loaderRows = ['base', ...SURFACES].map((id) => `  ${id}: {\n${LOCALES.map((l) => `    ${l}: () => import('./${id}.${l}'),`).join('\n')}\n  },`).join('\n');
put(
  'loaders.ts',
  `${HEADER}// How the server (src/i18n/server.ts) loads the trees of a surface. A surface's own file leaves out the base namespaces; they are in \`base\`.
import type { Tree } from '../catalog';
import type { Locale } from '../types';

export type SurfaceGroup = Record<string, Tree>;

export const SURFACE_GROUPS: Record<'base' | ${SURFACES.map((s) => `'${s}'`).join(' | ')}, Record<Locale, () => Promise<{ default: SurfaceGroup }>>> = {
${loaderRows}
};
`,
);

// ── Checks ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const onDisk = (name) => (fs.existsSync(path.join(OUT, name)) ? fs.readFileSync(path.join(OUT, name), 'utf8').replace(/\r\n/g, '\n') : null);
const stale = [];
for (const [name, text] of files) if (onDisk(name) !== text) stale.push(name);
for (const name of fs.existsSync(OUT) ? fs.readdirSync(OUT) : []) if (!files.has(name)) stale.push(`${name} (no longer generated)`);

// Name the first file that uses a namespace the committed registration of its surface does not carry.
const committedMeta = onDisk('meta.ts') ?? '';
const committedNs = {};
for (const s of SURFACES) committedNs[s] = [...(committedMeta.match(new RegExp(`^  ${s}: \\[([^\\]]*)\\],`, 'm'))?.[1] ?? '').matchAll(/'(\w+)'/g)].map((m) => m[1]);
const committedBase = [...(committedMeta.match(/BASE_NAMESPACES: readonly Namespace\[\] = \[([^\]]*)\]/)?.[1] ?? '').matchAll(/'(\w+)'/g)].map((m) => m[1]);
for (const s of SURFACES) {
  for (const ns of surfaceNs[s]) {
    if (committedNs[s].includes(ns) || committedBase.includes(ns)) continue;
    const first = [...surfaceUsed[s]].find(([k]) => k.startsWith(`${ns}.`));
    problems.push(`namespace "${ns}" is used by surface "${s}" (first in ${first ? rel(first[1]) : '?'}) but src/i18n/surfaces/${s}.ts does not register it`);
  }
}

if (MODE === 'write') {
  fs.mkdirSync(OUT, { recursive: true });
  for (const name of fs.readdirSync(OUT)) if (!files.has(name)) fs.rmSync(path.join(OUT, name));
  for (const [name, text] of files) fs.writeFileSync(path.join(OUT, name), text);
  console.log(`wrote ${files.size} files to ${rel(OUT)}`);
}

if (MODE === 'report' || MODE === 'write') {
  const bytes = (locale, namespaces) => namespaces.reduce((n, ns) => n + Buffer.byteLength(JSON.stringify(trees[locale][ns]), 'utf8'), 0);
  console.log(`\nbase: ${BASE.join(', ')}  (en ${bytes('en', BASE)} B, hi ${bytes('hi', BASE)} B, gu ${bytes('gu', BASE)} B as JSON)`);
  for (const s of SURFACES) {
    console.log(`${s.padEnd(9)} files ${String(surfaceFiles[s].length).padStart(4)}  keys used ${String(surfaceUsed[s].size).padStart(5)}  own namespaces: ${ownNs[s].join(', ')}`);
    console.log(`          en ${bytes('en', ownNs[s])} B  hi ${bytes('hi', ownNs[s])} B  gu ${bytes('gu', ownNs[s])} B as JSON (namespaces); keys-only en ${[...surfaceUsed[s].keys()].reduce((n, k) => n + Buffer.byteLength(flatMap(trees.en[k.split('.')[0]])[k.slice(k.indexOf('.') + 1)] ?? '', 'utf8'), 0)} B`);
  }
}

if (MODE !== 'write' && stale.length) problems.push(`stale generated files: ${stale.join(', ')}`);
if (problems.length) {
  console.error(`i18n check: ${problems.length} problem(s)`);
  for (const p of problems.slice(0, 60)) console.error(`  - ${p}`);
  if (problems.length > 60) console.error(`  ... and ${problems.length - 60} more`);
  if (MODE !== 'write') console.error('Fix the dictionary, or run: node --experimental-strip-types --no-warnings scripts/i18n-surfaces.mjs --write');
  process.exit(MODE === 'write' && problems.every((p) => p.startsWith('namespace "')) ? 0 : 1);
}
if (MODE === 'check') console.log(`i18n check: ok (${NAMESPACES.length} namespaces, ${allKeys.length} keys, ${SURFACES.length} surfaces)`);
