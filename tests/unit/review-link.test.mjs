// The owner's "Google review link" field: what they may paste, and what is refused.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { isGoogleReviewUrl, normalizeGoogleReviewLink, writeReviewUrl } from '../../src/lib/reviews/google-link.ts';

describe('normalizeGoogleReviewLink', () => {
  test('empty clears the link', () => {
    assert.deepEqual(normalizeGoogleReviewLink(''), { ok: true, url: null });
    assert.deepEqual(normalizeGoogleReviewLink('   '), { ok: true, url: null });
  });

  test('a Place ID becomes Google\'s write-a-review link', () => {
    assert.deepEqual(normalizeGoogleReviewLink(' ChIJN1t_tDeuEmsRUsoyG83frY4 '), { ok: true, url: 'https://search.google.com/local/writereview?placeid=ChIJN1t_tDeuEmsRUsoyG83frY4' });
    assert.equal(writeReviewUrl('ChIJabc'), 'https://search.google.com/local/writereview?placeid=ChIJabc');
  });

  test('links Google hands out are kept as they are', () => {
    for (const link of ['https://g.page/r/CabcDEF_123/review', 'https://maps.app.goo.gl/AbCd1234', 'https://search.google.com/local/writereview?placeid=ChIJxyz', 'https://www.google.com/maps/place/Patel+Dosa']) {
      assert.deepEqual(normalizeGoogleReviewLink(link), { ok: true, url: link });
    }
  });

  test('a link pasted without https gets it, and http is upgraded', () => {
    assert.deepEqual(normalizeGoogleReviewLink('g.page/r/CabcDEF/review'), { ok: true, url: 'https://g.page/r/CabcDEF/review' });
    assert.deepEqual(normalizeGoogleReviewLink('http://g.page/r/CabcDEF/review'), { ok: true, url: 'https://g.page/r/CabcDEF/review' });
  });

  test('anything that is not a Google review address is refused', () => {
    for (const bad of ['https://evil.example/review', 'https://g.page.evil.example/r/abc', 'javascript:alert(1)', 'https://g.page', 'hello world', 'ChIJshort', 'https://google.com.evil.example/x', 'https://g.page/r/a b/review']) {
      assert.deepEqual(normalizeGoogleReviewLink(bad), { ok: false, reason: 'invalid' }, bad);
    }
  });

  test('too long a link is refused', () => {
    assert.equal(isGoogleReviewUrl(`https://g.page/r/${'a'.repeat(300)}`), false);
  });
});
