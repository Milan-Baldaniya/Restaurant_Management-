// The QR standee (src/components/admin/venue/standee.ts): the name on the plate, how it fits, and that the drawing carries a real, complete QR code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_LABEL_LENGTH, STANDEE, labelFit, qrPathFor, standeeLabel, standeeSvg } from '../../src/components/admin/venue/standee.ts';

test('the plate says TABLE NO.01 by default, PARCEL for the parcel counter, and the owner\'s own name in upper case', () => {
  assert.equal(standeeLabel({ number: 1 }), 'TABLE NO.01');
  assert.equal(standeeLabel({ number: 12, label: null }), 'TABLE NO.12');
  assert.equal(standeeLabel({ number: 0 }), 'PARCEL');
  assert.equal(standeeLabel({ number: 3, label: '  garden   room ' }), 'GARDEN ROOM');
  assert.equal(standeeLabel({ number: 3, label: '   ' }), 'TABLE NO.03');
});

test('a name keeps the template size when it fits, gets smaller when long, and is squeezed only as a last resort', () => {
  assert.deepEqual(labelFit('TABLE NO.01'), { fontSize: 102, textLength: null });
  const long = labelFit('FAMILY GARDEN ROOM');
  assert.ok(long.fontSize < 102 && long.fontSize >= 62 && long.textLength === null);
  const longest = labelFit('W'.repeat(MAX_LABEL_LENGTH));
  assert.equal(longest.fontSize, 62);
  assert.equal(longest.textLength, 640);
});

test('the drawing is a 2:3 card, writes the name safely and carries the whole QR code', () => {
  const url = 'https://example.com/r/demo?table=3&t=abcd1234abcd1234';
  const svg = standeeSvg({ url, label: '<b>"Tom" & Jerry</b>' });
  assert.ok(svg.includes(`viewBox="0 0 ${STANDEE.width} ${STANDEE.height}"`));
  assert.equal(STANDEE.width / STANDEE.height, 2 / 3);
  assert.ok(svg.includes('&lt;b&gt;&quot;Tom&quot; &amp; Jerry&lt;/b&gt;'), 'the name is escaped');
  assert.ok(!svg.includes('<b>'), 'no markup gets through from a name');
  assert.ok(svg.includes(qrPathFor(url, 685)), 'the code is drawn from the table link');
  const file = standeeSvg({ url, label: 'X', mode: 'file', assets: { logo: 'data:image/png;base64,AA', oswald: 'data:font/woff2;base64,AA', montserrat: 'data:font/woff2;base64,AA' } });
  assert.ok(file.includes('width="4in" height="6in"') && file.includes('@font-face') && file.includes('data:image/png;base64,AA'));
});
