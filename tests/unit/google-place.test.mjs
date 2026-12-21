// From a Google Maps address to Google's Place ID and the check that only Google Maps addresses are followed.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { isAllowedMapsHop, isMapsShareLink, placeFromMapsUrl, placeIdFromFid } from '../../src/lib/reviews/google-place.ts';

describe('placeIdFromFid', () => {
  test('gives the Place ID Google documents for its Sydney office', () => {
    // The example in Google's own Place ID documentation, and the feature id of that place.
    // The pair is what that Place ID decodes to (0a 12 09 <8 bytes> 11 <8 bytes>), so this holds the layout to Google's own example.
    assert.equal(placeIdFromFid('0x6b12ae37b47f5b37:0x8eaddfcd1b32ca52'), 'ChIJN1t_tDeuEmsRUsoyG83frY4');
  });

  test('gives the Place ID of Gita\'s Fast Food, the one that opens its review form', () => {
    assert.equal(placeIdFromFid('0x3be04f000b99b96f:0xc3d7e7b33cc67882'), 'ChIJb7mZCwBP4DsRgnjGPLPn18M');
  });

  test('short numbers are padded to eight bytes; anything that is not two 64-bit hex numbers is refused', () => {
    assert.match(placeIdFromFid('0x1:0x2') ?? '', /^ChIJ/);
    for (const bad of ['', '0x1', '0x1:0x2:0x3', '0xZZ:0x1', '0x12345678901234567:0x1']) assert.equal(placeIdFromFid(bad), null, bad);
  });
});

describe('placeFromMapsUrl', () => {
  const resolved =
    "https://www.google.com/maps/place/Gita's+Fast+Food+-+Punagam,Surat/@21.2021587,72.8667713,36a/data=!4m6!3m5!1s0x3be04f000b99b96f:0xc3d7e7b33cc67882!8m2!3d21.2!4d72.8";

  test('reads the business and its name from a resolved Maps address', () => {
    assert.deepEqual(placeFromMapsUrl(resolved), { placeId: 'ChIJb7mZCwBP4DsRgnjGPLPn18M', name: "Gita's Fast Food - Punagam,Surat" });
  });

  test('an address that names no business gives nothing', () => {
    assert.equal(placeFromMapsUrl('https://www.google.com/maps/search/?api=1&query=Patel%20Dosa'), null);
    assert.equal(placeFromMapsUrl('https://maps.app.goo.gl/aNW713TVACSdqbKq8'), null);
  });
});

describe('what the server may follow', () => {
  test('a Share link or the address of a place is sent to be turned into a review link; nothing else is', () => {
    for (const ok of ['https://maps.app.goo.gl/aNW713TVACSdqbKq8', 'https://www.google.com/maps/place/Gita/@21.2,72.8/data=!1s0x1:0x2']) assert.equal(isMapsShareLink(ok), true, ok);
    for (const bad of ['https://evil.example/maps/place/x', 'http://maps.app.goo.gl/abc', 'https://maps.app.goo.gl.evil.example/abc', 'ChIJb7mZCwBP4DsRgnjGPLPn18M', 'https://www.google.com/maps/search/?api=1&query=x']) assert.equal(isMapsShareLink(bad), false, bad);
  });

  test('a redirect may only go on to a Google Maps address (no other host, no plain http, no look-alike)', () => {
    for (const ok of ['https://maps.app.goo.gl/x', 'https://www.google.com/maps/place/x', 'https://goo.gl/maps/x']) assert.equal(isAllowedMapsHop(ok), true, ok);
    for (const bad of ['http://www.google.com/maps/x', 'https://www.google.com.evil.example/maps/x', 'https://evil.example/?u=https://www.google.com/', 'file:///etc/passwd', 'https://169.254.169.254/latest/meta-data']) assert.equal(isAllowedMapsHop(bad), false, bad);
  });
});
