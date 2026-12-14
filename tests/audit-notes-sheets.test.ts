// ?audit's Notes pages, the picture of a sheet (src/ui/debug/audit/notes-sheets.ts): the fonts put into the page's styles. The drawing needs a browser's canvas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { base64, inlineFonts } from '../src/ui/debug/audit/notes-sheets.ts';

test('base64 matches the platform\'s, for a font-sized file too', () => {
  const big = Uint8Array.from({ length: 200_000 }, (_, i) => (i * 31 + 7) & 255);
  assert.equal(base64(big), Buffer.from(big).toString('base64'));
  assert.equal(base64(new Uint8Array(0)), '');
});

test('each font file the notes name becomes a data address, once, and a file that will not read is listed and left alone', async () => {
  const css = '@font-face{src:url(https://x.test/fonts/a.woff2) format(\'woff2\')}@font-face{src:url(https://x.test/fonts/a.woff2)}@font-face{src:url(https://x.test/fonts/b.woff2)}h1{background:url(#m)}';
  const asked: string[] = [];
  const r = await inlineFonts(css, async (u) => { asked.push(u); return u.endsWith('a.woff2') ? new Uint8Array([1, 2, 3]) : null; });
  assert.deepEqual(asked, ['https://x.test/fonts/a.woff2', 'https://x.test/fonts/b.woff2']);
  assert.deepEqual(r.missing, ['https://x.test/fonts/b.woff2']);
  assert.equal(r.css.split('data:font/woff2;base64,AQID').length - 1, 2);
  assert.ok(r.css.includes('url(https://x.test/fonts/b.woff2)') && r.css.includes('url(#m)'));
  const none = await inlineFonts(css, () => Promise.reject(new Error('offline')));
  assert.equal(none.missing.length, 2);
});

