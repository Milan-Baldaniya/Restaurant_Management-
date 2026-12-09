// The naming rules of a library picture (src/lib/food-library/library-image.ts): the in-app path, the copy in the restaurant's storage folder, and how the guest
// menu tells an illustration from the restaurant's own photo.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { LIBRARY_FOLDER, libraryAppPath, keyOfLibraryPath, hostedLibraryPath, keyOfHostedLibraryUrl, isLibraryImageUrl } = await import('../../src/lib/food-library/library-image.ts');

const HOSTED = 'https://abc.supabase.co/storage/v1/object/public/media/61874022-20d7-4988-905b-53ba269a0f87/library/masala_dosa.webp';

test('an in-app path is the key under /food-library, and only that form is read back', () => {
  assert.equal(libraryAppPath('masala_dosa'), '/food-library/masala_dosa.webp');
  assert.equal(keyOfLibraryPath('/food-library/masala_dosa.webp'), 'masala_dosa');
  assert.equal(keyOfLibraryPath('/food-library/Masala.webp'), null, 'keys are lower case');
  assert.equal(keyOfLibraryPath('/food-library/../secret.webp'), null);
  assert.equal(keyOfLibraryPath('https://x/food-library/masala_dosa.webp'), null);
  assert.equal(keyOfLibraryPath(null), null);
  assert.equal(keyOfLibraryPath(undefined), null);
  assert.equal(keyOfLibraryPath(''), null);
});

test('the stored copy lives in the restaurant folder under library, one file per picture', () => {
  assert.equal(LIBRARY_FOLDER, 'library');
  assert.equal(hostedLibraryPath('rest-1', 'masala_dosa'), 'rest-1/library/masala_dosa.webp');
  assert.equal(hostedLibraryPath('rest-1', 'masala_dosa'), hostedLibraryPath('rest-1', 'masala_dosa'), 'the same picture is the same file');
});

test('the guest menu tells an illustration from an own photo by the library folder', () => {
  assert.equal(keyOfHostedLibraryUrl(HOSTED), 'masala_dosa');
  assert.equal(isLibraryImageUrl(HOSTED), true);
  assert.equal(isLibraryImageUrl(`${HOSTED}?v=2`), true, 'a cache-busting query does not matter');
  // The restaurant's own uploads (a dish photo, a logo) and a missing picture are not illustrations.
  assert.equal(isLibraryImageUrl('https://abc.supabase.co/storage/v1/object/public/media/61874022/dishes/6f1c2a.webp'), false);
  assert.equal(isLibraryImageUrl('https://abc.supabase.co/storage/v1/object/public/media/61874022/logo/6f1c2a.png'), false);
  assert.equal(isLibraryImageUrl('https://x/library/not-a-key.webp'), false, 'a key is letters, digits and underscores');
  assert.equal(isLibraryImageUrl('https://x/library/masala_dosa.png'), false);
  assert.equal(isLibraryImageUrl(null), false);
  assert.equal(isLibraryImageUrl(undefined), false);
  assert.equal(isLibraryImageUrl(''), false);
});

test('a path built by hostedLibraryPath is recognised once it is a public address', () => {
  const url = `https://abc.supabase.co/storage/v1/object/public/media/${hostedLibraryPath('rest-1', 'paneer_tikka')}`;
  assert.equal(keyOfHostedLibraryUrl(url), 'paneer_tikka');
});

test('isLibraryImage accepts the stored copy and the in-app path, and nothing else', async () => {
  const { isLibraryImage } = await import('../../src/lib/food-library/library-image.ts');
  assert.equal(isLibraryImage(HOSTED), true);
  assert.equal(isLibraryImage('/food-library/masala_dosa.webp'), true, 'the demo keeps the in-app path');
  assert.equal(isLibraryImage('https://abc.supabase.co/storage/v1/object/public/media/61874022/dishes/6f1c2a.webp'), false);
  assert.equal(isLibraryImage('/uploads/dosa.webp'), false);
  assert.equal(isLibraryImage(null), false);
});
