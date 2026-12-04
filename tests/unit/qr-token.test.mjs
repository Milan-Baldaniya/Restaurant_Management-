// The secret in a table's QR link survives the punctuation a chat app or a printer can add around it. No browser needed.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { cleanQrToken } from '../../src/lib/qr-token.ts';

describe('cleanQrToken', () => {
  test('a clean secret is left exactly as it is', () => {
    assert.equal(cleanQrToken('571bcc797f3e4460'), '571bcc797f3e4460');
  });

  test('stray punctuation or spaces at either end are trimmed (the live link had a trailing slash)', () => {
    for (const raw of ['571bcc797f3e4460/', ' 571bcc797f3e4460. ', '/571bcc797f3e4460)', '"571bcc797f3e4460",']) {
      assert.equal(cleanQrToken(raw), '571bcc797f3e4460', raw);
    }
  });

  test('characters inside the secret are never touched', () => {
    assert.equal(cleanQrToken('ab-cd_ef'), 'ab-cd_ef');
  });

  test('nothing left means no secret', () => {
    for (const raw of [null, undefined, '', '   ', '/', '.,;']) assert.equal(cleanQrToken(raw), null, String(raw));
  });
});
