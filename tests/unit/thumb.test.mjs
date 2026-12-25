// The naming rule of the thumbnails (src/lib/media/thumb.ts, speed program item G3): which picture addresses have a smaller file of the same picture next to them, what it is
// called, and that every other address (the in-app library path, another host, a data URL, nothing) answers null so the guest menu uses the picture as it is. Also: the one
// number the library script and the browser code share, the srcset the guest menu hands the browser, and the rule of the stored copy of a library picture.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { DISH_THUMB_WIDTH, LOGO_THUMB_WIDTH, ORIGINAL_WIDTH_HINT, isThumbPath, thumbOf, thumbPathOf, thumbSrcSet, thumbWidthOf, withThumbSuffix } = await import('../../src/lib/media/thumb.ts');

const REST = '61874022-20d7-4988-905b-53ba269a0f87';
const BASE = `https://kmqdezdtwlzwziajcpyg.supabase.co/storage/v1/object/public/media/${REST}`;

test('a dish picture in the restaurant folder gets a 480 px WebP next to it', () => {
  assert.equal(thumbOf(`${BASE}/dishes/0a1b2c3d-1111-4222-8333-444455556666.webp`), `${BASE}/dishes/0a1b2c3d-1111-4222-8333-444455556666.w480.webp`);
  assert.equal(DISH_THUMB_WIDTH, 480);
});

test('a picture in a sub folder keeps the folder (the Raju seed lives in dishes/raju-black-plates)', () => {
  assert.equal(thumbOf(`${BASE}/dishes/raju-black-plates/pav-bhaji.webp`), `${BASE}/dishes/raju-black-plates/pav-bhaji.w480.webp`);
});

test('a copy of a library picture gets one too, a logo gets a 640 px one', () => {
  assert.equal(thumbOf(`${BASE}/library/masala_dosa.webp`), `${BASE}/library/masala_dosa.w480.webp`);
  assert.equal(thumbOf(`${BASE}/logo/3e883424-8eb9-41fb-a567-f0e84d1b2cbb.webp`), `${BASE}/logo/3e883424-8eb9-41fb-a567-f0e84d1b2cbb.w640.webp`);
  assert.equal(LOGO_THUMB_WIDTH, 640);
});

test('whatever format the original has, the small file is WebP; the extension is read in any case', () => {
  assert.equal(thumbOf(`${BASE}/dishes/a.png`), `${BASE}/dishes/a.w480.webp`);
  assert.equal(thumbOf(`${BASE}/dishes/a.jpg`), `${BASE}/dishes/a.w480.webp`);
  assert.equal(thumbOf(`${BASE}/dishes/a.JPEG`), `${BASE}/dishes/a.w480.webp`);
  assert.equal(thumbOf(`${BASE}/dishes/A.WEBP`), `${BASE}/dishes/A.w480.webp`, 'the name keeps its case, the new extension is lower case');
  assert.equal(thumbOf(`${BASE}/dishes/a.gif`), null, 'only the formats the editors store');
  assert.equal(thumbOf(`${BASE}/dishes/a.svg`), null);
  assert.equal(thumbOf(`${BASE}/dishes/a`), null, 'no extension, no derivative');
});

test('a query string or a fragment is carried over to the small file', () => {
  assert.equal(thumbOf(`${BASE}/dishes/a.webp?v=2`), `${BASE}/dishes/a.w480.webp?v=2`);
  assert.equal(thumbOf(`${BASE}/dishes/a.webp?t=1&x=y#top`), `${BASE}/dishes/a.w480.webp?t=1&x=y#top`);
  assert.equal(thumbOf(`${BASE}/dishes/a.webp#frag`), `${BASE}/dishes/a.w480.webp#frag`);
});

test('a small file never gets a small file of its own', () => {
  assert.equal(thumbOf(`${BASE}/dishes/a.w480.webp`), null);
  assert.equal(thumbOf(`${BASE}/dishes/a.w144.webp?v=1`), null);
  assert.equal(thumbOf(`${BASE}/logo/a.W96.WEBP`), null);
  assert.equal(isThumbPath('x/dishes/a.w480.webp'), true);
  assert.equal(isThumbPath('x/dishes/a.webp'), false);
  assert.equal(isThumbPath('x/dishes/a.w480.webp?v=1'), true);
  assert.equal(isThumbPath('x/dishes/a.w4.webp'), false, 'two to four digits is a width');
});

