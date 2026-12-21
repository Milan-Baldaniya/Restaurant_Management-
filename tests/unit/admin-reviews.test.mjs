// The demo's guest reviews (src/lib/services/mock/reviews.ts), run against the REAL mock modules over a fake browser storage: the same rules the database holds
// (a real active table, one review per device, a guest's words locked for the owner) so the demo behaves like the live app.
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
  crypto: globalThis.crypto,
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent() {
    return true;
  },
  setInterval: (...args) => globalThis.setInterval(...args),
  clearInterval: (...args) => globalThis.clearInterval(...args),
};

registerAtAlias();
const { readDb, updateDb } = await import('../../src/lib/services/mock/db.ts');
const { DEMO_RESTAURANT, demoTable } = await import('../../src/lib/services/mock/demo-data.ts');
const { adminReviews, mockGuestReviews } = await import('../../src/lib/services/mock/reviews.ts');

beforeEach(() => store.clear());

const admin = adminReviews.reviews;
const submit = (extra = {}) => mockGuestReviews.submit(DEMO_RESTAURANT, { rating: 5, comment: 'Lovely', name: 'Asha', table: demoTable(3), ...extra });
const draft = (extra = {}) => ({ rating: 4, comment: 'Phoned in', guestName: 'Mr Shah', reviewedAt: new Date().toISOString(), ownerNote: '', ...extra });

test('a fresh demo has starting reviews, newest first, without the device key', async () => {
  const list = await admin.list(DEMO_RESTAURANT);
  assert.ok(list.length >= 5);
  assert.deepEqual(list.map((r) => r.reviewedAt), [...list.map((r) => r.reviewedAt)].sort().reverse());
  assert.ok(list.every((r) => !('guestKey' in r)));
});

test('a guest at a real table can rate and the owner sees it with the table and time', async () => {
  const result = await submit();
  assert.equal(result.ok, true);
  const mine = (await admin.list(DEMO_RESTAURANT)).find((r) => r.id === result.id);
  assert.equal(mine.rating, 5);
  assert.equal(mine.tableNumber, 3);
  assert.equal(mine.source, 'guest');
  assert.equal(mine.googleOpenedAt, null);
});

test('bad ratings, long words and a table that does not exist or is switched off are refused', async () => {
  assert.equal((await submit({ rating: 0 })).reason, 'invalid');
  assert.equal((await submit({ rating: 3.5 })).reason, 'invalid');
  assert.equal((await submit({ comment: 'x'.repeat(501) })).reason, 'invalid');
  assert.equal((await submit({ table: demoTable(999) })).reason, 'unavailable');
  updateDb((db) => void (db.tables.find((t) => t.number === 3).isActive = false));
  assert.equal((await submit()).reason, 'unavailable');
});

test('one device edits its own review within 30 minutes, and is then held to one review per 12 hours', async () => {
  const first = await submit({ rating: 5 });
  const again = await submit({ rating: 2, comment: 'Changed my mind' });
  assert.equal(again.id, first.id);
  const rows = (await admin.list(DEMO_RESTAURANT)).filter((r) => r.id === first.id);
  assert.equal(rows.length, 1);
  assert.deepEqual([rows[0].rating, rows[0].comment], [2, 'Changed my mind']);

  updateDb((db) => void (db.reviews.find((r) => r.id === first.id).reviewedAt = new Date(Date.now() - 60 * 60_000).toISOString()));
  assert.equal((await submit()).reason, 'throttled');
});

test('opening Google is recorded once, and only for the device that wrote the review', async () => {
  const { id } = await submit();
  await mockGuestReviews.markOpenedGoogle(DEMO_RESTAURANT, id);
  const opened = (await admin.list(DEMO_RESTAURANT)).find((r) => r.id === id).googleOpenedAt;
  assert.ok(opened);
  await mockGuestReviews.markOpenedGoogle(DEMO_RESTAURANT, id);
  assert.equal((await admin.list(DEMO_RESTAURANT)).find((r) => r.id === id).googleOpenedAt, opened);

  await mockGuestReviews.markOpenedGoogle(DEMO_RESTAURANT, 'demo-review-2');
  assert.equal((await admin.list(DEMO_RESTAURANT)).find((r) => r.id === 'demo-review-2').googleOpenedAt, null, 'a review written by someone else is not touched');
});

test('the guest saying they posted is their own word: it is recorded only for their own review, and counts as having opened Google', async () => {
  const { id } = await submit();
  assert.equal((await admin.list(DEMO_RESTAURANT)).find((r) => r.id === id).googlePostedAt, null);
  await mockGuestReviews.markPostedGoogle(DEMO_RESTAURANT, id);
  const row = (await admin.list(DEMO_RESTAURANT)).find((r) => r.id === id);
  assert.ok(row.googlePostedAt);
  assert.ok(row.googleOpenedAt);
  await mockGuestReviews.markPostedGoogle(DEMO_RESTAURANT, 'demo-review-2');
  assert.equal((await admin.list(DEMO_RESTAURANT)).find((r) => r.id === 'demo-review-2').googlePostedAt, null, 'a review written by someone else is not touched');
});

test('the owner cannot rewrite what a guest wrote, but can add a note', async () => {
  const { id } = await submit({ rating: 2, comment: 'Too salty' });
  const saved = await admin.save(DEMO_RESTAURANT, draft({ id, rating: 5, comment: 'Great', guestName: 'Someone', ownerNote: 'Called them back' }));
  assert.deepEqual([saved.rating, saved.comment, saved.guestName, saved.ownerNote], [2, 'Too salty', 'Asha', 'Called them back']);
});

test('the owner adds, edits and deletes a manual entry', async () => {
  const added = await admin.save(DEMO_RESTAURANT, draft());
  assert.equal(added.source, 'manual');
  assert.equal(added.tableNumber, null);
  const edited = await admin.save(DEMO_RESTAURANT, draft({ id: added.id, rating: 5, comment: 'Edited', ownerNote: 'regular' }));
  assert.deepEqual([edited.rating, edited.comment, edited.ownerNote], [5, 'Edited', 'regular']);
  await admin.delete(DEMO_RESTAURANT, added.id);
  assert.ok(!(await admin.list(DEMO_RESTAURANT)).some((r) => r.id === added.id));
});

test('the owner\'s entry is checked: stars 1 to 5, length limits, no date in the future', async () => {
  await assert.rejects(() => admin.save(DEMO_RESTAURANT, draft({ rating: 6 })), /rating-invalid/);
  await assert.rejects(() => admin.save(DEMO_RESTAURANT, draft({ comment: 'x'.repeat(501) })), /comment-too-long/);
  await assert.rejects(() => admin.save(DEMO_RESTAURANT, draft({ guestName: 'x'.repeat(61) })), /name-too-long/);
  await assert.rejects(() => admin.save(DEMO_RESTAURANT, draft({ reviewedAt: new Date(Date.now() + 3_600_000).toISOString() })), /date-invalid/);
  await assert.rejects(() => admin.save(DEMO_RESTAURANT, draft({ reviewedAt: 'not a date' })), /date-invalid/);
});

test('an older saved demo gets the starting reviews and the Google link once', () => {
  store.set('rm:v1:demo-db', JSON.stringify({ ...JSON.parse(JSON.stringify(readDb())), version: 4, reviews: undefined }));
  const db = readDb();
  assert.equal(db.version, 5);
  assert.ok(db.reviews.length >= 5);
  assert.match(db.settings.googleReviewUrl, /^https:\/\/search\.google\.com\//);
});
