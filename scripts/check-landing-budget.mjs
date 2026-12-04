// How much JavaScript does a page of the production build make a visitor download?
//
// Reads the build in .next (run `npm run build` first) and adds up, gzip-compressed, the script files Next lists for a route: the
// shared root layout (every page pays for it) and the route's own page code. It is the number the home page's budget is held to
// (docs/09-website.md, "Performance"): the shared layout is most of it today, which is why the page's own code has its own limit.
//
//   node scripts/check-landing-budget.mjs                       report for "/"
//   node scripts/check-landing-budget.mjs --route=/admin        another route
//   node scripts/check-landing-budget.mjs --max-total-kb=250    exit 1 when the whole first load is over 250 KB gzip
//   node scripts/check-landing-budget.mjs --max-own-kb=90       exit 1 when the route's own code is over 90 KB gzip
import { existsSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

const arg = (name, fallback) => {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
};

// Git Bash on Windows rewrites an argument like --route=/kitchen into C:/Program Files/Git/kitchen; undo that, and accept "kitchen" too.
const route = '/' + arg('route', '/').replace(/^[A-Za-z]:\/Program Files\/Git/, '').replace(/^\/+/, '');
const maxTotal = Number(arg('max-total-kb', '')) || null;
const maxOwn = Number(arg('max-own-kb', '')) || null;
const dist = arg('dist', '.next');

const manifestPath = join(dist, 'app-build-manifest.json');
if (!existsSync(manifestPath)) {
  console.error(`No build found (${manifestPath} is missing). Run \`npm run build\` first.`);
  process.exit(2);
}

const pages = JSON.parse(readFileSync(manifestPath, 'utf8')).pages ?? {};
const wanted = route === '/' ? '/page' : `${route.replace(/\/$/, '')}/page`;
// A route group like (site) is part of the file path and not of the URL: "/(site)/page" is the page of "/".
const pageKey = Object.keys(pages).find((key) => key.replace(/\/\([^/)]+\)/g, '') === wanted);
if (!pageKey || !pages[pageKey]) {
  console.error(`Route ${route} is not in the build (looked for "${pageKey}"). Known: ${Object.keys(pages).filter((k) => k.endsWith('/page')).slice(0, 12).join(', ')} ...`);
  process.exit(2);
}

const buildManifest = existsSync(join(dist, 'build-manifest.json')) ? JSON.parse(readFileSync(join(dist, 'build-manifest.json'), 'utf8')) : {};
const gz = new Map();
const sizeOf = (file) => {
  if (!file.endsWith('.js')) return 0;
  if (!gz.has(file)) {
    const path = join(dist, file);
    gz.set(file, existsSync(path) ? gzipSync(readFileSync(path), { level: 9 }).length : 0);
  }
  return gz.get(file);
};

// What every page of the app loads: the root layout's chunks plus the framework files. The polyfills are `nomodule` (only very old
// browsers fetch them), so they are not counted.
const shared = new Set([...(pages['/layout'] ?? []), ...(buildManifest.rootMainFiles ?? [])]);
const all = new Set(pages[pageKey]);
for (const f of shared) all.add(f);
const own = [...all].filter((f) => !shared.has(f));

const kb = (bytes) => (bytes / 1024).toFixed(1);
const sum = (files) => [...files].reduce((n, f) => n + sizeOf(f), 0);
const totalBytes = sum(all);
const ownBytes = sum(own);

console.log(`First-load JavaScript of "${route}" (gzip, from ${dist}):`);
console.log(`  shared layout + framework   ${kb(sum(shared)).padStart(8)} KB   (${shared.size} files)`);
console.log(`  this route's own code       ${kb(ownBytes).padStart(8)} KB   (${own.length} files)`);
console.log(`  total                       ${kb(totalBytes).padStart(8)} KB`);
const biggest = [...all].map((f) => [f, sizeOf(f)]).sort((a, b) => b[1] - a[1]).slice(0, 6);
console.log('  largest files:');
for (const [f, n] of biggest) console.log(`    ${kb(n).padStart(8)} KB  ${f}`);

let failed = false;
if (maxTotal !== null && totalBytes / 1024 > maxTotal) {
  console.error(`OVER BUDGET: total ${kb(totalBytes)} KB > ${maxTotal} KB`);
  failed = true;
}
if (maxOwn !== null && ownBytes / 1024 > maxOwn) {
  console.error(`OVER BUDGET: the route's own code ${kb(ownBytes)} KB > ${maxOwn} KB`);
  failed = true;
}
process.exit(failed ? 1 : 0);
