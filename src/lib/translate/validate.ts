// Checks a machine translation BEFORE it is stored. A bad one is never saved: guests then read the owner's own text, which is always
// better than a wrong one. A menu is a safety document (a price, "contains nuts"), so the checks are about what must survive:
// the numbers, the right script, and a length the database accepts.
import { scriptOf } from './languages.ts';

export type Verdict = { ok: true; text: string } | { ok: false; reason: 'empty' | 'wrong-script' | 'numbers-changed' | 'too-long' };

// Digits of the Indian and Arabic scripts, mapped to 0-9, so "100" and "१००" count as the same number.
const DIGIT_ZEROS = [0x0660, 0x06f0, 0x0966, 0x09e6, 0x0a66, 0x0ae6, 0x0b66, 0x0be6, 0x0c66, 0x0ce6, 0x0d66];

export function normalizeDigits(text: string): string {
  let out = '';
  for (const ch of text) {
    const code = ch.codePointAt(0)!;
    const zero = DIGIT_ZEROS.find((z) => code >= z && code <= z + 9);
    out += zero === undefined ? ch : String(code - zero);
  }
  return out;
}

/** Every run of digits in the text ("100", "2", "7") in order, whatever script they are written in. */
const numbersIn = (text: string): string[] => normalizeDigits(text).match(/\d+/g) ?? [];

export function checkTranslation(input: { source: string; output: unknown; target: string; maxLength: number }): Verdict {
  const text = typeof input.output === 'string' ? input.output.replace(/\s+/g, ' ').trim() : '';
  if (!text) return { ok: false, reason: 'empty' };
  if (text.length > input.maxLength) return { ok: false, reason: 'too-long' };

  // Left as typed is allowed: a brand or a dish name an engine chose not to change is a fair answer. Anything else must be in the script.
  const script = scriptOf(input.target);
  if (script && text !== input.source.trim() && !script.test(text)) return { ok: false, reason: 'wrong-script' };

  // The same numbers, the same number of times: a price or a "5 pieces" must not change or vanish.
  const want = numbersIn(input.source).sort().join(',');
  const got = numbersIn(text).sort().join(',');
  if (want !== got) return { ok: false, reason: 'numbers-changed' };

  return { ok: true, text };
}
