// ?audit's Notes pages, the picture of a sheet (src/ui/debug/audit/notes-sheets.ts): the text of the SVG that holds a sheet, and the fonts put into it. The drawing itself needs a browser's canvas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { base64, inlineFonts, sheetSvg, SHEET_ONLY } from '../src/ui/debug/audit/notes-sheets.ts';
import { CSS } from '../src/ui/deck/handout.ts';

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

test('a sheet is an svg of the sheet\'s own size, drawn bigger by its width and height, holding real html and body elements for the page\'s selectors', () => {
  const svg = sheetSvg({ css: 'body.sheets .sheet{color:red}', shell: '<section xmlns="http://www.w3.org/1999/xhtml" class="layout full paged"><div class="sheet">x</div></section>', bodyClass: 'sheets', w: 816, h: 1056, scale: 200 / 96 });
  assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" width="1700" height="2200" viewBox="0 0 816 1056">'), svg.slice(0, 120));
  assert.ok(svg.includes('<foreignObject x="0" y="0" width="816" height="1056">'));
  assert.ok(svg.includes('<html xmlns="http://www.w3.org/1999/xhtml"') && svg.includes('<body class="sheets"><main>'));
  assert.ok(svg.includes('<style><![CDATA[body.sheets .sheet{color:red}') && svg.includes(SHEET_ONLY));
  assert.ok(svg.endsWith('</main></body></html></foreignObject></svg>'));
  assert.ok(!sheetSvg({ css: '', shell: '', bodyClass: 'a"><script>', w: 1, h: 1, scale: 1 }).includes('<script>'), 'the body class cannot carry markup');
});

test('the notes\' own styles have no `]]>` and none of their screen rules is left to fade or scale the sheet in the picture', () => {
  assert.ok(!CSS.includes(']]>'));
  assert.match(SHEET_ONLY, /animation: none !important/);
  assert.match(SHEET_ONLY, /zoom: 1 !important/);
  assert.match(SHEET_ONLY, /box-shadow: none !important/);
});
