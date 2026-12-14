// A tiny stand-in for the database's guest functions, for tests/e2e/guest-ssr.spec.ts (docs/perf G4/G5). The server-drawn guest menu asks the database from the SERVER
// (src/lib/guest/server-data.ts), which the browser-level request stubs of the older specs (`page.route('**/rest/v1/rpc/guest_*')`) cannot reach. The server uses this
// address instead of the real one only when it is started with GUEST_E2E_STUB=1 and SUPABASE_SERVER_URL=http://127.0.0.1:<port> (playwright.ssr.config.ts), never otherwise.
//
//   node tests/e2e/helpers/stub-supabase.mjs <port>
//   PUT    /__fixture/<slug>   a restaurant: { restaurant, active?, requireToken?, failMenu?, tables?: [{ id, number, active?, token? }], menu, offers }   (replaces the old one;
//                       failMenu makes guest_menu and guest_offers answer 500, the entry still works)
//   GET    /__log              every call so far: [{ fn, args }]
//   DELETE /__log              forget the calls
//   POST   /rest/v1/rpc/guest_entry | guest_menu | guest_offers   answered the way supabase/migrations/20261201120200_guest_rpc.sql answers
import http from 'node:http';

const port = Number(process.argv[2] ?? process.env.SSR_STUB_PORT ?? 3213);
/** @type {Map<string, any>} slug -> fixture */
const bySlug = new Map();
/** @type {Map<string, any>} restaurant id -> fixture */
const byId = new Map();
/** @type {{ fn: string, args: any }[]} */
let log = [];
const json = (res, status, body) => {
  res.writeHead(status, { 'content-type': 'application/json', 'access-control-allow-origin': '*' });
  res.end(JSON.stringify(body));
};
const read = (req) =>
  new Promise((resolve) => {
    let data = '';
    req.on('data', (c) => (data += c));
    req.on('end', () => resolve(data ? JSON.parse(data) : {}));
  });

function guestEntry(args) {
  const f = bySlug.get(String(args.p_slug ?? '').trim().toLowerCase());
  if (!f) return { status: 'not-found' };
  const info = f.restaurant;
  if (f.active === false) return { status: 'inactive', restaurant: info };
  if (args.p_table === null || args.p_table === undefined) return { status: 'ok', restaurant: info, table: null };
  const table = (f.tables ?? []).find((t) => t.number === args.p_table);
  const token = args.p_token ?? '';
  if (!table || table.active === false || (token !== '' && token !== table.token) || (f.requireToken && token === '')) return { status: 'invalid-table', restaurant: info };
  return { status: 'ok', restaurant: info, table: { id: table.id, number: table.number, isParcel: table.number === 0 } };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://x');
  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' });
    return res.end();
  }
  if (url.pathname.startsWith('/__fixture/') && req.method === 'PUT') {
    const slug = decodeURIComponent(url.pathname.slice('/__fixture/'.length));
    const fixture = await read(req);
    bySlug.set(slug, fixture);
    byId.set(fixture.restaurant.id, fixture);
    return json(res, 200, { ok: true });
  }
  if (url.pathname === '/__log') {
    if (req.method === 'DELETE') {
      log = [];
      return json(res, 200, { ok: true });
    }
    return json(res, 200, log);
  }
  const rpc = url.pathname.match(/^\/rest\/v1\/rpc\/(\w+)$/);
  if (rpc && req.method === 'POST') {
    const args = await read(req);
    log.push({ fn: rpc[1], args });
    if (rpc[1] === 'guest_entry') return json(res, 200, guestEntry(args));
    const fixture = byId.get(args.p_restaurant);
    if (fixture?.failMenu && rpc[1] !== 'guest_entry') return json(res, 500, { message: 'the database is down' });
    if (rpc[1] === 'guest_menu') return json(res, 200, fixture?.menu ?? []);
    if (rpc[1] === 'guest_offers') return json(res, 200, fixture?.offers ?? []);
    return json(res, 404, { message: `no function ${rpc[1]}` });
  }
  json(res, 404, { message: 'not found' });
});

server.listen(port, '127.0.0.1', () => console.log(`stub supabase on ${port}`));
