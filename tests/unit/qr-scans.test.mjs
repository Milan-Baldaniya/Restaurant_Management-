// The pure parts of the QR scans screen: ranges in India's days, the change against the period before, the scale of a chart, the CSV.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, changeOf, dailyCsv, daysIn, includesToday, isDay, labelStep, presetRange, readRange, scale, todayIst } from '../../src/lib/platform/qr-scans.ts';

// 2026-12-21 22:30 UTC is already 2026-12-22 04:00 in India.
const lateEvening = Date.UTC(2026, 11, 21, 22, 30);
const noon = Date.UTC(2026, 11, 21, 6, 30); // 12:00 in India, the 21st

describe('days in India', () => {
  test('today is the Indian date, not the UTC one', () => {
    assert.equal(todayIst(lateEvening), '2026-12-22');
    assert.equal(todayIst(noon), '2026-12-21');
  });

  test('adding days crosses month and year ends and leap days', () => {
    assert.equal(addDays('2026-12-31', 1), '2027-01-01');
    assert.equal(addDays('2028-03-01', -1), '2028-02-29');
    assert.equal(daysIn('2026-12-15', '2026-12-21'), 7);
    assert.equal(daysIn('2026-12-21', '2026-12-21'), 1);
  });

  test('only real calendar days are days', () => {
    for (const ok of ['2026-12-21', '2028-02-29']) assert.equal(isDay(ok), true, ok);
    for (const bad of ['2026-02-30', '2026-13-01', '21-12-2026', '2026-1-1', '', null, undefined]) assert.equal(isDay(bad), false, String(bad));
  });
});

describe('ranges', () => {
  test('the presets mean the days they say', () => {
    assert.deepEqual(presetRange('today', noon), { from: '2026-12-21', to: '2026-12-21' });
    assert.deepEqual(presetRange('7d', noon), { from: '2026-12-15', to: '2026-12-21' });
    assert.deepEqual(presetRange('30d', noon), { from: '2026-11-22', to: '2026-12-21' });
    assert.deepEqual(presetRange('month', noon), { from: '2026-12-01', to: '2026-12-21' });
    assert.deepEqual(presetRange('today', lateEvening), { from: '2026-12-22', to: '2026-12-22' });
  });

  test('the address picks a preset, or a custom range that is put right', () => {
    assert.deepEqual(readRange({ range: '30d' }, noon), { preset: '30d', from: '2026-11-22', to: '2026-12-21' });
    assert.deepEqual(readRange({ range: 'custom', from: '2026-12-01', to: '2026-12-10' }, noon), { preset: 'custom', from: '2026-12-01', to: '2026-12-10' });
    assert.deepEqual(readRange({ range: 'custom', from: '2026-12-10', to: '2026-12-01' }, noon), { preset: 'custom', from: '2026-12-01', to: '2026-12-10' }, 'put in order');
    assert.deepEqual(readRange({ range: 'custom', from: '2026-12-10', to: '2027-03-01' }, noon), { preset: 'custom', from: '2026-12-10', to: '2026-12-21' }, 'no future days');
    assert.deepEqual(readRange({ range: 'custom', from: '2030-01-01', to: '2030-02-01' }, noon), { preset: 'custom', from: '2026-12-21', to: '2026-12-21' }, 'a range wholly in the future is today');
  });

  test('a custom range is cut to a year, and anything unreadable is the last 7 days', () => {
    const long = readRange({ range: 'custom', from: '2020-01-01', to: '2026-12-21' }, noon);
    assert.equal(daysIn(long.from, long.to), 366);
    assert.equal(long.to, '2026-12-21');
    for (const params of [{}, { range: 'nonsense' }, { range: 'custom' }, { range: 'custom', from: 'x', to: 'y' }]) assert.deepEqual(readRange(params, noon), { preset: '7d', from: '2026-12-15', to: '2026-12-21' });
  });

  test('a range that reaches today is the one worth refreshing', () => {
    assert.equal(includesToday({ to: '2026-12-21' }, noon), true);
    assert.equal(includesToday({ to: '2026-12-20' }, noon), false);
  });
});

describe('change against the period before', () => {
  test('a whole percent, up, down or the same', () => {
    assert.deepEqual(changeOf(150, 100), { percent: 50, direction: 'up' });
    assert.deepEqual(changeOf(60, 100), { percent: -40, direction: 'down' });
    assert.deepEqual(changeOf(100, 100), { percent: 0, direction: 'same' });
  });

  test('nothing before it has nothing to compare with, and says so', () => {
    assert.deepEqual(changeOf(5, 0), { percent: null, direction: 'up' });
    assert.deepEqual(changeOf(0, 0), { percent: null, direction: 'same' });
  });
});

describe('chart scale', () => {
  test('the gridlines fall on round numbers just above the peak', () => {
    for (const [peak, max, step] of [[0, 4, 1], [3, 3, 1], [4, 4, 1], [7, 8, 2], [23, 30, 10], [51, 60, 20], [140, 150, 50], [1000, 1000, 500], [1001, 1500, 500]]) {
      const s = scale(peak);
      assert.deepEqual([s.max, s.step], [max, step], String(peak));
      assert.equal(s.ticks[0], 0);
      assert.equal(s.ticks.at(-1), s.max);
      assert.ok(s.ticks.length <= 6, 'at most five steps');
    }
    assert.deepEqual(scale(7).ticks, [0, 2, 4, 6, 8]);
  });

  test('labels are thinned so they do not touch', () => {
    assert.equal(labelStep(7, 600), 1);
    assert.equal(labelStep(30, 360), 4);
    assert.equal(labelStep(90, 360), 11);
    assert.equal(labelStep(1, 360), 1);
    assert.equal(labelStep(30, 0), 1);
  });
});

describe('the CSV', () => {
  test('a header and one line per day, with a mark for Excel and Windows line ends', () => {
    const csv = dailyCsv([{ date: '2026-12-20', scans: 4, visitors: 3 }, { date: '2026-12-21', scans: 0, visitors: 0 }], ['Date', 'Scans', 'Visitors']);
    assert.equal(csv, '﻿Date,Scans,Visitors\r\n2026-12-20,4,3\r\n2026-12-21,0,0\r\n');
  });

  test('a header with a comma or a quote is quoted', () => {
    assert.equal(dailyCsv([], ['Date, day', 'Scans "all"', 'Visitors']), '﻿"Date, day","Scans ""all""",Visitors\r\n');
  });
});