test('every other address answers null: the picture is used as it is', () => {
  for (const url of [
    null,
    undefined,
    '',
    '/food-library/masala_dosa.webp', // the demo restaurant keeps the in-app path
    'data:image/webp;base64,AAAA',
    'https://res.cloudinary.com/demo/image/upload/v1/dosa.webp',
    'https://lh3.googleusercontent.com/abc=w600',
    'https://images.unsplash.com/photo-1.webp',
    `${BASE}/other/a.webp`, // a folder that is not a picture folder
    `${BASE}/a.webp`, // directly under the restaurant folder (the e2e fixtures)
    `https://x.supabase.co/storage/v1/object/public/other-bucket/${REST}/dishes/a.webp`, // another bucket
    `https://x.supabase.co/storage/v1/object/sign/media/${REST}/dishes/a.webp?token=abc`, // a signed address is not a public one
    `https://x.supabase.co/storage/v1/render/image/public/media/${REST}/dishes/a.webp`, // the paid transformation address
    'not a url',
  ]) {
    assert.equal(thumbOf(url), null, String(url));
  }
});

test('an address that would break a srcset (a space or a comma) is left alone', () => {
  assert.equal(thumbOf(`${BASE}/dishes/two words.webp`), null);
  assert.equal(thumbOf(`${BASE}/dishes/a,b.webp`), null);
});

test('thumbPathOf answers for a path inside the bucket, with the width of the derivative', () => {
  assert.deepEqual(thumbPathOf(`${REST}/dishes/a.webp`), { path: `${REST}/dishes/a.w480.webp`, width: 480 });
  assert.deepEqual(thumbPathOf(`${REST}/library/b.png`), { path: `${REST}/library/b.w480.webp`, width: 480 });
  assert.deepEqual(thumbPathOf(`${REST}/logo/c.jpg`), { path: `${REST}/logo/c.w640.webp`, width: 640 });
  assert.deepEqual(thumbPathOf(`${REST}/dishes/raju-black-plates/d.webp`), { path: `${REST}/dishes/raju-black-plates/d.w480.webp`, width: 480 });
  assert.equal(thumbPathOf(`${REST}/e2e-1796126767681.png`), null, 'a file directly under the restaurant folder is not a menu picture');
  assert.equal(thumbPathOf(`${REST}/dishes/a.w480.webp`), null);
  assert.equal(thumbPathOf('dishes/a.webp'), null, 'the restaurant folder comes first');
});

test('withThumbSuffix only touches the extension of the last name', () => {
  assert.equal(withThumbSuffix('a.b/c/name.webp', 480), 'a.b/c/name.w480.webp');
  assert.equal(withThumbSuffix('name', 144), 'name.w144.webp');
  assert.equal(withThumbSuffix('/food-library/masala_dosa.webp', 480), '/food-library/masala_dosa.w480.webp');
});

test('the width of a small file is read from its name', () => {
  assert.equal(thumbWidthOf(`${BASE}/dishes/a.w480.webp`), 480);
  assert.equal(thumbWidthOf(`${BASE}/logo/a.w144.webp?v=1`), 144);
  assert.equal(thumbWidthOf(`${BASE}/dishes/a.webp`), null);
  assert.equal(thumbWidthOf(null), null);
});

test('the srcset offers the small file and the original, by width, so a dense screen takes the original', () => {
  const original = `${BASE}/dishes/a.webp`;
  const thumb = thumbOf(original);
  assert.equal(thumbSrcSet(thumb, original), `${thumb} 480w, ${original} ${ORIGINAL_WIDTH_HINT}w`);
  assert.equal(thumbSrcSet(`${BASE}/logo/a.w144.webp`, `${BASE}/logo/a.webp`), `${BASE}/logo/a.w144.webp 144w, ${BASE}/logo/a.webp ${ORIGINAL_WIDTH_HINT}w`);
  // The original is always declared wider than the small file.
  assert.match(thumbSrcSet('t.w1000.webp', 'o.webp', 1000), /o\.webp 1001w$/);
});

test('the library script writes the same width the browser code asks for', async () => {
  const { OUTPUT, thumbFileName } = await import('../../scripts/library-process.mjs');
  assert.equal(OUTPUT.thumbWidth, DISH_THUMB_WIDTH);
  assert.equal(thumbFileName('masala_dosa'), 'masala_dosa.w480.webp');
  assert.equal(withThumbSuffix('/food-library/masala_dosa.webp', OUTPUT.thumbWidth), `/food-library/${thumbFileName('masala_dosa')}`);
});

test('the logos the company puts in when it onboards a customer (brand/logo.webp) get a 640 px copy too, with their ?v= kept', () => {
  assert.equal(thumbOf(`${BASE}/brand/logo.webp?v=gitas-20261219-r1`), `${BASE}/brand/logo.w640.webp?v=gitas-20261219-r1`);
  assert.deepEqual(thumbPathOf(`${REST}/brand/logo.webp`), { path: `${REST}/brand/logo.w640.webp`, width: 640 });
  assert.equal(thumbOf(`${BASE}/brand/logo.w640.webp`), null, 'a copy never gets a copy');
  assert.equal(thumbOf(`${BASE}/brand/notes.txt`), null);
});
