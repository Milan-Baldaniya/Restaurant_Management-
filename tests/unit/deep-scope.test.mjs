// DeepScope (src/components/guest/v2/deep-scope.ts): the colour roles the option groups read are swapped for the deep panel's tones, in all three families of CSS
// variables, and every pair of roles that the option components put text or a control on reads at 4.5 : 1 (3 : 1 for a control) for every kind of seed.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { generateExtraTones } = await import('../../src/design-system/theme/hct.ts');
const { deepRoles, deepScopeVars, channelsOf } = await import('../../src/components/guest/v2/deep-scope.ts');

const SEEDS = ['#F7761A', '#4470E3', '#1B7F3B', '#F2C300', '#FFE9B0', '#D32F2F', '#E91E63', '#000000', '#6750A4'];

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

test('channelsOf gives the space-separated channels both Tailwind and MUI read', () => {
  assert.equal(channelsOf('#aabbcc'), '170 187 204');
  assert.equal(channelsOf('#000000'), '0 0 0');
  assert.equal(channelsOf('#ffffff'), '255 255 255');
});

test('each swapped role is set in all three families: the token CSS, its channels for Tailwind, and the MUI palette', () => {
  const tones = generateExtraTones({ brandPrimaryHex: SEEDS[0] });
  const vars = deepScopeVars(tones);
  assert.equal(vars['--md-sys-color-surface'], tones.deep);
  assert.equal(vars['--md-sys-color-surface-rgb'], channelsOf(tones.deep));
  assert.equal(vars['--md-palette-m3-surface'], tones.deep);
  assert.equal(vars['--md-sys-color-on-surface-variant'], tones.onDeepMuted);
  assert.equal(vars['--md-palette-m3-onSurfaceVariant'], tones.onDeepMuted, 'camel-cased like seed-vars.ts');
  assert.equal(vars['--md-palette-m3-surfaceContainerHighest'], tones.deep);
  assert.equal(vars['--md-palette-primary-main'], tones.onDeep, 'a MUI primary control (radio, checkbox) is cream on deep');
  assert.equal(vars['--md-palette-primary-contrastText'], tones.deep);
  assert.equal(vars['--md-palette-primary-mainChannel'], channelsOf(tones.onDeep));
  assert.equal(vars['--md-palette-text-primary'], tones.onDeep);
  for (const role of Object.keys(deepRoles(tones))) {
    assert.match(vars[`--md-sys-color-${role}-rgb`], /^\d{1,3} \d{1,3} \d{1,3}$/, role);
    assert.match(vars[`--md-sys-color-${role}`], /^#[0-9a-f]{6}$/, role);
  }
});

test('the pairs the option components use read on the deep panel, for every seed and both modes', () => {
  for (const seed of SEEDS) {
    for (const dark of [false, true]) {
      const r = deepRoles(generateExtraTones({ brandPrimaryHex: seed, dark }));
      const where = `${seed} ${dark ? 'dark' : 'light'}`;
      const pairs = [
        ['on-surface on surface (choice names, headings)', r['on-surface'], r.surface, 4.5],
        ['on-surface-variant on surface (hints, prices, sold-out mark, tick)', r['on-surface-variant'], r.surface, 4.5],
        ['on-surface-variant on surface-container-highest (the Optional chip)', r['on-surface-variant'], r['surface-container-highest'], 4.5],
        ['on-surface on secondary-container (the Required chip)', r['on-surface'], r['secondary-container'], 4.5],
        ['on-primary on primary (a ticked control\'s mark)', r['on-primary'], r.primary, 4.5],
        ['primary on surface (the ticked radio, the text button)', r.primary, r.surface, 4.5],
        ['outline on surface (an unticked radio\'s ring: a control, 3 : 1)', r.outline, r.surface, 3],
      ];
      for (const [name, fg, bg, min] of pairs) assert.ok(contrast(fg, bg) >= min, `${where}: ${name} ${contrast(fg, bg).toFixed(2)}`);
    }
  }
});
