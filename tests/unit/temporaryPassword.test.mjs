import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { generatePassword, TEMPORARY_PASSWORD_LENGTH } from '../../src/lib/temporaryPassword.ts';

describe('generatePassword', () => {
  const samples = Array.from({ length: 300 }, () => generatePassword());

  test('is 12 characters long', () => {
    assert.equal(TEMPORARY_PASSWORD_LENGTH, 12);
    for (const password of samples) assert.equal(password.length, 12);
  });

  test('never uses a character that is easily mistaken for another (0 O 1 l I)', () => {
    for (const password of samples) assert.doesNotMatch(password, /[0O1lI]/, password);
  });

  test('uses letters and digits only, with at least one capital, one small letter and one digit', () => {
    for (const password of samples) {
      assert.match(password, /^[A-Za-z0-9]+$/, password);
      assert.match(password, /[A-Z]/, password);
      assert.match(password, /[a-z]/, password);
      assert.match(password, /[0-9]/, password);
    }
  });

  test('is random: 300 samples are all different', () => {
    assert.equal(new Set(samples).size, 300);
  });
});
