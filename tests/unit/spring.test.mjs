// The public website's spring and jelly maths (src/site/motion/spring.ts): pure functions, so the feel of every tap and press can be checked
// without a browser. A spring that never settles, a wobble that changes the area of a button, or a CSS easing that is not a valid
// `linear()` would each show up as a broken tap on a phone, so they fail here first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { arriveFrames, jellyFrames, springEasing, springValue } from '../../src/site/motion/spring.ts';
import { JELLY_DEFAULTS, arriveOptions, hoverOptions, pressOptions } from '../../src/site/motion/settings.ts';

const peak = (bounce, duration = 0.5) => {
  let top = 0;
  for (let i = 0; i <= 400; i++) top = Math.max(top, springValue((i / 400) * duration * 2, { bounce, duration }));
  return top;
};

test('a spring starts at 0 and is within 1% of rest at its duration, for every bounce', () => {
  for (const bounce of [0, 0.2, 0.35, 0.6, 0.85]) {
    const options = { bounce, duration: 0.5 };
    assert.equal(springValue(0, options), 0);
    assert.ok(Math.abs(springValue(0.5, options) - 1) <= 0.0101, `bounce ${bounce} is not settled at its duration`);
    assert.ok(Math.abs(springValue(1.5, options) - 1) < 0.001, `bounce ${bounce} is still moving long after its duration`);
  }
});

test('no bounce never overshoots, and the overshoot grows with the bounce', () => {
  assert.ok(peak(0) <= 1 + 1e-9, 'a critically damped spring went past 1');
  assert.ok(peak(0.2) > 1.005);
  assert.ok(peak(0.2) < peak(0.4) && peak(0.4) < peak(0.6), 'more bounce must overshoot more');
});

test('the CSS easing is a linear() list that starts at 0 and ends at exactly 1', () => {
  const css = springEasing({ bounce: 0.35, duration: 0.5 });
  const inner = css.match(/^linear\((.+)\)$/)?.[1];
  assert.ok(inner, `not a linear() easing: ${css}`);
  const stops = inner.split(', ').map(Number);
  assert.equal(stops.length, 48);
  assert.equal(stops[0], 0);
  assert.equal(stops[stops.length - 1], 1);
  assert.ok(stops.every(Number.isFinite), 'a stop is not a number');
  assert.ok(Math.max(...stops) > 1, 'a bouncy spring must pass 1');
  assert.ok(css.length < 500, 'the easing should stay small enough to sit in a stylesheet');
});

test('the number of stops is clamped to something a stylesheet can carry', () => {
  assert.equal(springEasing({ bounce: 0.3, duration: 0.5, stops: 2 }).split(', ').length, 8);
  assert.equal(springEasing({ bounce: 0.3, duration: 0.5, stops: 5000 }).split(', ').length, 128);
});

test('jelly keeps the area constant, starts and ends at rest, and dies out', () => {
  const frames = jellyFrames({ amplitude: 0.12, frequency: 3, decay: 6, duration: 0.7 });
  assert.equal(frames.length, 17, 'eight keyframes per wobble: 0.7 s at 3 wobbles a second is 2.1 wobbles');
  assert.equal(frames[0].offset, 0);
  assert.equal(frames[frames.length - 1].offset, 1);
  assert.equal(frames[0].scale, '1 1');
  assert.equal(frames[frames.length - 1].scale, '1 1');
  const swing = frames.map(({ scale }) => {
    const [x, y] = scale.split(' ').map(Number);
    assert.ok(Math.abs(x * y - 1) < 0.002, `area changed at ${scale}`);
    return Math.abs(x - 1);
  });
  assert.ok(Math.max(...swing) <= 0.12 + 1e-3, 'the swing is larger than the amplitude');
  assert.ok(Math.max(...swing) > 0.05, 'the wobble is too weak to see');
  const half = Math.floor(swing.length / 2);
  assert.ok(Math.max(...swing.slice(half)) < Math.max(...swing.slice(0, half)), 'the second half must swing less than the first');
});

