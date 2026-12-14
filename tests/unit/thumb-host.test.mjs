// The derivative of a library picture (speed program item G3): when the dish editor stores the restaurant's copy of a library picture (src/lib/food-library/host-picture.ts),
// it can also store the picture's 480 px small file next to it. Best effort: nothing about it may fail a save, and "already there" is fine. Without the `thumbs` dependency
// nothing but the copy is stored (tests/unit/library-host.test.mjs proves that part).
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { hostLibraryPicture, libraryThumbAppPath } = await import('../../src/lib/food-library/host-picture.ts');

const RESTAURANT = '61874022-20d7-4988-905b-53ba269a0f87';
const PUBLIC = (path) => `https://abc.supabase.co/storage/v1/object/public/media/${path}`;
const FILE = (size = 8) => new Blob([new Uint8Array(size).fill(7)], { type: 'image/webp' });

function fakes({ file = async () => ({ ok: true, status: 200, blob: async () => FILE() }), upload = async () => ({ error: null }), thumbs = true } = {}) {
  const calls = { fetched: [], uploaded: [] };
  return {
    calls,
    deps: {
      fetchFile: async (path) => {
        calls.fetched.push(path);
        return file(path);
      },
      upload: async (path, blob, options) => {
        calls.uploaded.push({ path, size: blob.size, options });
        return upload(path, blob, options);
      },
      publicUrl: PUBLIC,
      thumbs,
    },
  };
}

test('the small file is read from the app and stored next to the copy, as a plain upload', async () => {
  const { deps, calls } = fakes();
  const url = await hostLibraryPicture(RESTAURANT, 'masala_dosa', deps);
  assert.equal(libraryThumbAppPath('masala_dosa'), '/food-library/masala_dosa.w480.webp');
  assert.deepEqual(calls.fetched, ['/food-library/masala_dosa.webp', '/food-library/masala_dosa.w480.webp']);
  assert.deepEqual(
    calls.uploaded.map((c) => c.path),
    [`${RESTAURANT}/library/masala_dosa.webp`, `${RESTAURANT}/library/masala_dosa.w480.webp`],
    'the copy first, then its small file in the same folder',
  );
  for (const call of calls.uploaded) assert.deepEqual(call.options, { contentType: 'image/webp', cacheControl: '31536000', upsert: false });
  assert.equal(url, PUBLIC(`${RESTAURANT}/library/masala_dosa.webp`), 'the dish still stores the address of the copy, not of the small file');
});

test('a picture with no small file in the app saves as before', async () => {
  const { deps, calls } = fakes({ file: async (path) => (path.includes('.w480.') ? { ok: false, status: 404, blob: async () => FILE() } : { ok: true, status: 200, blob: async () => FILE() }) });
  const url = await hostLibraryPicture(RESTAURANT, 'dhokla', deps);
  assert.equal(calls.uploaded.length, 1, 'only the copy is stored');
  assert.equal(url, PUBLIC(`${RESTAURANT}/library/dhokla.webp`));
});

test('an empty small file is not stored', async () => {
  const { deps, calls } = fakes({ file: async (path) => ({ ok: true, status: 200, blob: async () => FILE(path.includes('.w480.') ? 0 : 8) }) });
  await hostLibraryPicture(RESTAURANT, 'dhokla', deps);
  assert.equal(calls.uploaded.length, 1);
});

test('a refused or failed upload of the small file never fails the save', async () => {
  const refused = fakes({ upload: async (path) => (path.includes('.w480.') ? { error: { message: 'new row violates row-level security policy', statusCode: '403' } } : { error: null }) });
  assert.equal(await hostLibraryPicture(RESTAURANT, 'dhokla', refused.deps), PUBLIC(`${RESTAURANT}/library/dhokla.webp`));
  const dropped = fakes({
    upload: async (path) => {
      if (path.includes('.w480.')) throw new Error('Failed to fetch');
      return { error: null };
    },
  });
  assert.equal(await hostLibraryPicture(RESTAURANT, 'dhokla', dropped.deps), PUBLIC(`${RESTAURANT}/library/dhokla.webp`));
  const unreadable = fakes({
    file: async (path) => {
      if (path.includes('.w480.')) throw new Error('network down');
      return { ok: true, status: 200, blob: async () => FILE() };
    },
  });
  assert.equal(await hostLibraryPicture(RESTAURANT, 'dhokla', unreadable.deps), PUBLIC(`${RESTAURANT}/library/dhokla.webp`));
});

test('the small file of a picture that was already stored is still tried, and "already there" is fine', async () => {
  const there = { error: { message: 'The resource already exists', statusCode: '409' } };
  const { deps, calls } = fakes({ upload: async () => there });
  assert.equal(await hostLibraryPicture(RESTAURANT, 'dhokla', deps), PUBLIC(`${RESTAURANT}/library/dhokla.webp`));
  assert.equal(calls.uploaded.length, 2, 'both were tried; both were already there');
});

test('a refused copy still fails the save and the small file is not tried', async () => {
  const { deps, calls } = fakes({ upload: async () => ({ error: { message: 'new row violates row-level security policy', statusCode: '403' } }) });
  await assert.rejects(hostLibraryPicture(RESTAURANT, 'dhokla', deps), /row-level security/);
  assert.equal(calls.uploaded.length, 1);
  assert.deepEqual(calls.fetched, ['/food-library/dhokla.webp']);
});

test('without the thumbs dependency nothing but the copy is stored', async () => {
  const { deps, calls } = fakes({ thumbs: false });
  await hostLibraryPicture(RESTAURANT, 'dhokla', deps);
  assert.equal(calls.uploaded.length, 1);
  assert.deepEqual(calls.fetched, ['/food-library/dhokla.webp']);
});
