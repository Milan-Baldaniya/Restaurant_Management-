#!/usr/bin/env node
// Per-route first-load JavaScript of a production build (gzip level 9), and the chunk list behind it.
//
//   node scripts/perf/bundle.mjs                       report for .next (or NEXT_DIST_DIR)
//   NEXT_DIST_DIR=.next-perf node scripts/perf/bundle.mjs
//   node scripts/perf/bundle.mjs --dist .next-perf --route /r/[slug]/menu      one route, with its biggest chunks
//   node scripts/perf/bundle.mjs --no-write            do not write docs/perf/bundles/<sha>.json
//
// Writes docs/perf/bundles/<sha7>.json: every route (page key, total / shared / own gzip bytes, CSS gzip bytes, file list with sizes), so two
// builds can be compared chunk by chunk. For the treemap of what is INSIDE the chunks use the analyzer: see docs/perf/README.md.
import path from 'node:path';
import { PERF_DIR, ROOT, gitInfo, parseArgs, writeJson } from './lib/env.mjs';
import { distDir, kb, loadBuild, measureRoutes } from './lib/manifest.mjs';

const args = parseArgs();
const dist = distDir(args.dist);
const build = loadBuild(dist);
const { routes } = measureRoutes(build);
const git = gitInfo();

// Git Bash on Windows rewrites an argument like /admin into C:/Program Files/Git/admin; undo that.
const clean = (r) => (r ? `/${String(r).replace(/^[A-Za-z]:\/Program Files\/Git/, '').replace(/^\/+/, '')}` : null);
const only = clean(args.route);

console.log(`First-load JavaScript per route (gzip level 9, KiB) from ${path.relative(ROOT, dist) || dist}, build ${build.buildId}, commit ${git.shortSha}${git.dirty.length ? ' (dirty)' : ''}\n`);
console.log('route'.padEnd(36), 'total'.padStart(8), 'shared'.padStart(8), 'own'.padStart(8), 'css'.padStart(7));
for (const [route, r] of Object.entries(routes).sort((a, b) => b[1].jsGzBytes - a[1].jsGzBytes)) {
  if (only && route !== only) continue;
  console.log(route.padEnd(36), String(kb(r.jsGzBytes)).padStart(8), String(kb(r.sharedGzBytes)).padStart(8), String(kb(r.ownGzBytes)).padStart(8), String(kb(r.cssGzBytes)).padStart(7));
  if (only) for (const f of r.files.slice(0, 12)) console.log(`    ${String(kb(f.gz)).padStart(8)} KiB  ${f.file}`);
}

if (!args['no-write']) {
  const file = path.join(PERF_DIR, 'bundles', `${git.shortSha}.json`);
  writeJson(file, {
    schema: 1,
    createdAt: new Date().toISOString(),
    git: { sha: git.sha, shortSha: git.shortSha, dirty: git.dirty, appChangedSinceBaseline: git.appChangedSinceBaseline },
    dist: path.basename(dist),
    buildId: build.buildId,
    method: 'page entry + layout chain entries + rootMainFiles, JS only, gzip level 9; see scripts/perf/lib/manifest.mjs',
    routes,
  });
  console.log(`\nWrote ${path.relative(ROOT, file)}`);
}
