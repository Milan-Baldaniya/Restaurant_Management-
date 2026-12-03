import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  EMAIL_MAX_LENGTH,
  parseMobile10,
  isValidMobile10,
  parseOptionalEmail,
  cleanAlphanumericName,
  generateCredentialPassword,
  resolveLoginId,
  syntheticAuthEmail,
  isSyntheticAuthEmail,
  classifyLoginIdentifier,
} from '../../src/lib/credentials.ts';

describe('credentials helpers', () => {
  describe('parseMobile10 & isValidMobile10', () => {
    test('accepts exact 10-digit numbers and standard separator formats', () => {
      assert.equal(parseMobile10('9876543210'), '9876543210');
      assert.equal(parseMobile10(' 9876543210 '), '9876543210');
      assert.equal(parseMobile10('98765 43210'), '9876543210');
      assert.equal(parseMobile10('98765-43210'), '9876543210');
      assert.equal(parseMobile10('(987) 654-3210'), '9876543210');

      assert.equal(isValidMobile10('9876543210'), true);
      assert.equal(isValidMobile10('98765 43210'), true);
      assert.equal(isValidMobile10('98765-43210'), true);
    });

    test('rejects empty, 9-digit, 11-digit, non-numeric, and non-string inputs without truncating', () => {
      for (const bad of [
        '',
        '   ',
        '123456789',     // 9 digits
        '98765432101',   // 11 digits (must not truncate)
        '987654321a',    // letters
        '+91 98765 43210', // country prefix / plus sign
        '98765.43210',   // dot separator
        null,
        undefined,
        9876543210,
      ]) {
        assert.equal(parseMobile10(bad), null, `expected null for ${JSON.stringify(bad)}`);
        assert.equal(isValidMobile10(bad), false, `expected false for ${JSON.stringify(bad)}`);
      }
    });
  });

  describe('parseOptionalEmail', () => {
    test('treats empty, whitespace, null, and undefined as null email', () => {
      assert.deepEqual(parseOptionalEmail(''), { ok: true, email: null });
      assert.deepEqual(parseOptionalEmail('   '), { ok: true, email: null });
      assert.deepEqual(parseOptionalEmail(null), { ok: true, email: null });
      assert.deepEqual(parseOptionalEmail(undefined), { ok: true, email: null });
    });

    test('trims and lowercases valid email addresses', () => {
      assert.deepEqual(parseOptionalEmail('  Alice@Example.com '), {
        ok: true,
        email: 'alice@example.com',
      });
    });

    test('rejects malformed, overlong, or non-string emails', () => {
      assert.deepEqual(parseOptionalEmail('bad-email'), { ok: false, error: 'email-invalid' });
      assert.deepEqual(parseOptionalEmail('a@b'), { ok: false, error: 'email-invalid' });
      assert.deepEqual(parseOptionalEmail('a b@example.com'), { ok: false, error: 'email-invalid' });
      assert.deepEqual(parseOptionalEmail(12345), { ok: false, error: 'email-invalid' });

      const overlong = `${'a'.repeat(EMAIL_MAX_LENGTH)}@example.com`;
      assert.deepEqual(parseOptionalEmail(overlong), { ok: false, error: 'email-invalid' });
    });
  });

  describe('cleanAlphanumericName & generateCredentialPassword', () => {
    test('strips spaces and non-alphanumeric characters and lowercases', () => {
      assert.equal(cleanAlphanumericName('Rahul Sharma'), 'rahulsharma');
      assert.equal(cleanAlphanumericName("O'Connor & Co."), 'oconnorco');
      assert.equal(cleanAlphanumericName('Ali'), 'ali');
      assert.equal(cleanAlphanumericName('Chef_01!'), 'chef01');
      assert.equal(cleanAlphanumericName('---'), '');
      assert.equal(cleanAlphanumericName('   '), '');
    });

    test('formats <lowercase-alphanumeric-name>@<last-4-digits-of-mobile>', () => {
      assert.equal(generateCredentialPassword('Rahul Sharma', '9876543210'), 'rahulsharma@3210');
      assert.equal(generateCredentialPassword('Ali', '9876543210'), 'ali@3210');
      assert.equal(generateCredentialPassword('Al', '9876543210'), 'al@3210');
      assert.equal(generateCredentialPassword("O'Connor & Co.", '9876501234'), 'oconnorco@1234');
      assert.equal(generateCredentialPassword('Priya', '98765-43210'), 'priya@3210');
    });

    test('throws on non-alphanumeric names or invalid mobile numbers', () => {
      assert.throws(() => generateCredentialPassword('---', '9876543210'), /name-invalid/);
      assert.throws(() => generateCredentialPassword('   ', '9876543210'), /name-invalid/);
      assert.throws(() => generateCredentialPassword('', '9876543210'), /name-invalid/);
      assert.throws(() => generateCredentialPassword('Rahul', '12345'), /mobile-invalid/);
      assert.throws(() => generateCredentialPassword('Rahul', '98765432101'), /mobile-invalid/);
    });
  });

  describe('resolveLoginId, syntheticAuthEmail & isSyntheticAuthEmail', () => {
    test('resolveLoginId prefers normalized email and falls back to 10-digit mobile', () => {
      assert.equal(resolveLoginId('  Rahul@Example.COM ', '9876543210'), 'rahul@example.com');
      assert.equal(resolveLoginId(null, '9876543210'), '9876543210');
      assert.equal(resolveLoginId(undefined, '9876543210'), '9876543210');
      assert.equal(resolveLoginId('   ', '9876543210'), '9876543210');
    });

    test('syntheticAuthEmail creates internal local email and rejects invalid mobiles', () => {
      const synth = syntheticAuthEmail('98765-43210');
      assert.equal(synth, 'mobile-9876543210@phone.restaurant.local');
      assert.equal(isSyntheticAuthEmail(synth), true);
      assert.equal(isSyntheticAuthEmail(`  ${synth.toUpperCase()}  `), true);
      assert.equal(isSyntheticAuthEmail('rahul@example.com'), false);
      assert.equal(isSyntheticAuthEmail('mobile-123@phone.restaurant.local'), false);
      assert.equal(isSyntheticAuthEmail(null), false);
      assert.throws(() => syntheticAuthEmail('12345'), /mobile-invalid/);
    });
  });

  describe('classifyLoginIdentifier', () => {
    test('classifies valid emails, valid 10-digit mobiles, and invalid identifiers', () => {
      assert.deepEqual(classifyLoginIdentifier('  Staff@Bistro.Test '), {
        kind: 'email',
        value: 'staff@bistro.test',
      });
      assert.deepEqual(classifyLoginIdentifier('9876543210'), {
        kind: 'mobile',
        value: '9876543210',
      });
      assert.deepEqual(classifyLoginIdentifier('98765 43210'), {
        kind: 'mobile',
        value: '9876543210',
      });
      assert.deepEqual(classifyLoginIdentifier('98765-43210'), {
        kind: 'mobile',
        value: '9876543210',
      });

      for (const bad of ['', '   ', '123456789', '98765432101', 'bad-login', 'a@b', null, 123]) {
        assert.deepEqual(classifyLoginIdentifier(bad), { kind: 'invalid' }, `expected invalid for ${JSON.stringify(bad)}`);
      }
      const overlong = `${'a'.repeat(EMAIL_MAX_LENGTH)}@example.com`;
      assert.deepEqual(classifyLoginIdentifier(overlong), { kind: 'invalid' });
    });
  });
});
