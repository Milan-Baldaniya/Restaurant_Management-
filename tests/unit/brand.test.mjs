// The brand colour: the logo's orange is the product's default, and the scheme built from it stays readable. No browser needed.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { generateTheme } from '../../src/design-system/theme/hct.ts';
import { BRAND_SEED, DEFAULT_SEED, MONOCHROME_SEED, SEED_PRESETS } from '../../src/design-system/theme/seed-presets.ts';
import { seedCssVars } from '../../src/design-system/theme/seed-vars.ts';
import { contrastRatio } from '../../src/lib/contrast.ts';

const brand = generateTheme({ brandPrimaryHex: BRAND_SEED });
const MODES = { light: brand.light, dark: brand.dark, 'light high contrast': brand.lightHighContrast, 'dark high contrast': brand.darkHighContrast };
// Text role over its background role: every pair that carries words or the colour a button is read by.
const PAIRS = [
  ['on-primary', 'primary'], ['on-primary-container', 'primary-container'], ['on-secondary', 'secondary'], ['on-secondary-container', 'secondary-container'],
  ['on-tertiary', 'tertiary'], ['on-tertiary-container', 'tertiary-container'], ['on-error', 'error'], ['on-surface', 'surface'],
  ['on-surface', 'surface-container'], ['on-surface-variant', 'surface'], ['primary', 'surface'],
];

describe('the brand seed', () => {
  test('is the logo orange sampled from the artwork, is the first and default preset, and is not the Material kit purple', () => {
    assert.equal(BRAND_SEED, '#F7761A');
    assert.equal(SEED_PRESETS[0].id, 'brand');
    assert.equal(SEED_PRESETS[0].hex, BRAND_SEED);
    assert.notEqual(BRAND_SEED, DEFAULT_SEED);
    assert.ok(SEED_PRESETS.some((p) => p.id === 'purple'), 'purple is still a choice, just no longer the default');
    assert.equal(new Set(SEED_PRESETS.map((p) => p.hex.toUpperCase())).size, SEED_PRESETS.length, 'no colour listed twice');
  });

  test('keeps the logo orange itself as the primary container, light and dark (the tonal scheme would have made it a muted brown)', () => {
    assert.equal(brand.light.hex['primary-container'].toLowerCase(), '#f7761a');
    assert.equal(brand.dark.hex['primary-container'].toLowerCase(), '#f7761a');
    assert.equal(brand.light.hex.primary.toLowerCase(), '#9c4500', 'a vivid burnt orange, not #8c4e29');
    assert.equal(brand.dark.hex.primary.toLowerCase(), '#ffb68e');
    assert.ok(brand.light.hex.surface.toLowerCase().startsWith('#fff'), 'warm cream surfaces');
  });

  for (const [mode, scheme] of Object.entries(MODES)) {
    test(`every text pair is readable in ${mode}`, () => {
      const floor = mode.includes('high') ? 7 : 4.5;
      for (const [text, background] of PAIRS) {
        const ratio = contrastRatio(scheme.hex[text], scheme.hex[background]);
        assert.ok(ratio >= floor, `${text} on ${background} is ${ratio.toFixed(2)}:1 in ${mode} (needs ${floor}:1)`);
      }
    });
  }

  test('only the brand seed gets this scheme: every other seed still reads only its hue', () => {
    const saffron = SEED_PRESETS.find((p) => p.id === 'saffron');
    const theme = generateTheme({ brandPrimaryHex: saffron.hex });
    assert.notEqual(theme.light.hex['primary-container'].toLowerCase(), saffron.hex.toLowerCase());
    assert.equal(generateTheme({ brandPrimaryHex: BRAND_SEED.toLowerCase() }).light.hex.primary, brand.light.hex.primary, 'case does not matter');
    const mono = generateTheme({ brandPrimaryHex: MONOCHROME_SEED });
    assert.equal(mono.light.hex.primary.toLowerCase(), '#000000', 'black and white is untouched');
  });
});

describe('the colour variables a seed sets', () => {
  const vars = new Map(seedCssVars(brand.light));

  test('cover both colour systems, so the token CSS and the MUI components agree', () => {
    assert.equal(vars.get('--md-sys-color-primary-container').toLowerCase(), '#f7761a');
    assert.equal(vars.get('--md-sys-color-primary-container-rgb'), '247 118 26', 'space-separated channels, as Tailwind needs');
    assert.equal(vars.get('--md-palette-m3-primaryContainer').toLowerCase(), '#f7761a');
    assert.equal(vars.get('--md-palette-primary-main').toLowerCase(), '#9c4500');
    assert.equal(vars.get('--md-palette-primary-contrastText').toLowerCase(), '#ffffff');
    assert.equal(vars.get('--md-palette-primary-mainChannel'), '156 69 0');
    assert.equal(vars.get('--md-palette-background-default'), brand.light.hex.surface);
  });

  test('never set a colour that is not a plain #rrggbb or a channel triple', () => {
    for (const [name, value] of vars) {
      if (/-(rgb|mainChannel)$/.test(name)) assert.match(value, /^\d{1,3} \d{1,3} \d{1,3}$/, name);
      else assert.match(value, /^#[0-9a-f]{6}$/i, name);
    }
  });
});

describe('the loader colours', () => {
  // The loader draws a disc in primary-container, a turning shape in on-primary-container, and the icon in primary-container on the shape.
  // So the one pair that matters is those two, and it must read in every colour a restaurant can choose, light, dark and high contrast.
  test('the disc colour and the shape colour read against each other in every preset and every mode', () => {
    for (const preset of SEED_PRESETS) {
      const theme = generateTheme({ brandPrimaryHex: preset.hex });
      for (const [mode, scheme] of Object.entries({ light: theme.light, dark: theme.dark, 'light high contrast': theme.lightHighContrast, 'dark high contrast': theme.darkHighContrast })) {
        const ratio = contrastRatio(scheme.hex['primary-container'], scheme.hex['on-primary-container']);
        assert.ok(ratio >= 4.5, `${preset.id} ${mode}: disc and shape are ${ratio.toFixed(2)}:1 (needs 4.5:1)`);
      }
    }
  });

  test('with no colour of its own the disc is the logo orange in light and dark, and the shape is the same dark brown', () => {
    for (const scheme of [brand.light, brand.dark]) {
      assert.equal(scheme.hex['primary-container'].toLowerCase(), '#f7761a');
      assert.equal(scheme.hex['on-primary-container'].toLowerCase(), '#582400');
    }
  });
});
