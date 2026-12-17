// The one-off Christmas full-logo campaign: India-date boundaries and generated PNG health.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import {
  CHRISTMAS_LOGO,
  CHRISTMAS_LOGO_FROM,
  CHRISTMAS_LOGO_UNTIL,
  LOGO,
  getPublicSiteTheme,
  getActiveBrandLogo,
  isChristmasLogoActive,
} from '../../src/lib/seasonal-brand.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

test('the Christmas campaign uses India dates and includes both endpoints', () => {
  assert.equal(CHRISTMAS_LOGO_FROM, '2026-12-17');
  assert.equal(CHRISTMAS_LOGO_UNTIL, '2027-01-10');

  // 2026-12-17 00:00:00 IST.
  assert.equal(isChristmasLogoActive(new Date('2026-12-16T18:29:59.999Z')), false);
  assert.equal(isChristmasLogoActive(new Date('2026-12-16T18:30:00.000Z')), true);
  // 2027-01-10 23:59:59.999 IST, followed by 2027-01-11 00:00:00 IST.
  assert.equal(isChristmasLogoActive(new Date('2027-01-10T18:29:59.999Z')), true);
  assert.equal(isChristmasLogoActive(new Date('2027-01-10T18:30:00.000Z')), false);
});

test('active logo selection returns the seasonal and regular pairs at the boundary', () => {
  assert.equal(getActiveBrandLogo(new Date('2026-12-17T00:00:00.000Z')), CHRISTMAS_LOGO);
  assert.equal(getActiveBrandLogo(new Date('2027-01-11T00:00:00.000Z')), LOGO);
  assert.equal(getPublicSiteTheme(new Date('2026-12-16T18:30:00.000Z')), 'christmas');
  assert.equal(getPublicSiteTheme(new Date('2027-01-10T18:30:00.000Z')), 'regular');
});

test('both Christmas PNGs exist, have alpha, and retain visible artwork', async () => {
  for (const file of [CHRISTMAS_LOGO.file, 'restonu-logo-christmas-dark.png']) {
    const filePath = path.join(ROOT, 'public', 'brand', file);
    const bytes = await readFile(filePath);
    assert.ok(bytes.length > 1000, `${file} is not an empty asset`);
    const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.equal(info.channels, 4, `${file} has no RGBA channel`);
    let hasTransparent = false;
    let hasVisible = false;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] === 0) hasTransparent = true;
      if (data[i] > 0) hasVisible = true;
      if (hasTransparent && hasVisible) break;
    }
    assert.equal(hasTransparent, true, `${file} has no transparent background`);
    assert.equal(hasVisible, true, `${file} has no visible artwork`);
    for (const corner of [3, (info.width - 1) * 4 + 3, (info.height - 1) * info.width * 4 + 3, (info.width * info.height - 1) * 4 + 3]) {
      assert.equal(data[corner], 0, `${file} has a non-transparent corner background`);
    }
  }

  const light = await sharp(path.join(ROOT, 'public/brand/restonu-logo-christmas.png')).ensureAlpha().raw().toBuffer();
  let darkPixels = 0;
  for (let i = 0; i < light.length; i += 4) {
    if (light[i + 3] > 180 && light[i] < 80 && light[i + 1] < 80 && light[i + 2] < 80) darkPixels += 1;
  }
  assert.ok(darkPixels > 1000, 'light Christmas logo has no readable dark wordmark');
});
