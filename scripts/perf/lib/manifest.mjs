// Reads a Next production build (.next, or NEXT_DIST_DIR / --dist) and works out what a visitor downloads for each route.
//
// First-load JavaScript of a route = the script files in its page entry of app-build-manifest.json, PLUS the entries of every layout above it
// (the page entry does not repeat a layout's own chunk), PLUS the framework files (build-manifest rootMainFiles); each file gzip-compressed at
// level 9. A real browser loads exactly this set (checked 2026-12-14 against /admin/login and /r/raju/menu: every file of the set was fetched,
// plus link prefetches and the not-found boundary, which are not counted). `next build` prints a smaller "First Load JS" because it leaves the
// layouts' own chunks out; scripts/check-landing-budget.mjs uses this same method.
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { ROOT } from './env.mjs';

export function distDir(arg) {
  return path.resolve(ROOT, arg || process.env.NEXT_DIST_DIR || '.next');
}

export function loadBuild(dist) {
  const read = (name) => {
    const file = path.join(dist, name);
    return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
  };
  const app = read('app-build-manifest.json');
  if (!app) throw new Error(`No build found: ${path.join(dist, 'app-build-manifest.json')} is missing. Run \`npm run build\` first (NEXT_DIST_DIR=${path.basename(dist)} for another folder).`);
  const buildId = fs.existsSync(path.join(dist, 'BUILD_ID')) ? fs.readFileSync(path.join(dist, 'BUILD_ID'), 'utf8').trim() : null;
  return { dist, pages: app.pages ?? {}, rootMainFiles: read('build-manifest.json')?.rootMainFiles ?? [], buildId };
}

/** "/(app)/r/[slug]/menu/page" -> "/r/[slug]/menu" (route groups are part of the file path, not of the URL). */
export const routeOf = (pageKey) => (pageKey.replace(/\/\([^/)]+\)/g, '').replace(/\/page$/, '') || '/');

export function sizer(dist) {
  const cache = new Map();
  return (file) => {
    if (!cache.has(file)) {
      const full = path.join(dist, file);
      if (!fs.existsSync(full)) cache.set(file, { raw: 0, gz: 0 });
      else {
        const buffer = fs.readFileSync(full);
        cache.set(file, { raw: buffer.length, gz: gzipSync(buffer, { level: 9 }).length });
      }
    }
    return cache.get(file);
  };
}

/** The file sets of one page: everything it loads, the part shared by the whole route group, and the part that is its own. */
export function firstLoad(build, pageKey) {
  const folders = pageKey.slice(1).split('/').slice(0, -1);
  const layoutKeys = folders.map((_, i) => `/${folders.slice(0, i + 1).join('/')}/layout`).filter((key) => build.pages[key]);
  const rootLayoutKey = layoutKeys[0] ?? null;
  const shared = new Set([...(rootLayoutKey ? build.pages[rootLayoutKey] : []), ...build.rootMainFiles]);
  const all = new Set(build.pages[pageKey]);
  for (const key of layoutKeys) for (const f of build.pages[key]) all.add(f);
  for (const f of shared) all.add(f);
  return { all, shared, rootLayoutKey, layoutKeys };
}

/** Per-route sizes for every page of the build, in bytes. */
export function measureRoutes(build) {
  const sizeOf = sizer(build.dist);
  const js = (files) => [...files].filter((f) => f.endsWith('.js'));
  const css = (files) => [...files].filter((f) => f.endsWith('.css'));
  const sum = (files, key = 'gz') => files.reduce((n, f) => n + sizeOf(f)[key], 0);
  const routes = {};
  for (const pageKey of Object.keys(build.pages).filter((k) => k.endsWith('/page'))) {
    const { all, shared, rootLayoutKey } = firstLoad(build, pageKey);
    const files = js(all);
    const own = files.filter((f) => !shared.has(f));
    routes[routeOf(pageKey)] = {
      pageKey,
      rootLayout: rootLayoutKey,
      jsGzBytes: sum(files),
      jsRawBytes: sum(files, 'raw'),
      sharedGzBytes: sum(js(shared)),
      ownGzBytes: sum(own),
      cssGzBytes: sum(css(all)),
      files: files.map((f) => ({ file: f, gz: sizeOf(f).gz, raw: sizeOf(f).raw })).sort((a, b) => b.gz - a.gz),
    };
  }
  return { routes, sizeOf };
}

export const kb = (bytes) => Math.round((bytes / 1024) * 10) / 10;
