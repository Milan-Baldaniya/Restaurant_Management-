// The art manifest loader of the public website (src/site/art/manifest.ts): pure functions, so the "site always builds" promise is checked without files or a
// browser. A missing, unreadable or damaged manifest must give an empty one (every slot then draws its stand-in), and one bad entry must not take the rest down.
// Slot ids are the lower-cased file stems of the production set (A11_plate_empty.png -> a11_plate_empty, docs/website/assets/prompt-pack-n0.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clipView, emptyManifest, hasClip, hasSlot, loadManifest, parseManifest, plateView } from '../../src/site/art/manifest.ts';

const file = (format, width) => ({ format, width, height: Math.round((width * 16) / 9), file: `a11_plate_empty-${width}.${format}`, bytes: 1000 });
const GOOD = {
  version: 1,
  generatedAt: '2026-12-05T00:00:00.000Z',
  base: '/site/art',
  slots: {
    a11_plate_empty: { id: 'a11_plate_empty', assetId: 'A11', files: [file('webp', 768), file('avif', 480), file('webp', 480), file('avif', 768)], lqip: 'data:image/webp;base64,AAAA' },
    a99_broken: { id: 'a99_broken', files: [{ format: 'gif', width: 1, height: 1, file: 'x.gif' }] },
  },
  clips: { a44_clip_t2: { assetId: 'A44', width: 720, height: 1280, durationSec: 8, files: { mp4: { file: 'clips/a44_clip_t2/a44_clip_t2.mp4' } }, poster: { file: 'clips/a44_clip_t2/poster.webp' } } },
};

test('a missing, unreadable or damaged manifest is an empty one, so the site always builds', () => {
  const missing = () => {
    throw Object.assign(new Error('no such file'), { code: 'ENOENT' });
  };
  assert.deepEqual(loadManifest(missing), emptyManifest());
  for (const text of ['', 'not json', '[]', 'null', '{"version":2}', '{"slots":{}}']) assert.deepEqual(loadManifest(() => text), emptyManifest(), `"${text}"`);
  assert.equal(loadManifest().version, 1, 'the default reader must never throw, whether the file exists yet or not');
});

test('a bad entry is dropped on its own and the rest of the manifest still works', () => {
  const manifest = parseManifest(GOOD);
  assert.deepEqual(Object.keys(manifest.slots), ['a11_plate_empty']);
  assert.deepEqual(Object.keys(manifest.clips), ['a44_clip_t2']);
  assert.equal(manifest.slots.a11_plate_empty.assetId, 'A11');
  assert.equal(plateView(manifest, 'a99_broken'), null);
  assert.equal(plateView(manifest, 'a13_tent_glow'), null, 'a slot that was never ingested has no view (the component draws a stand-in)');
});

test('hasSlot is true only for a slot with a usable entry, and false for an empty manifest', () => {
  const manifest = parseManifest(GOOD);
  assert.equal(hasSlot('a11_plate_empty', manifest), true);
  assert.equal(hasSlot('a13_tent_glow', manifest), false);
  assert.equal(hasSlot('a99_broken', manifest), false);
  assert.equal(hasSlot('a11_plate_empty', emptyManifest()), false);
  assert.equal(hasClip('a44_clip_t2', manifest), true);
  assert.equal(hasClip('a45_clip_p06', manifest), false);
  assert.equal(typeof hasSlot('a11_plate_empty'), 'boolean', 'with no manifest argument it reads the real one and must not throw');
});

test('a plate view lists each format smallest first and falls back to the biggest WebP', () => {
  const view = plateView(parseManifest(GOOD), 'a11_plate_empty');
  assert.equal(view.webp, '/site/art/a11_plate_empty-480.webp 480w, /site/art/a11_plate_empty-768.webp 768w');
  assert.equal(view.avif, '/site/art/a11_plate_empty-480.avif 480w, /site/art/a11_plate_empty-768.avif 768w');
  assert.equal(view.src, '/site/art/a11_plate_empty-768.webp');
  assert.deepEqual([view.width, view.height], [768, 1365]);
  assert.equal(clipView(parseManifest(GOOD), 'a44_clip_t2').mp4, '/site/art/clips/a44_clip_t2/a44_clip_t2.mp4');
});

test('a damaged manifest cannot point a URL outside the art folder or put code into a style', () => {
  const hostile = structuredClone(GOOD);
  hostile.slots.a11_plate_empty.files[0].file = '../../secret.webp';
  hostile.slots.a11_plate_empty.lqip = 'data:image/webp;base64,AAAA");background:url(//evil';
  const view = plateView(parseManifest(hostile), 'a11_plate_empty');
  assert.ok(!view.webp.includes('..'), 'the file with ".." was dropped');
  assert.equal(view.lqip, null);
});
