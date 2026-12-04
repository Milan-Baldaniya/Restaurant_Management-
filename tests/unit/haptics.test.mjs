// Haptic rules: which events vibrate, how long, and when nothing happens at all. No browser needed.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createHaptics, HAPTIC_PATTERNS, MIN_GAP_MS, TICK_GAP_MS } from '../../src/lib/haptics.ts';

/** An environment where everything is allowed; each test spoils one thing. */
function env(over = {}) {
  const calls = [];
  let stored = null;
  let clock = 1000;
  const base = {
    vibrate: (p) => (calls.push(p), true),
    hasBeenActive: () => true,
    isVisible: () => true,
    coarsePointer: () => true,
    reducedMotion: () => false,
    staticTier: () => false,
    read: () => stored,
    write: (v) => (stored = v),
    now: () => clock,
  };
  return { env: { ...base, ...over }, calls, advance: (ms) => (clock += ms), stored: () => stored };
}

describe('patterns', () => {
  test('every pattern is short: a pulse is at most 50 ms and the whole is at most 200 ms', () => {
    for (const [name, pattern] of Object.entries(HAPTIC_PATTERNS)) {
      assert.ok(pattern.length >= 1 && pattern.length % 2 === 1, `${name} starts and ends on a pulse`);
      for (let i = 0; i < pattern.length; i += 2) assert.ok(pattern[i] <= 50, `${name} pulse ${pattern[i]} ms`);
      assert.ok(pattern.reduce((a, b) => a + b, 0) <= 200, `${name} total`);
    }
  });

  test('a single pulse is sent as a number and a pattern as an array', () => {
    const t = env();
    const h = createHaptics(t.env);
    assert.equal(h.fire('tap'), true);
    t.advance(MIN_GAP_MS);
    assert.equal(h.fire('success'), true);
    assert.deepEqual(t.calls, [20, [20, 50, 30]]);
  });
});

describe('when nothing happens (and nothing is logged)', () => {
  const quiet = (label, over) =>
    test(label, () => {
      const t = env(over);
      const h = createHaptics(t.env);
      assert.equal(h.fire('tap'), false);
      assert.deepEqual(t.calls, []);
    });

  quiet('the browser has no vibrate (Safari on iPhone)', { vibrate: null });
  quiet('a mouse and keyboard device', { coarsePointer: () => false });
  quiet('before the visitor has touched the page (Chrome would log an intervention)', { hasBeenActive: () => false });
  quiet('the page is in the background', { isVisible: () => false });
  quiet('the page chose its static tier', { staticTier: () => true });

  test('the visitor switched it off', () => {
    const t = env();
    const h = createHaptics(t.env);
    h.setEnabled(false);
    assert.equal(h.fire('tap'), false);
    assert.equal(h.enabled(), false);
  });

  test('vibrate throwing or refusing is swallowed', () => {
    const throwing = createHaptics(env({ vibrate: () => { throw new Error('blocked'); } }).env);
    assert.equal(throwing.fire('tap'), false);
    const refusing = createHaptics(env({ vibrate: () => false }).env);
    assert.equal(refusing.fire('tap'), false);
  });
});

describe('defaults and the visitor\'s choice', () => {
  test('on by default for a touch device whose visitor has not asked for less motion', () => {
    assert.equal(createHaptics(env().env).enabled(), true);
  });

  test('off by default when the visitor asked for reduced motion, but a deliberate "on" wins', () => {
    const t = env({ reducedMotion: () => true });
    const h = createHaptics(t.env);
    assert.equal(h.enabled(), false);
    h.setEnabled(true);
    assert.equal(t.stored(), 'on');
    assert.equal(h.enabled(), true);
  });

  test('the toggle is for devices that can vibrate: not available without the API or a touch screen', () => {
    assert.equal(createHaptics(env({ vibrate: null }).env).available(), false);
    assert.equal(createHaptics(env({ coarsePointer: () => false }).env).available(), false);
    assert.equal(createHaptics(env().env).available(), true);
  });
});

describe('pacing', () => {
  test('two haptics closer than 60 ms are one', () => {
    const t = env();
    const h = createHaptics(t.env);
    assert.equal(h.fire('tap'), true);
    t.advance(MIN_GAP_MS - 1);
    assert.equal(h.fire('tap'), false);
    t.advance(1);
    assert.equal(h.fire('tap'), true);
  });

  test('a tick waits 80 ms after the last haptic', () => {
    const t = env();
    const h = createHaptics(t.env);
    assert.equal(h.fire('tick'), true);
    t.advance(TICK_GAP_MS - 1);
    assert.equal(h.fire('tick'), false);
    t.advance(1);
    assert.equal(h.fire('tick'), true);
  });

  test('cancel stops a vibration in progress', () => {
    const t = env();
    createHaptics(t.env).cancel();
    assert.deepEqual(t.calls, [0]);
  });
});
