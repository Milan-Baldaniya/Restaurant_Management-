#!/usr/bin/env node
// Turns raw samples into the numbers of the program and handles result files.
//
//   node scripts/perf/report.mjs <results.json>                 print one result file as a table
//   node scripts/perf/report.mjs --bless <a.json,b.json,c.json> make these result files the blessed baseline (docs/perf/BASELINE.json).
//                                                               Only this explicit flag ever changes BASELINE.json.
//
// A result file (docs/perf/results/<date>-<sha7>-<profile>.json) holds, per cell (route x cache variant): every sample, and a summary of every
// numeric metric (n, median, p75, min, max, MAD). The program's rule is applied by compare.mjs, not here.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { PERF_DIR, RESULTS_DIR, ensureDir, gitInfo, parseArgs, readJson, todayStamp, writeJson } from './lib/env.mjs';
import { median, spread, summarize } from './lib/stats.mjs';

export const BASELINE_FILE = path.join(PERF_DIR, 'BASELINE.json');
export const PRIMARY_METRICS = ['usableMs', 'lcp'];

/** Flattens the numeric fields of a sample into "a.b.c" keys. Arrays and the raw Supabase call list are not metrics. */
export function flatten(value, prefix = '', out = {}) {
  if (value == null) return out;
  if (typeof value === 'number') {
    if (Number.isFinite(value)) out[prefix] = value;
    return out;
  }
  if (typeof value !== 'object' || Array.isArray(value)) return out;
  for (const [key, inner] of Object.entries(value)) {
    if (key === 'calls' || key === 'raw' || key === 'interactions' || key === 'error') continue;
    flatten(inner, prefix ? `${prefix}.${key}` : key, out);
  }
  return out;
}

export function summarizeCell(samples) {
  const good = samples.filter((s) => s.ok);
  const rows = good.map((s) => flatten(s.metrics));
  const keys = new Set(rows.flatMap((r) => Object.keys(r)));
  const summary = {};
  for (const key of keys) {
    const s = summarize(rows.map((r) => r[key]).filter((v) => v !== undefined));
    if (s) summary[key] = s;
  }
  return { n: good.length, failed: samples.filter((s) => !s.ok && !s.discarded).length, discarded: samples.filter((s) => s.discarded).length, noisy: samples.filter((s) => s.noisy).length, summary, spread: Object.fromEntries(PRIMARY_METRICS.map((m) => [m, spread(rows.map((r) => r[m]))])) };
}

/** `<date>-<sha7>[-dirty]-<profile>[-label].json`, with -2, -3 ... when the name is taken (a re-run never overwrites a result). */
export function resultPath(profile, label, git = gitInfo()) {
  ensureDir(RESULTS_DIR);
  const base = `${todayStamp()}-${git.shortSha}${git.dirty.length ? '-dirty' : ''}-${profile}${label ? `-${label}` : ''}`;
  let name = `${base}.json`;
  for (let n = 2; fs.existsSync(path.join(RESULTS_DIR, name)); n++) name = `${base}-${n}.json`;
  return path.join(RESULTS_DIR, name);
}

const ms = (v) => (v == null ? '-' : v >= 1000 ? `${(v / 1000).toFixed(2)}s` : `${Math.round(v)}ms`);
const kb = (v) => (v == null ? '-' : `${(v / 1024).toFixed(0)}KB`);
const num = (v, d = 0) => (v == null ? '-' : v.toFixed(d));
const pick = (cell, key) => cell.summary?.[key]?.median ?? null;
const range = (cell, key, fmt) => {
  const s = cell.summary?.[key];
  return s ? `${fmt(s.median)} [${fmt(s.min)}..${fmt(s.max)}]` : '-';
};

export const HEADLINE = [
  ['usable', 'usableMs', ms],
  ['LCP', 'lcp', ms],
  ['ttfb', 'lcpTtfb', ms],
  ['ldDelay', 'lcpLoadDelay', ms],
  ['ldDur', 'lcpLoadDuration', ms],
  ['rnDelay', 'lcpRenderDelay', ms],
  ['FCP', 'fcp', ms],
  ['TBTp', 'tbtProxy', ms],
  ['CLS', 'cls', (v) => (v == null ? '-' : v.toFixed(3))],
  ['JS', 'jsTransferBytes', kb],
  ['req', 'requests', (v) => num(v)],
  ['sbDepth', 'supabase.serialDepthBeforeUsable', (v) => num(v)],
  ['sbReq', 'supabase.beforeUsable', (v) => num(v)],
];

export function printResult(result) {
  console.log(`\n${result.profile.name} profile  ${result.git.shortSha}${result.git.dirty.length ? ' (dirty)' : ''}  ${result.createdAt}  target ${result.target.baseUrl}  bench ${result.bench?.median ?? '?'} ms`);
  const head = ['cell'.padEnd(26), 'cache', 'n', ...HEADLINE.map(([label]) => label.padStart(8))];
  console.log(head.join('  '));
  for (const cell of Object.values(result.cells)) {
    const line = [cell.id.padEnd(26), cell.cache.padEnd(5), String(cell.n).padStart(1), ...HEADLINE.map(([, key, fmt]) => fmt(pick(cell, key)).padStart(8))];
    console.log(line.join('  '));
  }
}

export function printRanges(result, keys = ['usableMs', 'lcp', 'tbtProxy', 'jsTransferBytes']) {
  for (const cell of Object.values(result.cells)) {
    console.log(`${cell.id} ${cell.cache}: ${keys.map((k) => `${k} ${range(cell, k, k.endsWith('Bytes') ? kb : ms)}`).join('   ')}`);
  }
}

export function benchOf(samples) {
  const values = samples.filter((s) => s.ok && s.benchMs != null).map((s) => s.benchMs);
  return { median: median(values), min: values.length ? Math.min(...values) : null, max: values.length ? Math.max(...values) : null, n: values.length };
}

function bless(files) {
  const profiles = {};
  let git;
  for (const file of files) {
    const result = readJson(path.resolve(file));
    profiles[result.profile.name] = {
      ...result,
      source: path.relative(process.cwd(), path.resolve(file)).split(path.sep).join('/'),
      // The blessed copy keeps every sample's numbers, and the descriptive detail (LCP element, Supabase call list) of the first sample only.
      cells: Object.fromEntries(Object.entries(result.cells).map(([key, cell]) => [key, { ...cell, info: cell.samples[0]?.info, samples: cell.samples.map(({ ok, benchMs, metrics }) => ({ ok, benchMs, metrics })) }])),
    };
    git = git ?? result.git;
  }
  const out = { schema: 1, blessedAt: new Date().toISOString(), git, rule: 'A change counts as faster only if its new median is outside the old min..max range (compare.mjs).', profiles };
  writeJson(BASELINE_FILE, out);
  console.log(`BASELINE.json written from ${files.length} result file(s): ${Object.keys(profiles).join(', ')}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = parseArgs();
  if (args.bless) bless(String(args.bless).split(',').map((f) => f.trim()).filter(Boolean));
  else if (args._.length) for (const file of args._) {
    const result = readJson(path.resolve(file));
    printResult(result);
    if (args.ranges) printRanges(result);
  } else console.log('usage: report.mjs <results.json> [--ranges]   |   report.mjs --bless a.json,b.json,c.json');
}
