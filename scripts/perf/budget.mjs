#!/usr/bin/env node
// Bundle budget: exits 1 when any route's first-load JavaScript (gzip, KiB) is over its budget in docs/perf/budgets.json.
//
//   node scripts/perf/budget.mjs                       check .next (or NEXT_DIST_DIR / --dist)
//   PERF_BUDGET=warn node scripts/perf/budget.mjs      report only, exit 0 (the escape hatch; CI starts in this mode)
//   node scripts/perf/budget.mjs --init                (re)write budgets.json: budget = current size minus 5 percent, per route. Explicit flag only.
//   node scripts/perf/budget.mjs --ratchet             lock in gains: where a route is now below its budget, lower the budget to current + 1 percent
//
// budgets.json keeps `baselineKb` (the size at the perf-baseline commit, never changed by --ratchet) next to `budgetKb` (the limit). The budgets start
// 5 percent BELOW today's sizes on purpose: they are the first target of the speed program, so today's build is over them and `PERF_BUDGET=warn`
// is how it passes until the diet lands. Routes not listed in budgets.json (new pages) are reported but not enforced.
import fs from 'node:fs';
import path from 'node:path';
import { PERF_DIR, ROOT, gitInfo, parseArgs, readJson, writeJson } from './lib/env.mjs';
import { distDir, kb, loadBuild, measureRoutes } from './lib/manifest.mjs';

const BUDGETS = path.join(PERF_DIR, 'budgets.json');
const args = parseArgs();
const build = loadBuild(distDir(args.dist));
const { routes } = measureRoutes(build);
const current = Object.fromEntries(Object.entries(routes).map(([route, r]) => [route, kb(r.jsGzBytes)]));

if (args.init) {
  const git = gitInfo();
  const out = {
    schema: 1,
    unit: 'KiB, gzip level 9, first-load JavaScript (page entry + layout chain + framework)',
    createdAt: new Date().toISOString(),
    baselineCommit: git.shortSha,
    rule: 'budgetKb = baselineKb x 0.95 at creation; --ratchet only ever lowers it',
    routes: Object.fromEntries(Object.entries(current).sort(([a], [b]) => a.localeCompare(b)).map(([route, size]) => [route, { baselineKb: size, budgetKb: Math.round(size * 0.95 * 10) / 10 }])),
  };
  writeJson(BUDGETS, out);
  console.log(`Wrote ${path.relative(ROOT, BUDGETS)} for ${Object.keys(out.routes).length} routes.`);
  process.exit(0);
}

if (!fs.existsSync(BUDGETS)) {
  console.error('docs/perf/budgets.json does not exist: run `node scripts/perf/budget.mjs --init` on the baseline build first.');
  process.exit(2);
}
const budgets = readJson(BUDGETS);
let over = 0;
let lowered = 0;
console.log(`First-load JS vs budget (KiB gzip), build ${build.buildId}\n`);
console.log('route'.padEnd(36), 'baseline'.padStart(9), 'budget'.padStart(8), 'now'.padStart(8), 'vs budget'.padStart(10), '  status');
for (const [route, now] of Object.entries(current).sort(([a], [b]) => a.localeCompare(b))) {
  const entry = budgets.routes[route];
  if (!entry) {
    console.log(route.padEnd(36), '-'.padStart(9), '-'.padStart(8), String(now).padStart(8), '-'.padStart(10), '  not budgeted');
    continue;
  }
  const diff = Math.round((now - entry.budgetKb) * 10) / 10;
  const isOver = now > entry.budgetKb;
  if (isOver) over++;
  if (args.ratchet && now < entry.budgetKb) {
    entry.budgetKb = Math.round(now * 1.01 * 10) / 10;
    lowered++;
  }
  console.log(route.padEnd(36), String(entry.baselineKb).padStart(9), String(entry.budgetKb).padStart(8), String(now).padStart(8), `${diff > 0 ? '+' : ''}${diff}`.padStart(10), isOver ? '  OVER' : '  ok');
}
if (args.ratchet) {
  writeJson(BUDGETS, budgets);
  console.log(`\nRatcheted ${lowered} budget(s) down.`);
}
for (const route of Object.keys(budgets.routes)) if (!(route in current)) console.log(`note: budgeted route ${route} is not in this build`);

if (over > 0) {
  const warn = process.env.PERF_BUDGET === 'warn';
  console.error(`\n${over} route(s) over budget${warn ? ' (PERF_BUDGET=warn: not failing)' : ''}.`);
  process.exit(warn ? 0 : 1);
}
console.log('\nAll budgeted routes are within budget.');
