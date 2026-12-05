// The language switcher draws the names of the languages from two tiny font subsets (public/fonts/autonym-*.woff2) instead of the full
// Devanagari and Gujarati faces. If a name (or its short form) ever needs a glyph the subset does not hold, it would silently fall back
// to whatever the phone has; this test fails first. No browser needed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { LOCALE_META } from '../../src/i18n/types.ts';

const css = readFileSync(new URL('../../src/app/(app)/globals.css', import.meta.url), 'utf8');

/** The code points a @font-face block of the family "Restonu Language Names" covers, per font file. */
function coverage() {
  const blocks = [...css.matchAll(/@font-face\s*\{([^}]*Restonu Language Names[^}]*)\}/g)].map((m) => m[1]);
  return blocks.map((block) => {
    const file = block.match(/url\('\/fonts\/([^']+)'\)/)?.[1];
    const ranges = (block.match(/unicode-range:\s*([^;]+);/)?.[1] ?? '').split(',').map((r) => r.trim().replace(/^U\+/i, ''));
    const covered = new Set();
    for (const range of ranges) {
      const [from, to] = range.split('-').map((h) => parseInt(h, 16));
      for (let cp = from; cp <= (to ?? from); cp++) covered.add(cp);
    }
    return { file, covered };
  });
}

test('there is one subset file per Indic language name, and each is tiny', () => {
  const files = coverage().map((c) => c.file).sort();
  assert.deepEqual(files, ['autonym-gu.woff2', 'autonym-hi.woff2']);
  for (const file of files) assert.ok(statSync(new URL(`../../public/fonts/${file}`, import.meta.url)).size < 4096, `${file} stays under 4 KB`);
});

test('every glyph of the Hindi and Gujarati names, and of their short forms, is covered by the subset ranges', () => {
  const all = new Set(coverage().flatMap((c) => [...c.covered]));
  for (const locale of ['hi', 'gu']) {
    for (const text of [LOCALE_META[locale].autonym, LOCALE_META[locale].short]) {
      for (const char of text) assert.ok(all.has(char.codePointAt(0)), `${locale}: U+${char.codePointAt(0).toString(16)} of "${text}" is not in the subset ranges`);
    }
  }
});
