// From a Google Maps link of a business to Google's own write-a-review page for it, so an owner can paste the normal "Share" link of their business and the guest
// lands straight on the review form (a Maps link alone only opens the place). Pure functions: the redirect following is in the route that uses them
// (src/app/api/admin/google-place/route.ts), the same derivation is in scripts/set-google-link.mjs (a plain script cannot import this file without a flag; keep them alike).
//
// A Maps address of a business carries its feature id as "!1s0x3be04f000b99b96f:0xc3d7e7b33cc67882". Google's Place ID is those two 64-bit numbers as a protobuf
// (field 1 and field 2, fixed 64-bit, little-endian) in base64url, "ChIJ..." (the documented example ChIJN1t_tDeuEmsRUsoyG83frY4 is 0x6b12ae37b47f5b37:0x8eaddfcd1b32ca52;
// tests/unit/google-place.test.mjs holds the function to it).

const FID = /0x[0-9a-f]+:0x[0-9a-f]+/i;

/** "0x…:0x…" as a Place ID, or null when it is not two hexadecimal numbers that fit in 64 bits. */
export function placeIdFromFid(fid: string): string | null {
  const parts = fid.split(':').map((p) => p.trim().replace(/^0x/i, ''));
  if (parts.length !== 2 || parts.some((p) => !/^[0-9a-f]{1,16}$/i.test(p))) return null;
  const bytes: number[] = [0x0a, 0x12, 0x09];
  // Each number is eight bytes, the least significant first: its hex digits in pairs, read from the end.
  const little = (hex: string) => (hex.padStart(16, '0').match(/../g) as string[]).reverse().map((pair) => parseInt(pair, 16));
  bytes.push(...little(parts[0]), 0x11, ...little(parts[1]));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** What a resolved Maps address says: the business's Place ID and its name ("Gita's Fast Food - Punagam,Surat"), or null when it names no business. */
export function placeFromMapsUrl(url: string): { placeId: string; name: string | null } | null {
  const fid = url.match(FID)?.[0];
  const placeId = fid ? placeIdFromFid(fid) : null;
  if (!placeId) return null;
  const raw = url.match(/\/maps\/place\/([^/@?]+)/)?.[1];
  let name: string | null = null;
  try {
    name = raw ? decodeURIComponent(raw.replace(/\+/g, ' ')) : null;
  } catch {
    name = raw ?? null;
  }
  return { placeId, name };
}

/** A link worth sending to the server to be turned into a review link: the short Share link, or the address of a place on Google Maps. Never an arbitrary address. */
export const isMapsShareLink = (value: string): boolean => /^https:\/\/(maps\.app\.goo\.gl\/[A-Za-z0-9_-]+|goo\.gl\/maps\/[A-Za-z0-9_-]+|(www\.)?google\.com\/maps\/place\/[^\s]+|maps\.google\.com\/[^\s]+)$/.test(value);

/** Every hop of a redirect chain must stay on a Google Maps address (so the route cannot be used to fetch anything else). */
export const isAllowedMapsHop = (value: string): boolean => /^https:\/\/(maps\.app\.goo\.gl|goo\.gl|www\.google\.com|google\.com|maps\.google\.com)\//.test(value);
