// Print notes opens the notes as a PDF (owner, 14 Dec 2026: "just have the notes open as PDF right away"): the writer that sets the drawn sheets one to a page (src/ui/deck/notes-pdf.ts buildPdf).
// A PDF reader finds every object by the offsets in the file's cross-reference table, so a wrong offset or length is a file that does not open: this reads the bytes the way a reader does.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPdf, pdfText, PDF_MAX_PAGES, type PdfPage } from '../src/ui/deck/notes-pdf.ts';

const jpeg = (n: number, seed: number): Uint8Array => { const b = new Uint8Array(n); for (let i = 0; i < n; i++) b[i] = (i * 31 + seed) & 0xff; b[0] = 0xff; b[1] = 0xd8; return b; };
const page = (n: number, seed: number): PdfPage => ({ jpeg: jpeg(n, seed), px: { w: 1700, h: 2200 }, pt: { w: 612, h: 792 } });
const text = (b: Uint8Array): string => Buffer.from(b).toString('latin1');

test('the file is a PDF a reader can walk: header, one cross-reference line per object pointing at that object, the trailer pointing at the table', () => {
  const pdf = buildPdf([page(500, 1), page(300, 2), page(700, 3)], { title: 'Sites of resistance' }), t = text(pdf);
  assert.ok(t.startsWith('%PDF-1.4\n'));
  assert.ok(t.endsWith('%%EOF\n'));
  const start = Number(/startxref\n(\d+)\n%%EOF\n$/.exec(t)![1]);
  assert.ok(t.slice(start).startsWith('xref\n'), 'startxref points at the table');
  const size = Number(/\/Size (\d+)/.exec(t)![1]);
  assert.equal(size, 3 + 3 * 3 + 1, 'a catalog, the page tree, the info and three objects a page, and the free entry');
  const rows = t.slice(start).split('\n').slice(2, 2 + size);
  assert.equal(rows[0], '0000000000 65535 f ');
  rows.slice(1).forEach((r, i) => {
    assert.match(r, /^\d{10} 00000 n $/);
    assert.ok(t.slice(Number(r.slice(0, 10))).startsWith(`${i + 1} 0 obj\n`), `object ${i + 1} is where the table says`);
  });
});

test('each page is one picture filling its paper, and the picture\'s stream is exactly its bytes (a wrong /Length is a page that does not draw)', () => {
  const a = page(500, 1), b = { ...page(321, 2), pt: { w: 595.28, h: 841.89 } }, pdf = buildPdf([a, b], { title: 'x' }), t = text(pdf);
  assert.equal(/\/Count (\d+)/.exec(t)![1], '2');
  assert.deepEqual([...t.matchAll(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/g)].map((m) => [m[1], m[2]]), [['612', '792'], ['595.28', '841.89']], 'each page is the size of its sheet');
  const imgs = [...t.matchAll(/\/Subtype \/Image \/Width (\d+) \/Height (\d+) \/ColorSpace \/DeviceRGB \/BitsPerComponent 8 \/Filter \/DCTDecode \/Length (\d+) >>\nstream\n/g)];
  assert.equal(imgs.length, 2);
  [a, b].forEach((p, i) => {
    const m = imgs[i]!, from = m.index! + m[0].length;
    assert.equal(Number(m[3]), p.jpeg.length);
    assert.deepEqual(new Uint8Array(pdf.subarray(from, from + p.jpeg.length)), p.jpeg, 'the picture is written whole');
    assert.equal(text(pdf.subarray(from + p.jpeg.length, from + p.jpeg.length + 17)), '\nendstream\nendobj');
  });
  const draws = [...t.matchAll(/<< \/Length (\d+) >>\nstream\n(q [^\n]* Q)\nendstream/g)];
  assert.deepEqual(draws.map((m) => m[2]), ['q 612 0 0 792 0 0 cm /Im0 Do Q', 'q 595.28 0 0 841.89 0 0 cm /Im0 Do Q'], 'the picture is laid over the whole page');
  for (const m of draws) assert.equal(Number(m[1]), m[2]!.length);
});

test('the title is written safely in any script, and the same pages give the same bytes', () => {
  assert.equal(pdfText('Ab'), '<FEFF00410062>');
  assert.equal(pdfText('é–𝑥'), '<FEFF00E92013D835DC65>', 'an accent, a dash and a letter outside the first plane');
  const p = [page(80, 5)];
  assert.deepEqual(buildPdf(p, { title: 'T' }), buildPdf(p, { title: 'T' }));
  assert.throws(() => buildPdf([], { title: 'T' }), /needs a page/);
  assert.ok(PDF_MAX_PAGES >= 40, 'room for the longest talk\'s notes');
});

test('a talk that is not there makes no PDF and opens nothing: it fails as the notes page does, with its reason', async () => {
  const { openNotesPdf } = await import('../src/ui/deck/notes-pdf.ts'), { NotesError } = await import('../src/ui/deck/handout.ts');
  const opened: string[] = [], win = { document: {}, location: { replace: (u: string) => { opened.push(u); } } } as unknown as Window;
  await assert.rejects(openNotesPdf(Promise.resolve(null), win, undefined, { progress() {} }), (e: unknown) => e instanceof NotesError && e.why === 'no-talk');
  assert.deepEqual(opened, []);
});
