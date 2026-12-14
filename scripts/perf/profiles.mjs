// Device and network profiles of the speed harness: one stand-in for a Galaxy-A15-class Android phone on Indian mobile data.
//
//   gate     4x CPU slowdown, Slow 4G    the gate every phase is judged on (Lighthouse's own mobile default)
//   floor    6x CPU slowdown, Slow 4G    the page must stay usable on a weaker phone (budgets-india.md, "Floor")
//   typical  4x CPU slowdown, Fast 4G    day-to-day checking, never a gate
//
// WHY THESE NUMBERS. `npm run test:lh` and every Lighthouse number in docs/ use Lighthouse's mobile preset, so the harness uses
// the same device and the same network constants, copied (not retyped) from node_modules/lighthouse/core/config/constants.js
// (`throttling.mobileSlow4G`, `screenEmulationMetrics.mobile`, `userAgents.mobile`). Lighthouse itself applies them in two ways:
//   - "simulate" (its default): it loads the page unthrottled and models what would have happened (Lantern). Fast, but it is a model.
//   - "devtools": it sets CDP `Network.emulateNetworkConditions` with latency = requestLatencyMs, download = downloadThroughputKbps,
//     upload = uploadThroughputKbps and `Emulation.setCPUThrottlingRate`. THIS is what the harness does, in a real browser, so the
//     result is a measurement of one real throttled page load rather than a model. The three network values below are the
//     "devtools-applied" ones (they already include Lighthouse's DEVTOOLS_RTT_ADJUSTMENT_FACTOR 3.75 and
//     DEVTOOLS_THROUGHPUT_ADJUSTMENT_FACTOR 0.9), converted to bytes per second exactly as lighthouse/core/lib/emulation.js does
//     (kbps * 1024 / 8).
// Run `node scripts/perf/profiles.mjs --check` to verify the copied numbers still equal the installed Lighthouse's.
//
// Fast 4G has no Lighthouse constant. 9 Mbps down and 165 ms come from docs / budgets-india.md ("Typical"); the upload (1.5 Mbps) is the
// Chrome DevTools "Fast 4G" value. It is an approximation used only for day-to-day checking.
//
// The CPU multipliers are relative to THIS machine, which is faster than the phone. That is why every sample stores a CPU micro-benchmark
// (lib/bench.mjs) and compare.mjs refuses to compare runs whose benchmark differs by more than 15 percent. The "floor" multiplier is to be
// calibrated against the owner's real phone (docs/perf/REAL-DEVICE.md).
import { pathToFileURL } from 'node:url';

// Copied from lighthouse/core/config/constants.js `throttling.mobileSlow4G`.
const LIGHTHOUSE_SLOW_4G = {
  rttMs: 150,
  throughputKbps: 1638.4,
  requestLatencyMs: 562.5,
  downloadThroughputKbps: 1474.5600000000002,
  uploadThroughputKbps: 675,
  cpuSlowdownMultiplier: 4,
};

// Copied from lighthouse/core/config/constants.js `screenEmulationMetrics.mobile` and `userAgents.mobile` (Moto G Power 2022).
export const DEVICE = {
  viewport: { width: 412, height: 823 },
  deviceScaleFactor: 1.75,
  isMobile: true,
  hasTouch: true,
  userAgent:
    'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Mobile Safari/537.36',
  locale: 'en-IN',
  timezoneId: 'Asia/Kolkata',
};

const toBytesPerSecond = (kbps) => Math.floor((kbps * 1024) / 8);

const SLOW_4G = {
  label: 'Slow 4G (Lighthouse mobileSlow4G, devtools-applied)',
  latency: LIGHTHOUSE_SLOW_4G.requestLatencyMs,
  downloadThroughput: toBytesPerSecond(LIGHTHOUSE_SLOW_4G.downloadThroughputKbps),
  uploadThroughput: toBytesPerSecond(LIGHTHOUSE_SLOW_4G.uploadThroughputKbps),
};

const FAST_4G = {
  label: 'Fast 4G (budgets-india.md: 9 Mbps, 165 ms; approximation)',
  latency: 165,
  downloadThroughput: toBytesPerSecond(9000),
  uploadThroughput: toBytesPerSecond(1500),
};

export const PROFILES = {
  gate: { name: 'gate', cpuRate: LIGHTHOUSE_SLOW_4G.cpuSlowdownMultiplier, network: SLOW_4G },
  floor: { name: 'floor', cpuRate: 6, network: SLOW_4G },
  typical: { name: 'typical', cpuRate: 4, network: FAST_4G },
};

export const PROFILE_NAMES = Object.keys(PROFILES);

/** Applies a profile to a page through CDP. `cacheDisabled` is true for cold runs. Returns the CDP session (keep it for tracing). */
export async function applyProfile(context, page, profile, { cacheDisabled }) {
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: Boolean(cacheDisabled) });
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: profile.network.latency,
    downloadThroughput: profile.network.downloadThroughput,
    uploadThroughput: profile.network.uploadThroughput,
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: profile.cpuRate });
  return cdp;
}

/** Removes the throttling again (setup steps such as signing in run at full speed). */
export async function clearProfile(cdp) {
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  if (process.argv.includes('--check')) {
    const lh = await import('lighthouse/core/config/constants.js');
    const slow = lh.throttling.mobileSlow4G;
    const emu = lh.screenEmulationMetrics.mobile;
    const problems = [];
    for (const key of Object.keys(LIGHTHOUSE_SLOW_4G)) if (slow[key] !== LIGHTHOUSE_SLOW_4G[key]) problems.push(`mobileSlow4G.${key}: copied ${LIGHTHOUSE_SLOW_4G[key]}, Lighthouse has ${slow[key]}`);
    if (emu.width !== DEVICE.viewport.width || emu.height !== DEVICE.viewport.height || emu.deviceScaleFactor !== DEVICE.deviceScaleFactor) problems.push('screen emulation differs');
    if (lh.userAgents.mobile !== DEVICE.userAgent) problems.push('mobile user agent differs');
    if (problems.length) {
      console.error(`Profiles differ from the installed Lighthouse:\n  ${problems.join('\n  ')}`);
      process.exit(1);
    }
    console.log('Profiles match lighthouse/core/config/constants.js (mobileSlow4G, mobile screen emulation, mobile user agent).');
  } else {
    console.log(JSON.stringify({ device: DEVICE, profiles: PROFILES }, null, 2));
  }
}
