// The cream ground and the deep colours of the new guest menu (src/design-system/theme/hct.ts `generateExtraTones`, src/components/guest/v2/menu-theme.ts): for every
// kind of seed the text on the deep parts and the accent on the ground read at 4.5 : 1, the cream is the reference's cream, the deep keeps the brand's hue, and the
// pattern is built from the derived colour (never a literal).
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { generateExtraTones } = await import('../../src/design-system/theme/hct.ts');
const { menuThemeVars, jaaliSvg, jaaliUrl } = await import('../../src/components/guest/v2/menu-theme.ts');
const { Hct, argbFromHex } = await import('@material/material-color-utilities');

const SEEDS = { orange: '#F7761A', blue: '#4470E3', green: '#1B7F3B', yellow: '#F2C300', pale: '#FFE9B0', red: '#D32F2F', pink: '#E91E63', black: '#000000', purple: '#6750A4' };

const luminance = (hex) => {
  const channel = (i) => {
    const v = parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2);
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const hct = (hex) => Hct.fromInt(argbFromHex(hex));

test('the text on the deep parts and the accent on the ground read at 4.5 to 1, for every kind of seed, in both modes', () => {
  for (const [name, seed] of Object.entries(SEEDS)) {
    for (const dark of [false, true]) {
      const t = generateExtraTones({ brandPrimaryHex: seed, dark });
      const where = `${name} ${dark ? 'dark' : 'light'}`;
      assert.ok(contrast(t.onDeep, t.deep) >= 4.5, `${where}: on-deep ${contrast(t.onDeep, t.deep).toFixed(2)}`);
      assert.ok(contrast(t.onDeepMuted, t.deep) >= 4.5, `${where}: on-deep-muted ${contrast(t.onDeepMuted, t.deep).toFixed(2)}`);
      assert.ok(contrast(t.onDeep, t.deepRaised) >= 4.5, `${where}: on-deep on deep-raised ${contrast(t.onDeep, t.deepRaised).toFixed(2)}`);
      assert.ok(contrast(t.accent, t.ground) >= 4.5, `${where}: accent ${contrast(t.accent, t.ground).toFixed(2)}`);
      assert.ok(contrast(t.accent, t.groundRaised) >= 3, `${where}: accent on the raised ground ${contrast(t.accent, t.groundRaised).toFixed(2)}`);
      assert.ok(contrast(t.ink, t.ground) >= 4.5, `${where}: ink ${contrast(t.ink, t.ground).toFixed(2)}`);
      assert.ok(contrast(t.ink, t.groundRaised) >= 4.5, `${where}: ink on the raised ground ${contrast(t.ink, t.groundRaised).toFixed(2)}`);
      assert.ok(contrast(t.inkMuted, t.ground) >= 4.5, `${where}: ink-muted ${contrast(t.inkMuted, t.ground).toFixed(2)}`);
      assert.ok(contrast(t.inkMuted, t.groundRaised) >= 4.5, `${where}: ink-muted on the raised ground ${contrast(t.inkMuted, t.groundRaised).toFixed(2)}`);
      for (const [key, value] of Object.entries(t)) assert.match(value, /^#[0-9a-f]{6}$/, `${where}: ${key}`);
    }
  }
});

test("in light mode the ground is the reference's cream, the same for every restaurant; in dark mode it is a dark surface of the brand hue", () => {
  const orange = generateExtraTones({ brandPrimaryHex: SEEDS.orange });
  assert.equal(orange.ground, '#efe8d7', 'the reference measures #EEE7D7: hue 99, chroma 7, tone 92');
  for (const seed of Object.values(SEEDS)) assert.equal(generateExtraTones({ brandPrimaryHex: seed }).ground, orange.ground);
  for (const seed of Object.values(SEEDS)) assert.ok(hct(generateExtraTones({ brandPrimaryHex: seed, dark: true }).ground).tone < 14, 'dark ground');
  assert.ok(hct(orange.ground).tone > 90);
});

test("a restaurant on the default colour (the Restonu orange) gets the reference's navy and red; the cream is the same", () => {
  const t = generateExtraTones({ brandPrimaryHex: SEEDS.orange });
  const deep = hct(t.deep);
  assert.ok(deep.hue > 255 && deep.hue < 280, `navy hue ${deep.hue}`);
  assert.ok(Math.abs(deep.tone - 30) < 4, `navy tone ${deep.tone}`);
  assert.ok(deep.chroma > 30, 'a navy, not a grey');
  const accent = hct(t.accent);
  assert.ok(accent.hue > 15 && accent.hue < 40, `the accent is red: hue ${accent.hue}`);
  assert.ok(accent.chroma > 40, 'a clear red');
  assert.equal(t.ground, '#efe8d7');
  // The dark ground is tinted by the same navy.
  assert.ok(hct(generateExtraTones({ brandPrimaryHex: SEEDS.orange, dark: true }).ground).hue > 255);
});

test("the deep colour is the brand's hue at a deep tone: an orange of the restaurant's own gives brick-brown, blue gives the reference's navy", () => {
  const orange = hct(generateExtraTones({ brandPrimaryHex: '#E65100' }).deep);
  const blue = hct(generateExtraTones({ brandPrimaryHex: SEEDS.blue }).deep);
  assert.ok(orange.hue > 30 && orange.hue < 55, `orange hue ${orange.hue}`);
  assert.ok(orange.tone > 24 && orange.tone < 34, `orange tone ${orange.tone}`);
  assert.ok(blue.hue > 255 && blue.hue < 280, `blue hue ${blue.hue}`);
  assert.ok(blue.chroma > 24, 'a blue deep is blue, not grey');
  // The reference's navy is hue 267, chroma 38, tone 32.
  assert.ok(Math.abs(blue.tone - 32) < 5);
  // A black seed has no hue: its deep and its accent are neutral greys.
  const black = generateExtraTones({ brandPrimaryHex: SEEDS.black });
  assert.ok(hct(black.deep).chroma < 4);
  assert.ok(hct(black.accent).chroma < 4);
});

test('the pattern colour is the deep colour a little lighter, so the lines are felt and not seen', () => {
  for (const seed of Object.values(SEEDS)) {
    const t = generateExtraTones({ brandPrimaryHex: seed });
    assert.notEqual(t.pattern, t.deep);
    assert.ok(contrast(t.pattern, t.deep) < 1.35, `${seed}: ${contrast(t.pattern, t.deep).toFixed(2)}`);
    assert.ok(luminance(t.pattern) > luminance(t.deep));
  }
});

test('menuThemeVars gives the CSS variables of one menu root, and the pattern is built from the derived colour', () => {
  const vars = menuThemeVars(SEEDS.orange, false);
  assert.deepEqual(Object.keys(vars).sort(), ['--menu-accent', '--menu-deep', '--menu-deep-raised', '--menu-ground', '--menu-ground-raised', '--menu-ink', '--menu-ink-muted', '--menu-on-deep', '--menu-on-deep-muted', '--menu-pattern']);
  const tones = generateExtraTones({ brandPrimaryHex: SEEDS.orange });
  assert.equal(vars['--menu-deep'], tones.deep);
  assert.ok(vars['--menu-pattern'].startsWith('url("data:image/svg+xml,'));
  assert.ok(vars['--menu-pattern'].includes(encodeURIComponent(tones.pattern)), 'the line colour is the derived one');
  assert.ok(!/stroke='#/.test(vars['--menu-pattern']), 'no raw # in the data address');
  assert.notDeepEqual(menuThemeVars(SEEDS.orange, true), vars);
});

test('the lattice tile is a small valid SVG: a diamond and a ring in one line colour', () => {
  const svg = jaaliSvg('#854318', 28);
  assert.match(svg, /^<svg xmlns='http:\/\/www\.w3\.org\/2000\/svg' width='28' height='28' viewBox='0 0 28 28'>/);
  assert.match(svg, /<path d='M14 1 L27 14 L14 27 L1 14 Z'\/>/);
  assert.match(svg, /<circle cx='14' cy='14' r='4'\/>/);
  assert.ok(svg.endsWith('</svg>'));
  assert.equal((jaaliUrl('#854318').match(/"/g) ?? []).length, 2, 'only the url("...") quotes: the svg uses single quotes');
});