test('an amplitude of 0 is a flat wobble, and absurd inputs are clamped', () => {
  assert.ok(jellyFrames({ amplitude: 0, frequency: 3, decay: 6, duration: 0.7 }).every(({ scale }) => scale === '1 1'));
  const wild = jellyFrames({ amplitude: 5, frequency: 3, decay: 0, duration: 0.7, samples: 9999 });
  assert.equal(wild.length, 64);
  // A fast, long wobble still gets enough keyframes per cycle: 1.2 s at 6 wobbles a second is 7.2 cycles.
  assert.equal(jellyFrames({ amplitude: 0.1, frequency: 6, decay: 4, duration: 1.2 }).length, 58);
  assert.ok(wild.every(({ scale }) => Math.abs(Number(scale.split(' ')[0]) - 1) <= 0.4 + 1e-3), 'the amplitude was not clamped to 0.4');
});

test('the defaults are the numbers the owner tuned on his phone and approved', () => {
  assert.deepEqual(pressOptions(JELLY_DEFAULTS), { amplitude: 0.14, frequency: 4, decay: 4, duration: 0.85 });
  assert.equal(JELLY_DEFAULTS.hoverShare, 0.6);
  assert.equal(JELLY_DEFAULTS.arriveRise, 28);
  assert.equal(JELLY_DEFAULTS.arriveDuration, 0.38);
});

test('a hover is a smaller, quicker wobble than a press, and never a lift', () => {
  const press = pressOptions(JELLY_DEFAULTS);
  const hover = hoverOptions(JELLY_DEFAULTS);
  assert.ok(hover.amplitude < press.amplitude && hover.amplitude > 0, 'a hover must wobble, but less than a press');
  assert.ok(hover.duration < press.duration, 'a hover is over sooner');
  // The first swing is a squash (the shape gets wider and shorter) so that the top comes DOWN first, with the bottom held by transform-origin.
  const first = jellyFrames(hover)[1].scale.split(' ').map(Number);
  assert.ok(first[0] > 1 && first[1] < 1, `the first swing is not a squash: ${first}`);
});

test('arriving: hidden and below its place, climbs with an ease-out, lands at rest, then wobbles and settles', () => {
  const options = arriveOptions(JELLY_DEFAULTS);
  const frames = arriveFrames(options);
  assert.equal(frames[0].offset, 0);
  assert.equal(frames[0].opacity, 0);
  assert.equal(frames[0].translate, '0 28px');
  assert.ok(frames[0].easing?.startsWith('cubic-bezier('), 'the rise is eased');
  const landing = options.riseDuration / (options.riseDuration + options.jelly.duration);
  assert.ok(Math.abs(frames[1].offset - landing) < 1e-3, 'the second keyframe is the landing');
  assert.equal(frames[1].translate, '0 0px');
  assert.equal(frames[1].opacity, 1);
  assert.ok(frames.slice(1).every((f) => f.translate === '0 0px' && f.opacity === 1), 'after landing it only wobbles');
  assert.ok(frames.slice(2).every((f) => f.easing === undefined), 'the wobble is sampled linearly');
  assert.equal(frames[frames.length - 1].offset, 1);
  assert.equal(frames[frames.length - 1].scale, '1 1');
  for (let i = 1; i < frames.length; i++) assert.ok(frames[i].offset > frames[i - 1].offset, 'offsets must increase');
  const swing = frames.slice(2).map(({ scale }) => {
    const [x, y] = scale.split(' ').map(Number);
    assert.ok(Math.abs(x * y - 1) < 0.002, `area changed at ${scale}`);
    return Math.abs(x - 1);
  });
  assert.ok(Math.max(...swing) <= JELLY_DEFAULTS.amplitude * 0.6 + 1e-3 && Math.max(...swing) > 0.03, 'the landing wobble is 60% of a press');
});

test('with no rise a card only fades in place', () => {
  const frames = arriveFrames({ ...arriveOptions(JELLY_DEFAULTS), rise: 0 });
  assert.equal(frames[0].translate, '0 0px');
});
