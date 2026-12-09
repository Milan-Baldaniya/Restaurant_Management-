// The pure parts of the dish drawer (src/components/guest/v2/Drawer*.ts, CONTRACT-F lane F2): which shape fits the window, the addresses and the "is our entry still on top"
// test of its history entry, and its motion timing (from the theme's spring tokens: a rising drawer must never overshoot, reduced motion is instant).
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { DIALOG_FROM, SPLIT_FROM, DIALOG_QUERY, SPLIT_QUERY, drawerLayoutOf } = await import('../../src/components/guest/v2/DrawerLayout.ts');
const { DISH_PARAM, HISTORY_MARK, dishAddress, dishInAddress, entryIsTop, entryState, withoutDish } = await import('../../src/components/guest/v2/DrawerHistory.ts');
const { INSTANT, clampedTiming, drawerTimings } = await import('../../src/components/guest/v2/DrawerMotion.ts');

// ── Layout ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
test('a phone is a drawer, 600 px a centred dialog, 900 px two columns', () => {
  assert.equal(DIALOG_FROM, 600);
  assert.equal(SPLIT_FROM, 900);
  for (const [width, layout] of [
    [320, 'phone'],
    [375, 'phone'],
    [599, 'phone'],
    [600, 'dialog'],
    [768, 'dialog'],
    [899, 'dialog'],
    [900, 'split'],
    [1280, 'split'],
    [1920, 'split'],
  ]) {
    assert.equal(drawerLayoutOf(width), layout, `${width}px`);
  }
});

test('the media queries say the same two widths', () => {
  assert.equal(DIALOG_QUERY, '(min-width:600px)');
  assert.equal(SPLIT_QUERY, '(min-width:900px)');
});

// ── History ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
test('the dish goes onto the address and every other parameter, the path and the hash stay', () => {
  assert.equal(dishAddress('https://www.restonu.in/r/demo/menu?menu=v2&lang=hi#top', 'paneer-tikka'), '/r/demo/menu?menu=v2&lang=hi&dish=paneer-tikka#top');
  assert.equal(dishAddress('/r/demo/menu', 'a1'), '/r/demo/menu?dish=a1');
  assert.equal(dishAddress('/r/demo/menu?menu=v2', 'a1'), '/r/demo/menu?menu=v2&dish=a1');
});

test('an earlier dish in the address is replaced, never doubled', () => {
  assert.equal(dishAddress('/r/demo/menu?dish=old&menu=v2', 'new'), '/r/demo/menu?dish=new&menu=v2');
  const href = dishAddress('/r/demo/menu?dish=old', 'new');
  assert.equal(new URL(href, 'http://x.test').searchParams.getAll(DISH_PARAM).length, 1);
});

test('an id with characters that need escaping survives the round trip', () => {
  const id = 'dal makhani/1&2';
  const href = dishAddress('/r/demo/menu?menu=v2', id);
  assert.equal(dishInAddress(href), id);
  assert.equal(new URL(href, 'http://x.test').searchParams.get('menu'), 'v2');
});

test('the dish is read from an address, and taken off again', () => {
  assert.equal(dishInAddress('/r/demo/menu?menu=v2&dish=gulab-jamun'), 'gulab-jamun');
  assert.equal(dishInAddress('/r/demo/menu?menu=v2'), null);
  assert.equal(withoutDish('/r/demo/menu?menu=v2&dish=gulab-jamun&lang=gu#x'), '/r/demo/menu?menu=v2&lang=gu#x');
  assert.equal(withoutDish('/r/demo/menu?dish=a'), '/r/demo/menu');
  assert.equal(withoutDish('/r/demo/menu?menu=v2'), '/r/demo/menu?menu=v2');
});

