// src/lib/menu/presets.ts: the choice names an owner taps. Every one must have a real name in all three languages and be a valid choice name.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHOICE_PRESETS, CHOOSE_ONE_SETS, PRESET_GROUPS, presetByKey, presetsIn } from '../../src/lib/menu/presets.ts';
import { OPTION_LIMITS, validateOptions } from '../../src/lib/menu/options.ts';

const DEVANAGARI = /[ऀ-ॿ]/;
const GUJARATI = /[઀-૿]/;
const LATIN = /[A-Za-z]/;

test('about fifty presets, each with a unique key and a valid set', () => {
  assert.ok(CHOICE_PRESETS.length >= 48 && CHOICE_PRESETS.length <= 60, `${CHOICE_PRESETS.length} presets`);
  assert.equal(new Set(CHOICE_PRESETS.map((preset) => preset.key)).size, CHOICE_PRESETS.length, 'keys are unique');
  assert.equal(new Set(CHOICE_PRESETS.map((preset) => preset.name.en.toLowerCase())).size, CHOICE_PRESETS.length, 'English names are unique');
  for (const preset of CHOICE_PRESETS) {
    assert.match(preset.key, /^[a-z_]+$/);
    assert.ok(PRESET_GROUPS.includes(preset.group), `${preset.key}: group ${preset.group}`);
  }
  for (const group of PRESET_GROUPS) assert.ok(presetsIn(group).length >= 6, `the ${group} set has at least 6`);
  assert.equal(PRESET_GROUPS.reduce((sum, group) => sum + presetsIn(group).length, 0), CHOICE_PRESETS.length);
  assert.ok(CHOOSE_ONE_SETS.every((group) => PRESET_GROUPS.includes(group)));
});

test('every preset is written in English, Hindi (Devanagari) and Gujarati (Gujarati script), with no English left in the other two', () => {
  for (const { key, name } of CHOICE_PRESETS) {
    assert.ok(name.en && name.hi && name.gu, `${key}: all three languages`);
    assert.match(name.en, /^[A-Za-z][A-Za-z ]*$/, `${key}: en is plain English words`);
    assert.match(name.hi, DEVANAGARI, `${key}: hi is Devanagari`);
    assert.match(name.gu, GUJARATI, `${key}: gu is Gujarati script`);
    assert.doesNotMatch(name.hi, LATIN, `${key}: hi has no Latin letters`);
    assert.doesNotMatch(name.gu, LATIN, `${key}: gu has no Latin letters`);
    assert.doesNotMatch(name.hi, GUJARATI, `${key}: hi has no Gujarati script`);
    assert.doesNotMatch(name.gu, DEVANAGARI, `${key}: gu has no Devanagari`);
    for (const text of [name.en, name.hi, name.gu]) assert.ok(text === text.trim() && text.length <= OPTION_LIMITS.nameLength, `${key}: trimmed and short enough`);
  }
});

test('the names the contract asks for are all there', () => {
  const english = new Set(CHOICE_PRESETS.map((preset) => preset.name.en));
  for (const wanted of [
    'Half', 'Full', 'Regular', 'Large', 'Extra butter', 'Extra cheese', 'Extra gravy', 'Extra chutney', 'Extra salad', 'Extra papad', 'Less spicy', 'Extra spicy',
    'No onion', 'No garlic', 'Jain', 'Cold drink', 'Sweet lassi', 'Chaas', 'Plain roti', 'Butter roti', 'Naan', 'Rice', 'Jeera rice',
  ]) {
    assert.ok(english.has(wanted), `missing preset ${wanted}`);
  }
  assert.equal(presetByKey('half')?.name.hi, 'आधा');
  assert.equal(presetByKey('half')?.group, 'size');
  assert.equal(presetByKey('nope'), undefined);
});

test('a preset fills a choice that the validator accepts', () => {
  for (const { key, name } of CHOICE_PRESETS) {
    const group = { id: 'pick0001', name: { en: 'Pick' }, kind: 'single', min: 1, max: 1, choices: [{ id: 'aaaa0001', name: { ...name }, delta: 0, available: true }] };
    assert.deepEqual(validateOptions([group]), [], key);
  }
});
