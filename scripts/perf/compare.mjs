#!/usr/bin/env node
// Compares new harness results with the blessed baseline (or any earlier result) and applies the program's rule:
//
//   gain         the new median is OUTSIDE the old min..max range and lower. Anything else is "no measurable gain".
//   REGRESSION   the new median is more than 10 percent worse AND more than 2 MAD worse than the old median.
//
//   node scripts/perf/compare.mjs docs/perf/results/<new>.json                    vs docs/perf/BASELINE.json, same profile
//   node scripts/perf/compare.mjs <new-gate>.json <new-floor>.json                 several profiles at once
//   node scripts/perf/compare.mjs <new>.json --baseline docs/perf/results/<old>.json
//   options: --cells guest-qr,admin   --metrics lcp,usableMs,...   --all-metrics   --force (compare even if the machine benchmark differs)
//
// It REFUSES to compare runs whose CPU micro-benchmark medians differ by more than 15 percent (the machine was not equally fast, so a difference
// proves nothing), unless --force. Counters that cannot vary between runs (bytes, requests, serial Supabase depth) have min = max, so any change
// of them is outside the old range and counts.
import path from 'node:path';
import { BASELINE_FILE } from './report.mjs';
import { judge } from './lib/stats.mjs';
import { parseArgs, readJson } from './lib/env.mjs';

const DEFAULT_METRICS = [
  'usableMs', 'lcp', 'lcpLoadDelay', 'lcpLoadDuration', 'lcpRenderDelay', 'fcp', 'tbtProxy', 'cls',
  'jsTransferBytes', 'transferKb', 'requests', 'supabase.requests', 'supabase.beforeUsable', 'supabase.serialDepthBeforeUsable', 'supabase.serialDepth', 'supabase.rpcResponseBytes',
  'scenario.tapToUiMs', 'scenario.inpScripted', 'scenario.dishOpenMs', 'scenario.typingWorstMs', 'scenario.afterTap.responseBytes', 'scenario.afterTap.supabaseRequests',
  'signInToShellMs', 'signInToOverviewMs', 'supabaseRequests', 'supabaseSerialDepth', 'idle.longTaskMs', 'idle.taskMs', 'idle.scriptMs',
];
const BYTES = /Bytes$|bytes$/;
const fmt = (key, v) => (v == null ? '-' : BYTES.test(key) ? `${(v / 1024).toFixed(1)}K` : /cls$/i.test(key) ? v.toFixed(3) : /Ms$|^lcp|^fcp|^tbt/.test(key) ? (v >= 1000 ? `${(v / 1000).toFixed(2)}s` : `${Math.round(v)}ms`) : String(Math.round(v * 10) / 10));

const args = parseArgs();
const newFiles = args._;
if (!newFiles.length) {
  console.error('usage: compare.mjs <new-results.json...> [--baseline file] [--cells a,b] [--metrics a,b] [--all-metrics] [--force]');
  process.exit(2);
}
const baselineFile = path.resolve(String(args.baseline ?? BASELINE_FILE));
const baseline = readJson(baselineFile);
const wantedCells = args.cells ? String(args.cells).split(',') : null;
const wantedMetrics = args.metrics ? String(args.metrics).split(',') : null;

let regressions = 0;
let refused = 0;
for (const file of newFiles) {
  const current = readJson(path.resolve(file));
  const profileName = current.profile.name;
  const old = baseline.profiles ? baseline.profiles[profileName] : baseline.profile?.name === profileName ? baseline : null;
  if (!old) {
    console.error(`No "${profileName}" profile in ${path.basename(baselineFile)}.`);
    refused++;
    continue;
  }
  const a = old.bench?.median;
  const b = current.bench?.median;
  const drift = a && b ? Math.abs(b - a) / a : null;
  console.log(`\n== ${profileName}: baseline ${old.git?.shortSha ?? '?'} (${old.createdAt?.slice(0, 10)}) vs new ${current.git.shortSha}${current.git.dirty.length ? ' (dirty)' : ''} (${current.createdAt.slice(0, 10)})   benchmark ${a?.toFixed(1)} ms vs ${b?.toFixed(1)} ms${drift != null ? ` (${(drift * 100).toFixed(1)}% apart)` : ''}`);
  if (drift != null && drift > 0.15 && !args.force) {
    console.error(`REFUSED: the CPU benchmark differs by more than 15 percent, so the two runs did not happen on equally fast machines. Re-run when the machine is quiet (or pass --force and read the result with that in mind).`);
    refused++;
    continue;
  }
  console.log('cell / metric'.padEnd(52), 'old median [min..max]'.padEnd(30), 'new median'.padEnd(12), 'change'.padEnd(9), 'verdict');
  for (const [key, cell] of Object.entries(current.cells)) {
    if (wantedCells && !wantedCells.includes(cell.id)) continue;
    const before = old.cells[key];
    if (!before) {
      console.log(`${key}`.padEnd(52), '(not in the baseline)');
      continue;
    }
    const metrics = wantedMetrics ?? (args['all-metrics'] ? Object.keys(cell.summary) : DEFAULT_METRICS);
    for (const metric of metrics) {
      const x = before.summary[metric];
      const y = cell.summary[metric];
      if (!x || !y) continue;
      const verdict = judge(x, y);
      if (verdict === 'REGRESSION') regressions++;
      const change = x.median ? `${(((y.median - x.median) / x.median) * 100).toFixed(0)}%` : '-';
      console.log(`${key} ${metric}`.padEnd(52), `${fmt(metric, x.median)} [${fmt(metric, x.min)}..${fmt(metric, x.max)}]`.padEnd(30), fmt(metric, y.median).padEnd(12), change.padEnd(9), verdict === 'same' ? 'no measurable gain' : verdict);
    }
  }
}
if (refused) process.exit(2);
process.exit(regressions ? 1 : 0);