test('our entry is the top one only while its state still carries our dish', () => {
  assert.deepEqual(entryState('a1'), { [HISTORY_MARK]: 'a1' });
  assert.equal(entryIsTop(entryState('a1'), 'a1'), true);
  assert.equal(entryIsTop({ ...entryState('a1'), __NA: true }, 'a1'), true, 'the router keeps its own keys next to ours');
  assert.equal(entryIsTop(entryState('a1'), 'b2'), false, 'another dish\'s entry');
  assert.equal(entryIsTop(null, 'a1'), false);
  assert.equal(entryIsTop(undefined, 'a1'), false);
  assert.equal(entryIsTop('a1', 'a1'), false);
  assert.equal(entryIsTop({ __NA: true }, 'a1'), false, 'the menu\'s own entry');
});

// ── Motion ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const EXPRESSIVE = { spatialDefault: { damping: 0.8, stiffness: 380 }, effectsDefault: { damping: 1, stiffness: 1600 } };
const STANDARD = { spatialDefault: { damping: 0.9, stiffness: 700 }, effectsDefault: { damping: 1, stiffness: 1600 } };
const pointsOf = (easing) => easing.replace(/^linear\(/, '').replace(/\)$/, '').split(',').map(Number);

test('a rising drawer starts at 0, ends at exactly 1 and never goes above it, even for a spring that overshoots', () => {
  for (const spring of [EXPRESSIVE.spatialDefault, STANDARD.spatialDefault, { damping: 0.6, stiffness: 800 }, EXPRESSIVE.effectsDefault]) {
    const { durationMs, easing } = clampedTiming(spring);
    const points = pointsOf(easing);
    assert.match(easing, /^linear\(.+\)$/);
    assert.ok(durationMs > 50 && durationMs < 1500, `${durationMs} ms is a believable settling time`);
    assert.equal(points[0], 0);
    assert.equal(points.at(-1), 1);
    assert.ok(Math.max(...points) <= 1, 'no overshoot: the paper would lift off the bottom edge');
    assert.ok(points.every((p) => Number.isFinite(p) && p >= 0));
    assert.equal(points.length, 49);
  }
});

test('the timing is the spring\'s own settling time: a stiffer spring is quicker', () => {
  assert.ok(clampedTiming(STANDARD.spatialDefault).durationMs < clampedTiming(EXPRESSIVE.spatialDefault).durationMs);
  assert.ok(clampedTiming(EXPRESSIVE.effectsDefault).durationMs < clampedTiming(EXPRESSIVE.spatialDefault).durationMs);
});

test('the drawer takes its springs from the theme\'s motion scheme: the drawer rises on the spatial one, leaves and fades on the effects one', () => {
  const theme = { m3: { motionScheme: 'standard', spring: { expressive: EXPRESSIVE, standard: STANDARD } } };
  const timings = drawerTimings(theme, false);
  assert.deepEqual(timings.rise, clampedTiming(STANDARD.spatialDefault));
  assert.deepEqual(timings.leave, clampedTiming(STANDARD.effectsDefault));
  assert.deepEqual(timings.fade, timings.leave);
  assert.deepEqual(drawerTimings({ m3: { spring: { expressive: EXPRESSIVE } } }, false).rise, clampedTiming(EXPRESSIVE.spatialDefault), 'the expressive scheme is the default');
});

test('without a theme the expressive tokens stand in', () => {
  assert.deepEqual(drawerTimings(null, false).rise, clampedTiming(EXPRESSIVE.spatialDefault));
  assert.deepEqual(drawerTimings(undefined, false).leave, clampedTiming(EXPRESSIVE.effectsDefault));
  assert.deepEqual(drawerTimings({}, false).rise, clampedTiming(EXPRESSIVE.spatialDefault));
});

test('reduced motion is one millisecond and linear, for the rise, the leave and the fade', () => {
  assert.deepEqual(INSTANT, { durationMs: 1, easing: 'linear' });
  const theme = { m3: { spring: { expressive: EXPRESSIVE } } };
  assert.deepEqual(drawerTimings(theme, true), { rise: INSTANT, leave: INSTANT, fade: INSTANT });
  assert.deepEqual(drawerTimings(null, true), { rise: INSTANT, leave: INSTANT, fade: INSTANT });
});
