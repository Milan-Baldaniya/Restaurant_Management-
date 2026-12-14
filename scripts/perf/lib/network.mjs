// Records every network request of one page through CDP and boils it down to the DETERMINISTIC counters of the speed program:
// bytes by resource type, request count, JS bytes, and every Supabase call (start, duration, bytes) with the serial depth of the chain.
//
// All times are epoch milliseconds (CDP's wallTime plus the monotonic offset), so they line up with `performance.timeOrigin + performance.now()`
// taken inside the page. "Transfer" bytes are what crossed the (throttled) network: Chrome's encodedDataLength, headers included. Locally
// `next start` compresses with gzip; Vercel uses brotli, so JS bytes measured against PERF_BASE_URL are smaller than against localhost.

const kb = (n) => Math.round((n / 1024) * 100) / 100;

export function watchNetwork(cdp, { supabaseHost } = {}) {
  const requests = [];
  const byId = new Map();
  let inflight = 0;
  let lastActivity = Date.now();
  const touch = () => (lastActivity = Date.now());

  const isSupabase = (url) => {
    try {
      const host = new URL(url).hostname;
      return host.endsWith('.supabase.co') || host.endsWith('.supabase.in') || (supabaseHost && host === supabaseHost);
    } catch {
      return false;
    }
  };

  cdp.on('Network.requestWillBeSent', (e) => {
    if (e.request.url.startsWith('data:') || e.request.url.startsWith('blob:')) return;
    touch();
    if (e.redirectResponse) {
      const previous = byId.get(e.requestId);
      if (previous) {
        previous.status = e.redirectResponse.status;
        previous.endMono = e.timestamp;
        previous.redirectTo = e.request.url;
        inflight = Math.max(0, inflight - 1);
      }
    }
    const r = {
      id: e.requestId,
      url: e.request.url,
      method: e.request.method,
      type: e.type || 'Other',
      startMono: e.timestamp,
      startWall: e.wallTime * 1000,
      initiator: e.initiator?.type,
      decoded: 0,
      encoded: 0,
      status: null,
      fromCache: false,
      endMono: null,
      failed: null,
    };
    byId.set(e.requestId, r);
    requests.push(r);
    inflight++;
  });
  cdp.on('Network.responseReceived', (e) => {
    const r = byId.get(e.requestId);
    if (!r) return;
    touch();
    r.status = e.response.status;
    r.mime = e.response.mimeType;
    r.protocol = e.response.protocol;
    r.fromCache = Boolean(e.response.fromDiskCache || e.response.fromPrefetchCache);
    r.contentEncoding = e.response.headers?.['content-encoding'] ?? e.response.headers?.['Content-Encoding'] ?? null;
    r.cacheControl = e.response.headers?.['cache-control'] ?? null;
    r.serverTiming = e.response.headers?.['server-timing'] ?? null;
    r.vercelId = e.response.headers?.['x-vercel-id'] ?? null;
    r.vercelCache = e.response.headers?.['x-vercel-cache'] ?? null;
  });
  cdp.on('Network.dataReceived', (e) => {
    const r = byId.get(e.requestId);
    if (r) r.decoded += e.dataLength;
    touch();
  });
  cdp.on('Network.loadingFinished', (e) => {
    const r = byId.get(e.requestId);
    if (!r) return;
    touch();
    r.endMono = e.timestamp;
    r.encoded = e.encodedDataLength;
    inflight = Math.max(0, inflight - 1);
  });
  cdp.on('Network.loadingFailed', (e) => {
    const r = byId.get(e.requestId);
    if (!r) return;
    touch();
    r.endMono = e.timestamp;
    r.failed = e.errorText;
    r.canceled = Boolean(e.canceled);
    inflight = Math.max(0, inflight - 1);
  });
  const sockets = [];
  cdp.on('Network.webSocketCreated', (e) => sockets.push({ url: e.url, startedAt: Date.now() }));

  return {
    requests,
    sockets,
    inflight: () => inflight,
    quietForMs: () => (inflight === 0 ? Date.now() - lastActivity : 0),
    summarize: (t0Epoch, usableEpoch) => summarize(requests, sockets, t0Epoch, usableEpoch, isSupabase),
  };
}

