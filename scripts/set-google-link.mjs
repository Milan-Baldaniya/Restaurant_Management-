// Sets a restaurant's "Google review link" to Google's own write-a-review page, from whatever the operator has: the Google Maps share link of the business
// (maps.app.goo.gl/...), a long Maps address, a Place ID ("ChIJ..."), or a ready write-review / g.page link.
//   node scripts/set-google-link.mjs <slug> <link or Place ID>
//   node scripts/set-google-link.mjs gitas-fast-food-punagam https://maps.app.goo.gl/aNW713TVACSdqbKq8
// A Maps link names the business ("/maps/place/Gita's+Fast+Food+-+Punagam,Surat/") and carries its feature id (0x...:0x...). The Place ID is that pair as a protobuf
// (two little-endian 64-bit numbers) in base64url, which is how Google builds it. The name is printed so the operator can see it is the right business BEFORE guests are
// sent there (a generic name such as "Patel Dosa" can match another shop). Docs: docs/13-guest-reviews.md.
import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const [slug, input] = process.argv.slice(2);
if (!slug || !input) {
  console.error('usage: node scripts/set-google-link.mjs <restaurant slug> <Google Maps link, Place ID or review link>');
  process.exit(2);
}

const env = {};
for (const file of ['.env', '.env.local']) {
  if (!fs.existsSync(file)) continue;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z_]\w*)=(.*)$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const GOOGLE = /^https:\/\/(www\.google\.com|google\.com|maps\.app\.goo\.gl|goo\.gl|maps\.google\.com|search\.google\.com|g\.page)\//;
const writeReview = (placeId) => `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`;

function placeIdOf(fid) {
  const [hi, lo] = fid.split(':').map((h) => BigInt(h));
  const le = (n) => {
    const b = Buffer.alloc(8);
    b.writeBigUInt64LE(n);
    return b;
  };
  return Buffer.concat([Buffer.from([0x0a, 0x12, 0x09]), le(hi), Buffer.from([0x11]), le(lo)]).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Follows a short link's redirects (Google hosts only) and returns the address it ends on. */
async function resolve(link) {
  let url = link;
  for (let hop = 0; hop < 6; hop++) {
    if (!GOOGLE.test(url)) throw new Error(`stopped at a non-Google address: ${url}`);
    if (/\/maps\/place\//.test(url) && /0x[0-9a-f]+:0x[0-9a-f]+/.test(url)) return url;
    const res = await fetch(url, { redirect: 'manual', headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120 Safari/537.36' } });
    const next = res.headers.get('location');
    if (!next) return url;
    url = new URL(next, url).toString();
  }
  return url;
}

let target;
let business = null;
const text = input.trim();
if (/^(ChIJ|GhIJ|Ei)[A-Za-z0-9_-]{12,}$/.test(text)) {
  target = writeReview(text);
} else if (/^https:\/\/(search\.google\.com\/local\/writereview|g\.page\/r\/)/.test(text)) {
  target = text;
} else {
  const finalUrl = await resolve(text);
  const fid = finalUrl.match(/0x[0-9a-f]+:0x[0-9a-f]+/)?.[0];
  if (!fid) {
    console.error(`Could not find the business in that link (ended on ${finalUrl.slice(0, 120)}). Open the business on Google Maps, tap Share, and use that link.`);
    process.exit(1);
  }
  business = decodeURIComponent(finalUrl.match(/\/maps\/place\/([^/@]+)/)?.[1] ?? '').replace(/\+/g, ' ');
  target = writeReview(placeIdOf(fid));
}

const admin = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const { data: restaurant, error: readError } = await admin.from('restaurants').select('id, name, address_line, google_review_url').eq('slug', slug).maybeSingle();
if (readError || !restaurant) {
  console.error(readError?.message ?? `No restaurant with the slug "${slug}".`);
  process.exit(1);
}
const { error } = await admin.from('restaurants').update({ google_review_url: target }).eq('id', restaurant.id);
if (error) {
  console.error(error.message);
  process.exit(1);
}
console.log(`${restaurant.name} (${slug})`);
if (business) console.log(`  Google's business : ${business}   <- check this is the same business`);
console.log(`  was               : ${restaurant.google_review_url ?? '(none)'}`);
console.log(`  now               : ${target}`);
