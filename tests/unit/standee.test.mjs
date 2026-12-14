// The QR standee (src/components/admin/venue/standee.ts): the name on the plate, how it fits, and that the drawing carries a real, complete QR code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LOGO_MIN_ASPECT, MAX_LABEL_LENGTH, STANDEE, labelFit, logoFitsHeader, qrPathFor, standeeLabel, standeeSvg, venueNameFit } from '../../src/components/admin/venue/standee.ts';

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
  const file = standeeSvg({ url, label: 'X', mode: 'file', assets: { logo: 'data:image/png;base64,AA', oswald: 'data:font/woff2;base64,AA', montserrat: 'data:font/woff2;base64,AA', baloo: 'data:font/woff2;base64,AA' } });
  assert.ok(file.includes('width="4in" height="6in"') && file.includes('@font-face') && file.includes('data:image/png;base64,AA'));
});

test('the header reads "restonu x <restaurant>" with the Gujarati headline, no box and no old English headline', () => {
  const url = 'https://example.com/r/demo?table=3&t=abcd1234abcd1234';
  const svg = standeeSvg({ url, label: 'TABLE NO.03', venue: { name: 'Raju Restaurant' } });
  assert.ok(svg.includes('ભૂખ લાગી છે?') && svg.includes('સ્કેન કરો અને મેનુ જુઓ!'), 'the headline');
  assert.ok(svg.includes('data-part="venue">RAJU RESTAURANT</text>'), 'the name, in capitals, in the header');
  assert.ok(!svg.includes('SCAN HERE') && !svg.includes('ORDER HERE'), 'the old headline is gone');
  assert.ok(!svg.includes('stroke-dasharray'), 'no dashed box is drawn');
  // Without a restaurant the header is only the Restonu logo, as before.
  const bare = standeeSvg({ url, label: 'TABLE NO.03' });
  assert.ok(!bare.includes('data-part="venue"'));
  // A name with markup in it stays text.
  assert.ok(standeeSvg({ url, label: 'X', venue: { name: '<b>&</b>' } }).includes('&lt;B&gt;&amp;&lt;/B&gt;'));
});

test('the logo is used only when it is a wide mark; otherwise the name is drawn', () => {
  const url = 'https://example.com/r/demo?table=3&t=abcd1234abcd1234';
  assert.equal(LOGO_MIN_ASPECT, 1.7);
  assert.equal(logoFitsHeader({ href: 'x', width: 1200, height: 424 }), true);
  assert.equal(logoFitsHeader({ href: 'x', width: 512, height: 512 }), false);
  assert.equal(logoFitsHeader(null), false);
  assert.equal(logoFitsHeader({ href: 'x', width: 0, height: 0 }), false);
  const wide = standeeSvg({ url, label: 'X', venue: { name: 'Raju', logo: { href: 'https://cdn.example/logo.png', width: 1000, height: 300 } } });
  assert.ok(wide.includes('https://cdn.example/logo.png') && !wide.includes('data-part="venue"'), 'a wide logo replaces the name');
  const square = standeeSvg({ url, label: 'X', venue: { name: 'Raju', logo: { href: 'https://cdn.example/logo.png', width: 512, height: 512 } } });
  assert.ok(!square.includes('https://cdn.example/logo.png') && square.includes('data-part="venue">RAJU</text>'), 'a squarish logo gives way to the name');
});

test('a restaurant name takes the largest size that fits: one line, then two, then three, squeezed only as a last resort', () => {
  const one = venueNameFit('Raju Restaurant');
  assert.equal(one.lines.length, 1);
  assert.ok(one.fontSize > 60 && one.lines[0].textLength === null);
  const two = venueNameFit('The Royal Punjabi Tadka Family Dhaba');
  assert.equal(two.lines.length, 2);
  const three = venueNameFit('Shree Swaminarayan Bhojanalaya & Family Restaurant');
  assert.equal(three.lines.length, 3);
  assert.ok(three.fontSize >= 36, 'three lines keep the letters readable, not a thin squeezed line');
  assert.ok(three.lines.every((line) => line.textLength === null));
  // A single endless word cannot be split: it is squeezed to the width.
  const word = venueNameFit('Shreeswaminarayanbhojanalayaandfamilyrestaurant');
  assert.equal(word.lines.length, 1);
  assert.equal(word.lines[0].textLength, 469);
  // Nothing is ever wider than the space, and an empty name draws nothing.
  for (const name of ['A', 'W'.repeat(60), 'Wwwwww Wwwwww Wwwwww Wwwwww Wwwwww Wwwwww Wwwwww']) assert.ok(venueNameFit(name).width <= 469 + 0.01);
  assert.deepEqual(venueNameFit('   ').lines, []);
  // A name is cut at 60 characters.
  assert.ok(venueNameFit('x'.repeat(90)).lines.join('').length <= 60);
});