const endWall = (r) => (r.endMono == null ? null : r.startWall + (r.endMono - r.startMono) * 1000);

/** The longest chain of calls where each one started after the previous one finished (5 ms of slack for clock rounding). */
export function serialDepth(calls) {
  const sorted = [...calls].filter((c) => c.endMs != null).sort((a, b) => a.startMs - b.startMs);
  const depth = new Array(sorted.length).fill(1);
  let best = 0;
  for (let i = 0; i < sorted.length; i++) {
    for (let j = 0; j < i; j++) if (sorted[j].endMs <= sorted[i].startMs + 5) depth[i] = Math.max(depth[i], depth[j] + 1);
    best = Math.max(best, depth[i]);
  }
  return best;
}

function nameOf(url) {
  try {
    const u = new URL(url);
    const m = u.pathname.match(/\/rest\/v1\/rpc\/([\w-]+)/);
    if (m) return `rpc:${m[1]}`;
    const rest = u.pathname.match(/\/rest\/v1\/([\w-]+)/);
    if (rest) return `rest:${rest[1]}`;
    const auth = u.pathname.match(/\/auth\/v1\/([\w/-]+)/);
    if (auth) return `auth:${auth[1]}`;
    const storage = u.pathname.match(/\/storage\/v1\/(object\/public)?/);
    if (storage) return 'storage';
    if (u.pathname.includes('/realtime/')) return 'realtime';
    return u.pathname;
  } catch {
    return url;
  }
}

function summarize(requests, sockets, t0, usableEpoch, isSupabase) {
  const bytesByType = {};
  const countByType = {};
  let total = 0;
  let cached = 0;
  for (const r of requests) {
    if (r.type === 'Preflight' || r.failed) {
      /* counted below, bytes are tiny */
    }
    bytesByType[r.type] = (bytesByType[r.type] ?? 0) + r.encoded;
    countByType[r.type] = (countByType[r.type] ?? 0) + 1;
    total += r.encoded;
    if (r.fromCache) cached++;
  }
  const scripts = requests.filter((r) => r.type === 'Script');
  const document = requests.find((r) => r.type === 'Document');

  const calls = requests
    .filter((r) => isSupabase(r.url) && !r.url.includes('/storage/v1/object/public/'))
    .map((r) => ({
      name: nameOf(r.url),
      method: r.method,
      type: r.type,
      startMs: Math.round(r.startWall - t0),
      endMs: endWall(r) == null ? null : Math.round(endWall(r) - t0),
      status: r.status,
      encoded: r.encoded,
      decoded: r.decoded,
      failed: r.failed,
    }));
  // A CORS preflight is an OPTIONS request (Chrome labels it type "Other", or "Preflight" in some versions); it is counted apart from the real call.
  const real = calls.filter((c) => c.type !== 'Preflight' && c.method !== 'OPTIONS');
  const usableMs = usableEpoch != null ? usableEpoch - t0 : null;
  const before = usableMs == null ? real : real.filter((c) => c.startMs <= usableMs);
  const rpc = real.filter((c) => c.name.startsWith('rpc:'));
  const byName = {};
  for (const c of real) byName[c.name] = (byName[c.name] ?? 0) + 1;

  return {
    requests: requests.length,
    requestsByType: countByType,
    bytes: { total, ...bytesByType },
    transferKb: kb(total),
    jsTransferBytes: scripts.reduce((n, r) => n + r.encoded, 0),
    jsRequests: scripts.length,
    jsDecodedBytes: scripts.reduce((n, r) => n + r.decoded, 0),
    cachedResponses: cached,
    document: document ? { status: document.status, encoded: document.encoded, cacheControl: document.cacheControl, vercelId: document.vercelId, vercelCache: document.vercelCache, serverTiming: document.serverTiming } : null,
    supabase: {
      requests: real.length,
      preflights: calls.length - real.length,
      beforeUsable: before.length,
      serialDepth: serialDepth(real),
      serialDepthBeforeUsable: serialDepth(before),
      rpcCalls: rpc.length,
      rpcResponseBytes: rpc.reduce((n, c) => n + c.encoded, 0),
      rpcResponseDecodedBytes: rpc.reduce((n, c) => n + c.decoded, 0),
      byName,
      websockets: sockets.length,
      calls,
    },
  };
}
