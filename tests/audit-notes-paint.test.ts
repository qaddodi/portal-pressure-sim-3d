// ?audit's Notes pages, the painter's pure parts (src/ui/debug/audit/notes-paint.ts): what a computed `content` says, the fonts a figure carries, text-transform, gradients and radii.
// The drawing itself reads a laid-out page and needs a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { contentText, fontFaces, transformed, splitTop, readGradient, radiiOf } from '../src/ui/debug/audit/notes-paint.ts';

test('a computed content value is read as the words it holds, and anything else as none', () => {
  assert.equal(contentText('"Q"'), 'Q');
  assert.equal(contentText('"3"'), '3');
  assert.equal(contentText('"\\00b7"'), '·');
  assert.equal(contentText('""'), '');
  assert.equal(contentText("'a\\'b'"), "a'b");
  for (const v of ['none', 'normal', '', 'url(x.png)', 'counter(n)']) assert.equal(contentText(v), null, v);
});

test('a figure takes only the font files of the families its words use', () => {
  const css = '@font-face { font-family: "Inter"; src: url(data:a) } .x { color: red } @font-face { font-family: Fraunces; src: url(data:b) } @font-face { font-family: "Inter"; src: url(data:c) }';
  assert.equal(fontFaces(css).split('@font-face').length - 1, 3);
  const one = fontFaces(css, new Set(['Inter', 'system-ui']));
  assert.equal(one.split('@font-face').length - 1, 2);
  assert.ok(one.includes('data:a') && one.includes('data:c') && !one.includes('data:b'));
  assert.equal(fontFaces(css, new Set(['"Fraunces"'])).includes('data:b'), true);
  assert.equal(fontFaces(css, new Set()), '');
});

test('text-transform changes the letters as the page shows them', () => {
  assert.equal(transformed('Portal vein', 'uppercase'), 'PORTAL VEIN');
  assert.equal(transformed('Portal Vein', 'lowercase'), 'portal vein');
  assert.equal(transformed('portal vein o’clock', 'capitalize'), 'Portal Vein O’clock');
  assert.equal(transformed('vein', 'capitalize', 'a'), 'vein', 'a word that goes on from the letter before is not capitalized');
  assert.equal(transformed('vein', 'none'), 'vein');
});

test('a gradient is read with its angle and stops, evenly spread when a stop has no place', () => {
  assert.deepEqual(splitTop('a(1,2), b, c(3, (4,5))'), ['a(1,2)', 'b', 'c(3, (4,5))']);
  const g = readGradient('linear-gradient(90deg, rgb(10, 20, 30) 0%, rgb(40, 50, 60), rgb(70, 80, 90) 100%)')!;
  assert.equal(g.angle, 90);
  assert.deepEqual(g.stops.map((s) => s.at), [0, 0.5, 1]);
  assert.equal(g.stops[1]!.colour, 'rgb(40, 50, 60)');
  assert.equal(readGradient('linear-gradient(to right, red, blue)')!.angle, 90);
  assert.equal(readGradient('linear-gradient(red, blue)')!.angle, 180);
  assert.equal(readGradient('radial-gradient(red, blue)'), null);
  assert.equal(readGradient('none'), null);
});

test('corner radii are read in px, a percentage is of the shorter side, and they never overlap', () => {
  const cs = { borderTopLeftRadius: '4px', borderTopRightRadius: '50%', borderBottomRightRadius: '0px', borderBottomLeftRadius: '' };
  assert.deepEqual(radiiOf(cs, 100, 40), [4, 20, 0, 0]);
  const big = radiiOf({ borderTopLeftRadius: '30px', borderTopRightRadius: '30px', borderBottomRightRadius: '30px', borderBottomLeftRadius: '30px' }, 40, 100);
  assert.ok(big[0]! + big[1]! <= 40 + 1e-9);
});
