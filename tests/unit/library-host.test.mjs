// What happens to a library picture when a dish is saved. The live copy (src/lib/food-library/host-picture.ts, wired to Supabase by hostImage in
// src/lib/services/supabase/admin.ts) is run here with a fake file reader, a fake storage and a fake address, so the rules are proven without a network: the file is read
// from the app, uploaded once to `<restaurantId>/library/KEY.webp` as a plain (non-upsert) upload, "already there" is a success, any other refusal is explained in the
// person's language, and the address returned is the public https one. The demo adapter, run for real over a fake browser storage, keeps the in-app path.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { registerAtAlias } from './helpers/at-alias.mjs';

const store = new Map();
globalThis.window = {
  localStorage: {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => void store.set(key, String(value)),
    removeItem: (key) => void store.delete(key),
  },
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent() {
    return true;
  },
  setInterval: (...args) => globalThis.setInterval(...args),
  clearInterval: (...args) => globalThis.clearInterval(...args),
};

registerAtAlias();
const { hostLibraryPicture, isAlreadyStored } = await import('../../src/lib/food-library/host-picture.ts');
const { hostedLibraryPath, isLibraryImage, keyOfHostedLibraryUrl, keyOfLibraryPath, libraryAppPath } = await import('../../src/lib/food-library/library-image.ts');
const { saveErrorKey } = await import('../../src/components/admin/catalog/catalog-utils.ts');
const { DEMO_RESTAURANT } = await import('../../src/lib/services/mock/demo-data.ts');
const { adminCatalog } = await import('../../src/lib/services/mock/admin-catalog.ts');
const { mockServices } = await import('../../src/lib/services/mock/index.ts');
const { readDb } = await import('../../src/lib/services/mock/db.ts');

beforeEach(() => store.clear());

const RESTAURANT = '61874022-20d7-4988-905b-53ba269a0f87';
const PUBLIC = (path) => `https://abc.supabase.co/storage/v1/object/public/media/${path}`;
const PICTURE = () => new Blob([new Uint8Array([82, 73, 70, 70, 1, 2, 3, 4])], { type: 'image/webp' });

/** Fakes for the three things the copy touches; `calls` records what was asked of them. */
function fakes({ file = async () => ({ ok: true, status: 200, blob: async () => PICTURE() }), upload = async () => ({ error: null }) } = {}) {
  const calls = { fetched: [], uploaded: [] };
  return {
    calls,
    deps: {
      fetchFile: async (path) => {
        calls.fetched.push(path);
        return file(path);
      },
      upload: async (path, blob, options) => {
        calls.uploaded.push({ path, blob, options });
        return upload(path, blob, options);
      },
      publicUrl: PUBLIC,
    },
  };
}

// ── The live copy ──────────────────────────────────────────────────────────────────────────────────────────────────────────
test('the app file is uploaded once to the restaurant folder and its public https address comes back', async () => {
  const { deps, calls } = fakes();
  const url = await hostLibraryPicture(RESTAURANT, 'masala_dosa', deps);
  assert.deepEqual(calls.fetched, ['/food-library/masala_dosa.webp'], 'the file is read from the app');
  assert.equal(calls.uploaded.length, 1);
  const [{ path, blob, options }] = calls.uploaded;
  assert.equal(path, `${RESTAURANT}/library/masala_dosa.webp`);
  assert.equal(path, hostedLibraryPath(RESTAURANT, 'masala_dosa'));
  assert.equal(blob.size, 8, 'the file itself is what is uploaded');
  assert.deepEqual(options, { contentType: 'image/webp', cacheControl: '31536000', upsert: false }, 'a plain upload with the right type, never an upsert');
  assert.equal(url, PUBLIC(path));
  assert.match(url, /^https:\/\//, 'the database wants https');
  assert.equal(keyOfHostedLibraryUrl(url), 'masala_dosa', 'the guest menu recognises the copy as a library picture');
  assert.equal(isLibraryImage(url), true);
});

test('the same picture for another dish of the same restaurant goes to the same file', async () => {
  const first = fakes();
  const second = fakes();
  const a = await hostLibraryPicture(RESTAURANT, 'dhokla', first.deps);
  const b = await hostLibraryPicture(RESTAURANT, 'dhokla', second.deps);
  assert.equal(first.calls.uploaded[0].path, second.calls.uploaded[0].path);
  assert.equal(a, b);
  const other = fakes();
  await hostLibraryPicture('11111111-2222-4333-8444-555555555555', 'dhokla', other.deps);
  assert.notEqual(other.calls.uploaded[0].path, first.calls.uploaded[0].path, 'another restaurant gets its own copy');
});

test('"it is already there" is a success: the copy exists, which is what was wanted', async () => {
  const duplicates = [
    { message: 'The resource already exists', statusCode: '409', error: 'Duplicate', status: 400 }, // what the storage service answers
    { message: 'x', statusCode: '409' },
    { message: 'x', status: 409 },
    { message: 'x', code: 'ResourceAlreadyExists' },
    { message: 'x', error: 'Duplicate' },
    { message: 'The resource already exists' },
  ];
  for (const error of duplicates) {
    const { deps, calls } = fakes({ upload: async () => ({ error }) });
    assert.equal(await hostLibraryPicture(RESTAURANT, 'masala_dosa', deps), PUBLIC(`${RESTAURANT}/library/masala_dosa.webp`), JSON.stringify(error));
    assert.equal(calls.uploaded.length, 1, 'one try, no second upload');
  }
});

test('isAlreadyStored says yes only for a duplicate', () => {
  assert.equal(isAlreadyStored({ message: 'The resource already exists', statusCode: '409' }), true);
  assert.equal(isAlreadyStored(null), false);
  for (const error of [
    { message: 'new row violates row-level security policy' },
    { message: 'Bucket not found', statusCode: '404' },
    { message: 'The object exceeded the maximum allowed size', statusCode: '413' },
    { message: 'Failed to fetch' },
    { message: 'mime type image/gif is not supported', statusCode: '415' },
    {},
  ]) {
    assert.equal(isAlreadyStored(error), false, JSON.stringify(error));
  }
});

test('any other refusal is thrown as it came and is explained in the person\'s language', async () => {
  const refused = fakes({ upload: async () => ({ error: { message: 'new row violates row-level security policy', statusCode: '403', status: 400 } }) });
  const forbidden = await hostLibraryPicture(RESTAURANT, 'masala_dosa', refused.deps).then(
    () => assert.fail('a refusal must not pass'),
    (error) => error,
  );
  assert.match(forbidden.message, /row-level security/);
  assert.equal(saveErrorKey(forbidden), 'adminCatalog.shared.errForbidden', 'a staff member without rights is told so');

  const offline = fakes({ file: async () => Promise.reject(new TypeError('Failed to fetch')) });
  const network = await hostLibraryPicture(RESTAURANT, 'masala_dosa', offline.deps).then(
    () => assert.fail('offline must not pass'),
    (error) => error,
  );
  assert.equal(saveErrorKey(network), 'adminCatalog.shared.errNetwork');
  assert.equal(offline.calls.uploaded.length, 0, 'nothing is uploaded when the file could not be read');

  const dropped = fakes({ upload: async () => Promise.reject(new TypeError('Failed to fetch')) });
  await assert.rejects(hostLibraryPicture(RESTAURANT, 'masala_dosa', dropped.deps), /Failed to fetch/);
});

test('a picture the app does not have, or an empty file, is never uploaded and never saved as the dish\'s picture', async () => {
  const missing = fakes({ file: async () => ({ ok: false, status: 404, blob: async () => PICTURE() }) });
  const gone = await hostLibraryPicture(RESTAURANT, 'masala_dosa', missing.deps).then(
    () => assert.fail('a missing file must not pass'),
    (error) => error,
  );
  assert.equal(gone.code, 'library-image-missing');
  assert.match(gone.message, /404/);
  assert.equal(missing.calls.uploaded.length, 0);
  assert.equal(saveErrorKey(gone), 'adminCatalog.shared.saveError', 'the generic line, never a raw error');

  const empty = fakes({ file: async () => ({ ok: true, status: 200, blob: async () => new Blob([]) }) });
  await assert.rejects(hostLibraryPicture(RESTAURANT, 'masala_dosa', empty.deps), (error) => error.code === 'library-image-missing');
  assert.equal(empty.calls.uploaded.length, 0);
});

test('the key handed to the copy is the one hostImage reads from the in-app path', () => {
  // hostImage (supabase/admin.ts) copies only what keyOfLibraryPath accepts, so no other string can name a file in the app to upload.
  assert.equal(keyOfLibraryPath(libraryAppPath('masala_dosa')), 'masala_dosa');
  for (const notAPath of ['data:image/webp;base64,AAAA', 'https://x.test/food-library/masala_dosa.webp', '/food-library/../secret.webp', '/food-library/a/b.webp', '/uploads/masala_dosa.webp', '']) {
    assert.equal(keyOfLibraryPath(notAPath), null, notAPath);
  }
});

// ── The demo ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
const blank = (over) => ({ id: '', categoryId: 'cat-starters', name: { en: 'Dosa' }, description: {}, price: 120, options: [], badges: [], imageUrl: null, dietary: 'veg', isAvailable: true, isPopular: false, ...over });

test('the demo keeps a library picture as the in-app path, and the guest menu gets it', async () => {
  const saved = await adminCatalog.menu.saveItem(DEMO_RESTAURANT, blank({ imageUrl: libraryAppPath('masala_dosa') }));
  assert.equal(saved.imageUrl, '/food-library/masala_dosa.webp', 'there is no storage to copy to: the path stays');
  assert.equal(isLibraryImage(saved.imageUrl), true, 'isLibraryImage accepts it, so the guest menu adds its note');
  const stored = readDb().menu.flatMap((category) => category.items).find((dish) => dish.id === saved.id);
  assert.equal(stored.imageUrl, '/food-library/masala_dosa.webp');
  const guest = (await mockServices.menu.getMenu(DEMO_RESTAURANT.id)).flatMap((category) => category.items).find((dish) => dish.id === saved.id);
  assert.equal(guest.imageUrl, '/food-library/masala_dosa.webp');
});

test('in the demo an own photo replaces a library picture, and taking the picture away leaves none', async () => {
  const saved = await adminCatalog.menu.saveItem(DEMO_RESTAURANT, blank({ imageUrl: libraryAppPath('masala_dosa') }));
  const own = 'data:image/webp;base64,UklGRg==';
  const replaced = await adminCatalog.menu.saveItem(DEMO_RESTAURANT, { ...saved, imageUrl: own });
  assert.equal(replaced.imageUrl, own);
  assert.equal(isLibraryImage(replaced.imageUrl), false, 'an own photo is not an illustration');
  const cleared = await adminCatalog.menu.saveItem(DEMO_RESTAURANT, { ...replaced, imageUrl: null });
  assert.equal(cleared.imageUrl, null);
});
