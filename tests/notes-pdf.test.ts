// Print notes opens the notes as a real PDF (owner, 14 Dec 2026: "just have the notes open as PDF right away", "I want a real PDF"): the file's writer and the page's drawing surface
// (src/ui/deck/pdf-file.ts, pdf-fonts.ts, pdf-draw.ts, pdf-page.ts). A PDF reader finds every object by the offsets in the file's cross-reference table and every glyph by the font's numbers, so
// these read what is written the way a reader does: the objects by their offsets, the streams inflated, the text back through the fonts. No browser is needed; the painter that feeds the surface
// (notes-paint.ts) reads a laid-out page and is checked where it runs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { PdfFile, pdfText } from '../src/ui/deck/pdf-file.ts';
import { PdfFonts, type FontData, type FontFiles } from '../src/ui/deck/pdf-fonts.ts';
import { PdfDraw, jpegInfo, parseColor } from '../src/ui/deck/pdf-draw.ts';
import { addPage, closePdf, splitPixels } from '../src/ui/deck/pdf-page.ts';
import { PDF_MAX_PAGES, makePartsPdf, type PartsMake } from '../src/ui/deck/notes-pdf.ts';
import { LAY_SPARE_MS, LAY_WORDS, layWatch } from '../src/ui/deck/notes-lay-watch.ts';
import { DISPLAY_FAMILY } from '../src/ui/type-faces.ts';

const dir = 'public/fonts/pdf/';
const files: FontFiles = { data: async (id) => JSON.parse(readFileSync(`${dir}${id}.json`, 'utf8')) as FontData, file: async (id) => new Uint8Array(readFileSync(`${dir}${id}.ttf`)) };
const SERIF = `400 13.33px "${DISPLAY_FAMILY}", Georgia, serif`, LABEL = '600 9px Inter, system-ui', TITLE = `600 28px "${DISPLAY_FAMILY}", Georgia, serif`;
const text = (b: Uint8Array): string => Buffer.from(b).toString('latin1');

/** A PDF read as a reader reads it: the objects by the cross-reference table, a stream inflated when it says so. */
function read(pdf: Uint8Array) {
  const t = text(pdf), start = Number(/startxref\n(\d+)\n%%EOF\n$/.exec(t)![1]);
  assert.ok(t.slice(start).startsWith('xref\n'), 'startxref points at the table');
  const size = Number(/\/Size (\d+)/.exec(t)![1]);
  const rows = t.slice(start).split('\n').slice(2, 2 + size);
  assert.equal(rows[0], '0000000000 65535 f ');
  const at = rows.slice(1).map((r, i) => { assert.match(r, /^\d{10} 00000 n $/); const o = Number(r.slice(0, 10)); assert.ok(t.slice(o).startsWith(`${i + 1} 0 obj\n`), `object ${i + 1} is where the table says`); return o; });
  const obj = (n: number): { dict: string; stream: Uint8Array | null } => {
    const from = at[n - 1]!, body = t.slice(from, t.indexOf('\nendobj\n', from)), head = body.slice(body.indexOf('\n') + 1);
    const s = head.indexOf('\nstream\n');
    if (s < 0) return { dict: head, stream: null };
    const len = Number(/\/Length (\d+)/.exec(head)![1]), from2 = from + body.indexOf('\n') + 1 + s + 8;
    let data: Uint8Array = pdf.subarray(from2, from2 + len);
    assert.equal(text(pdf.subarray(from2 + len, from2 + len + 10)), '\nendstream', `object ${n}: its stream is exactly its length`);
    if (/\/Filter \/FlateDecode/.test(head)) data = inflateSync(data);
    return { dict: head.slice(0, s), stream: data };
  };
  return { t, size, count: size - 1, obj };
}

async function sample(build: (d: PdfDraw) => void, o: { w?: number; h?: number } = {}) {
  const pdf = new PdfFile(), pagesId = pdf.reserve(), fonts = new PdfFonts(files, pdf);
  await fonts.prepare([PdfFonts.key(SERIF, "'opsz' 10", ''), PdfFonts.key(LABEL, '', 'tabular-nums'), PdfFonts.key(LABEL, '', ''), PdfFonts.key(TITLE, "'opsz' 72", '')]);
  const d = new PdfDraw(fonts, { left: 100, top: 50, width: o.w ?? 816, height: o.h ?? 1056 }, () => null);
  d.font = SERIF; d.variation = "'opsz' 10";
  build(d);
  const page = await addPage(pdf, pagesId, d);
  await fonts.embed();
  const bytes = closePdf(pdf, pagesId, [page], 'Sites – notes');
  // (a number that is not one is written as NaN, which a strict reader refuses: found in the first render, when a surface's transparency began undefined)
  const r = read(bytes);
  for (let n = 1; n <= r.count; n++) { const o = r.obj(n); assert.doesNotMatch(o.dict + (o.stream && !/\/Subtype \/(Image|CIDFontType2)|\/Length1/.test(o.dict) ? text(o.stream) : ''), /NaN|undefined|Infinity/, `object ${n}`); }
  return { bytes, draw: d, page };
}

test('the file is a PDF a reader can walk: every object where the table says, every stream as long as it says, the catalog and the page tree in place', async () => {
  const { bytes } = await sample((d) => { d.fillStyle = '#fff'; d.fillRect(100, 50, 816, 1056); });
  const r = read(bytes);
  assert.ok(r.t.startsWith('%PDF-1.5\n') && r.t.endsWith('%%EOF\n'));
  const root = Number(/\/Root (\d+) 0 R/.exec(r.t)![1]), pages = Number(/\/Pages (\d+) 0 R/.exec(r.obj(root).dict)![1]);
  assert.match(r.obj(pages).dict, /\/Type \/Pages \/Count 1 \/Kids \[\d+ 0 R\]/);
  assert.match(r.t, /\/MediaBox \[0 0 612 792\]/, 'a Letter sheet of 816 x 1056 px is 612 x 792 pt');
  assert.match(r.t, /\/Title <FEFF/);
  assert.match(r.t, /\/Catalog[^\n]*\/Lang \(en-US\)/, 'a screen reader is told the language');
  assert.match(r.t, /\/CreationDate \(D:\d{14}[+-]\d\d'\d\d'\)/, 'the file says when it was made');
  assert.match(r.t, /\/Author /, 'and who wrote it');
});

test('the words of a page are text: each word drawn reads back through the fonts, in order, with a space between words (selecting, searching and copying work)', async () => {
  const words = ['The', 'portal', 'vein', 'carries', 'blood', '—', 'ΔP', '≥', '5', 'mmHg.'];
  const { bytes } = await sample((d) => {
    d.fillStyle = 'rgb(27, 26, 24)';
    let x = 140; const adv = (s: string): number => d.measureText(s).width;
    for (const w of words) { for (const ch of w) { d.fillText(ch, x, 200); x += adv(ch); } x += adv(' '); }
  });
  const r = read(bytes), page = r.obj(Number(/\/Contents (\d+) 0 R/.exec(r.t)![1]));
  const content = text(page.stream!), tj = [...content.matchAll(/\[([^\]]*)\] TJ/g)];
  assert.ok(tj.length > 0 && tj.length < words.join('').length / 2, 'letters of a line are joined into runs, not one text object a letter');
  // (the glyph numbers back to characters: the page's fonts, by the name the content uses)
  const res = /\/Font << ([^>]*) >>/.exec(r.t)![1]!, names = new Map([...res.matchAll(/\/(F\d+) (\d+) 0 R/g)].map((m) => [m[1]!, Number(m[2])]));
  const baseOf = (n: number): string => /\/BaseFont \/([A-Za-z0-9-]+)/.exec(r.obj(n).dict)![1]!;
  const back = (name: string, gid: number): string => {
    const id = baseOf(names.get(name)!), d = JSON.parse(readFileSync(`${dir}${id}.json`, 'utf8')) as FontData;
    const cp = Object.entries(d.cmap).find(([, g]) => g === gid)?.[0];
    return cp ? String.fromCodePoint(Number(cp)) : '?';
  };
  let said = '';
  for (const m of content.matchAll(/BT \/(F\d+) ([\d.]+) Tf [^\n]*?\[([^\]]*)\] TJ ET/g)) for (const g of m[3]!.matchAll(/<([0-9A-F]{4})>/g)) said += back(m[1]!, parseInt(g[1]!, 16));
  assert.equal(said.replace(/\s+/g, ' ').trim(), words.join(' '));
  // (and the table that says it to a reader: a ToUnicode for each font)
  assert.ok([...names.values()].every((n) => /\/ToUnicode \d+ 0 R/.test(r.obj(n).dict)));
  const uni = r.obj(Number(/\/ToUnicode (\d+) 0 R/.exec(r.obj([...names.values()][0]!).dict)![1])).stream!;
  assert.match(text(uni), /beginbfchar\n<[0-9A-F]{4}> <[0-9A-F]{4}>/);
});

test('a letter is set where the layout put it: the run starts at the first letter\'s place, and a letter the layout set wider or tighter is moved by the run\'s own adjustments', async () => {
  let w = 0;
  const { bytes } = await sample((d) => {
    d.fillStyle = '#000'; w = d.measureText('a').width;
    d.fillText('a', 140, 200); d.fillText('a', 140 + w + 0.5, 200); d.fillText('a', 140 + 2 * w + 0.5 - 0.4, 200);   // (the second half a px after the first's end, the third 0.4 px before the second's)
  });
  const r = read(bytes), content = text(r.obj(Number(/\/Contents (\d+) 0 R/.exec(r.t)![1])).stream!);
  const m = /BT \/F\d+ ([\d.]+) Tf 1 0 0 -1 ([\d.-]+) ([\d.-]+) Tm \[<([0-9A-F]{4})> ([\d.-]+) <[0-9A-F]{4}> ([\d.-]+) <[0-9A-F]{4}>\] TJ ET/.exec(content)!;
  assert.ok(m, 'one run of three letters');
  const size = Number(m[1]);
    assert.ok(Math.abs(Number(m[5]) - (-0.5 / size) * 1000) < 1, 'half a px after: the next letter is moved right');
  assert.ok(Math.abs(Number(m[6]) - (0.4 / size) * 1000) < 1, 'a little before: the next letter is moved left');
  assert.ok(Math.abs(size - 13.33 * 0.93) < 1e-3, 'the display face is set at the size the app draws it');
});

test('shapes: a rounded box is a path of curves that passes through its tangent points; a gradient is a shading with its stops; a clip is closed again; nothing is left open', async () => {
  const { bytes, draw } = await sample((d) => {
    d.fillStyle = 'rgb(246, 243, 237)';
    d.save();
    d.beginPath(); d.moveTo(160, 120); d.lineTo(400, 120); d.arcTo(420, 120, 420, 140, 20); d.lineTo(420, 240); d.closePath(); d.clip();
    d.beginPath(); d.moveTo(160, 120); d.lineTo(400, 120); d.arcTo(420, 120, 420, 140, 20); d.lineTo(420, 240); d.closePath(); d.fill();
    const g = d.createLinearGradient(160, 300, 420, 300); g.addColorStop(0, 'rgb(210, 68, 138)'); g.addColorStop(0.5, 'rgb(122, 134, 224)'); g.addColorStop(1, 'rgb(79, 169, 214)');
    d.fillStyle = g; d.fillRect(160, 300, 260, 30);
    d.globalAlpha = 0.5; d.fillStyle = 'rgb(0, 0, 0)'; d.fillRect(10, 10, 5, 5);
    d.restore();
    d.save();   // (left open on purpose: the page closes it)
  });
  const content = text(read(bytes).obj(Number(/\/Contents (\d+) 0 R/.exec(text(bytes))![1])).stream!);
  const curve = /([\d.]+) ([\d.]+) m 400 120 l ([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+) c/.exec(content.replace(/ h /g, ' '));
  const arc = /400 120 l (\S+) (\S+) (\S+) (\S+) 420 140 c/.exec(content)!;
  assert.ok(arc, 'the corner ends on the second tangent point');
  // (a quarter of a circle of radius 20 about (400, 140): the curve's middle is 20 from the centre)
  const p0 = [400, 120], c1 = [Number(arc[1]), Number(arc[2])], c2 = [Number(arc[3]), Number(arc[4])], p3 = [420, 140];
  const mid = [0, 1].map((i) => (p0[i]! + 3 * c1[i]! + 3 * c2[i]! + p3[i]!) / 8);
  assert.ok(Math.abs(Math.hypot(mid[0]! - 400, mid[1]! - 140) - 20) < 0.05, 'the curve is the circle');
  void curve;
  assert.match(content, /W n/); assert.match(content, /\/S1 sh/);
  const q = (content.match(/^q$/gm) ?? []).length, Q = (content.match(/^Q$/gm) ?? []).length;
  assert.equal(q, Q, 'every q is closed');
  assert.equal(draw.shadings.length, 1);
  assert.match(draw.shadings[0]!.dict, /\/FunctionType 3[\s\S]*\/Bounds \[0.5\]/, 'three stops are two functions between');
  assert.match(text(bytes), /\/Type \/ExtGState \/ca 0.5 \/CA 0.5 >>/, 'half-clear paint is a transparency');
});

test('a picture is an image over its box, upright, with its transparency as a mask; a colour is read in each form the browser gives it', async () => {
  const rgba = new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 128, 0, 0, 255, 255, 9, 9, 9, 0]);
  const pdf = new PdfFile(), pagesId = pdf.reserve(), fonts = new PdfFonts(files, pdf);
  const d = new PdfDraw(fonts, { left: 0, top: 0, width: 200, height: 200 }, (_img, w, h) => ({ w: 2, h: 2, rgba: (void w, void h, rgba) }));
  d.drawImage({} as CanvasImageSource, 10, 20, 100, 50);
  const page = await addPage(pdf, pagesId, d);
  const bytes = closePdf(pdf, pagesId, [page], 'x'), r = read(bytes);
  assert.match(text(r.obj(Number(/\/Contents (\d+) 0 R/.exec(r.t)![1])).stream!), /q 100 0 0 -50 10 70 cm \/I1 Do Q/, 'the picture\'s top edge on the box\'s top, in a page that runs downwards');
  const sp = splitPixels({ w: 2, h: 2, rgba });
  assert.deepEqual([...sp.rgb.subarray(0, 6)], [255, 0, 0, 0, 255, 0]);
  assert.deepEqual([...sp.alpha!], [255, 128, 255, 0]);
  assert.equal(splitPixels({ w: 1, h: 1, rgba: new Uint8ClampedArray([1, 2, 3, 255]) }).alpha, null, 'an opaque picture has no mask');
  assert.match(r.t, /\/SMask \d+ 0 R/);
  assert.deepEqual(parseColor('rgb(139, 38, 53)'), { r: 139, g: 38, b: 53, a: 1 });
  assert.deepEqual(parseColor('rgba(0, 0, 0, 0.5)'), { r: 0, g: 0, b: 0, a: 0.5 });
  assert.deepEqual(parseColor('rgb(10 20 30 / 50%)'), { r: 10, g: 20, b: 30, a: 0.5 });
  assert.deepEqual(parseColor('color(srgb 1 0.5 0 / 0.25)'), { r: 255, g: 127.5, b: 0, a: 0.25 });
  assert.deepEqual(parseColor('#8b2635'), { r: 139, g: 38, b: 53, a: 1 });
  assert.equal(parseColor('transparent')!.a, 0);
  assert.equal(parseColor('oklch(0.5 0.1 20)'), null, 'a colour not read is not guessed');
});

test('the title is written safely in any script, and the bounds hold', () => {
  assert.equal(pdfText('Ab'), '<FEFF00410062>');
  assert.equal(pdfText('é–𝑥'), '<FEFF00E92013D835DC65>', 'an accent, a dash and a letter outside the first plane');
  assert.ok(PDF_MAX_PAGES >= 40, 'room for the longest talk\'s notes');
  assert.throws(() => closePdf(new PdfFile(), 1, [], 'T'), /needs a page/);
});

test('a talk that is not there makes no PDF and opens nothing: it fails as the notes page does, with its reason', async () => {
  const { openNotesPdf } = await import('../src/ui/deck/notes-pdf.ts'), { NotesError } = await import('../src/ui/deck/handout.ts');
  const opened: string[] = [], win = { document: {}, location: { href: 'https://x.test/app/', replace: (u: string) => { opened.push(u); } } } as unknown as Window;
  await assert.rejects(openNotesPdf(Promise.resolve(null), win, undefined, { progress() {} }), (e: unknown) => e instanceof NotesError && e.why === 'no-talk');
  assert.deepEqual(opened, []);
});

test('letters set apart by the type\'s own letter-spacing are one word; a gap wider than that is a space between words', async () => {
  const { bytes } = await sample((d) => {
    d.font = LABEL; d.variation = ''; d.fillStyle = '#000'; d.spacing = 1.44;
    let x = 140;
    for (const ch of 'HV') { d.fillText(ch, x, 200); x += d.measureText(ch).width + 1.44; }
    x += d.measureText(' ').width + 1.44;
    for (const ch of 'PG') { d.fillText(ch, x, 200); x += d.measureText(ch).width + 1.44; }
  });
  const r = read(bytes), content = text(r.obj(Number(/\/Contents (\d+) 0 R/.exec(r.t)![1])).stream!);
  const gids = [...content.matchAll(/<([0-9A-F]{4})>/g)].map((m) => m[1]);
  assert.equal(gids.length, 5, 'H V, one space, P G: not a space between every letter');
});

test('a sheet the size of a sheet of paper to within a rounding is set on that paper, at its top; any other size keeps its own', async () => {
  const { paperFor } = await import('../src/ui/deck/pdf-draw.ts');
  assert.deepEqual(paperFor(612, 790.289), { w: 612, h: 792 }, 'the notes\' sheet is 790.3 pt of the 792');
  assert.deepEqual(paperFor(595.28, 841.2), { w: 595.276, h: 841.89 });
  assert.deepEqual(paperFor(139.5, 159), { w: 139.5, h: 159 }, 'the iPhone print dialog\'s sheet is its own');
  const { bytes } = await sample((d) => { d.fillStyle = 'rgb(0, 0, 0)'; d.fillRect(100, 50, 5, 5); }, { w: 816, h: 1053.7 });
  const r = read(bytes);
  assert.match(r.t, /\/MediaBox \[0 0 612 792\]/);
  assert.match(text(r.obj(Number(/\/Contents (\d+) 0 R/.exec(r.t)![1])).stream!), /^0\.75 0 0 -0\.75 -75 829\.5 cm/, 'the sheet\'s top stays at the page\'s top: 792 + 50 x 0.75 - ... (flip from the paper\'s height)');
});

test('a large shaded picture is written as a JPEG when that is much the smaller, a flat or small one stays lossless, and a JPEG that cannot be made changes nothing', async () => {
  const W = 300, H = 200;
  // (shaded: every pixel different, so it does not pack; flat: one colour, which packs to almost nothing)
  const shaded = new Uint8ClampedArray(W * H * 4), flat = new Uint8ClampedArray(W * H * 4).fill(255);
  for (let i = 0; i < W * H; i++) { shaded[i * 4] = (i * 7919) & 255; shaded[i * 4 + 1] = (i * 104729) & 255; shaded[i * 4 + 2] = (i * 15485863) & 255; shaded[i * 4 + 3] = 255; }
  const made = async (rgba: Uint8ClampedArray, w: number, h: number, jpeg?: (px: { w: number; h: number }) => Promise<Uint8Array | null>) => {
    const pdf = new PdfFile(), pagesId = pdf.reserve(), fonts = new PdfFonts(files, pdf);
    const d = new PdfDraw(fonts, { left: 0, top: 0, width: 400, height: 400 }, () => ({ w, h, rgba }));
    d.drawImage({} as CanvasImageSource, 10, 20, 100, 60);
    const page = await addPage(pdf, pagesId, d, jpeg ? { jpeg } : {});
    return read(closePdf(pdf, pagesId, [page], 'x'));
  };
  const small = async () => new Uint8Array(1000).fill(7);
  const r = await made(shaded, W, H, small);
  assert.match(r.t, /\/Filter \/DCTDecode/, 'a shaded picture whose JPEG is a fraction of its lossless size is a JPEG');
  assert.equal(r.obj(Number(/\/I1 (\d+) 0 R/.exec(r.t)![1])).stream!.length, 1000, 'the JPEG bytes are the stream, as they are');
  assert.doesNotMatch((await made(flat, W, H, async () => new Uint8Array(5000).fill(1))).t, /DCTDecode/, 'a flat picture packs smaller than its JPEG: it stays lossless');
  assert.doesNotMatch((await made(shaded, 100, 100, small)).t, /DCTDecode/, 'a picture under JPEG_MIN_PIXELS is not tried');
  assert.doesNotMatch((await made(shaded, W, H, async () => null)).t, /DCTDecode/, 'no JPEG: lossless');
  assert.doesNotMatch((await made(shaded, W, H)).t, /DCTDecode/, 'no JPEG maker: lossless');
});

// (a figure's picture goes into the PDF as it is: notes-svg-pdf.ts, owner 15 Dec 2026 "trying to print still crashes the phone")
/** A JPEG's first bytes as a browser writes them: SOI, an APP0, then the baseline frame header (SOF0) with its height, width and components. */
const jpegHead = (w: number, h: number, comps = 3): Uint8Array => new Uint8Array([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00, 0xff, 0xc0, 0x00, 0x11, 0x08, h >> 8, h & 255, w >> 8, w & 255, comps, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1, 0xff, 0xd9,
]);

test('a figure\'s JPEG is written into the PDF as it is, never decoded or encoded again, its fade as a soft mask the reader stretches smoothly', async () => {
  const jpeg = jpegHead(640, 400);
  assert.deepEqual(jpegInfo(jpeg), { w: 640, h: 400, comps: 3 });
  assert.equal(jpegInfo(new Uint8Array([0x89, 0x50, 0x4e, 0x47])), null, 'a PNG is not a JPEG');
  const mask = { w: 4, h: 2, rgba: new Uint8ClampedArray(32).map((_, i) => (i % 4 === 3 ? i * 7 : 255)) };
  const pdf = new PdfFile(), pagesId = pdf.reserve(), fonts = new PdfFonts(files, pdf);
  const d = new PdfDraw(fonts, { left: 0, top: 0, width: 400, height: 400 }, () => { throw new Error('a JPEG is never rasterized'); });
  d.save(); d.transform(0.5, 0, 0, 0.5, 10, 20); d.drawJpeg({ bytes: jpeg, w: 640, h: 400, comps: 3 }, 0, 0, 640, 400, mask); d.restore();
  const r = read(closePdf(pdf, pagesId, [await addPage(pdf, pagesId, d)], 'x'));
  const im = r.obj(Number(/\/I1 (\d+) 0 R/.exec(r.t)![1]));
  assert.match(im.dict, /\/Width 640 \/Height 400 \/ColorSpace \/DeviceRGB .*\/Filter \/DCTDecode/);
  assert.deepEqual([...im.stream!], [...jpeg], 'the JPEG\'s bytes are the stream, byte for byte');
  const sm = r.obj(Number(/\/SMask (\d+) 0 R/.exec(im.dict)![1]));
  assert.match(sm.dict, /\/Width 4 \/Height 2 \/ColorSpace \/DeviceGray .*\/Interpolate true/);
  assert.deepEqual([...sm.stream!], [21, 49, 77, 105, 133, 161, 189, 217], 'the mask is the alpha, one byte a pixel');
  const content = text(r.obj(Number(/\/Contents (\d+) 0 R/.exec(r.t)![1])).stream!);
  assert.match(content, /0\.5 0 0 0\.5 10 20 cm/, 'the figure is drawn in its own units');
});

test('a figure\'s lines are strokes with their width, caps, joins and dash, and a name\'s halo is its letters\' outline under them', async () => {
  const { bytes } = await sample((d) => {
    Object.assign(d, { strokeStyle: 'rgb(255, 0, 0)', lineWidth: 2, lineCap: 'round', lineJoin: 'bevel', dash: [3, 1] });
    d.beginPath(); d.moveTo(0, 0); d.bezierCurveTo(1, 2, 3, 4, 5, 6); d.stroke();
    d.font = LABEL; d.variation = ''; d.features = ''; d.lineJoin = 'round'; d.textStroke = true; d.strokeStyle = 'rgb(255, 255, 255)'; d.lineWidth = 3; d.fillText('Liver', 200, 200);
    d.textStroke = false; d.fillStyle = 'rgb(0, 0, 0)'; d.fillText('Liver', 200, 200);
  });
  const r = read(bytes), c = text(r.obj(Number(/\/Contents (\d+) 0 R/.exec(r.t)![1])).stream!);
  assert.match(c, /1 0 0 RG 2 w 1 J 2 j 4 M \[3 1\] 0 d 0 0 m 1 2 3 4 5 6 c S/);
  assert.match(c, /Tf 3 w 1 j 1 1 1 RG 1 Tr/, 'the halo is drawn as the letters\' outline, round at the corners');
  assert.equal((c.match(/TJ ET/g) ?? []).length, 2, 'the halo and the letters are two runs: the outline does not join the fill');
  assert.match(c, /Tf 0 Tr .*TJ ET$/m, 'the letters after a halo say they are filled: the render mode outlives the text object');
});

// (20 Dec, ascites stuck at 94%: the talk was laid up to 25 times with no word on the sheet; a whole limit of 150 s then cut it off, and its page laid it all again)
test('the laying says each page it lays and only creeps on the bar, fuller layings begin only within their time, and a laying given up on stops', () => {
  let t = 0;
  const heard: [number, string][] = [];
  const w = layWatch((d, words) => heard.push([d, words]), () => t);
  w.laying!(0, 'first');
  for (let n = 1; n <= 12; n++) { t += 900; w.sheet!(n); }
  assert.ok(w.spare!(), 'within its time a fuller laying may begin');
  w.laying!(1, 'better');
  for (let n = 1; n <= 12; n++) { t += 900; w.sheet!(n); }
  assert.ok(t >= LAY_SPARE_MS && !w.spare!(), 'past its time no other laying begins');
  for (let i = 1; i < heard.length; i++) assert.ok(heard[i]![0] >= heard[i - 1]![0], `the bar never goes back: ${heard[i - 1]![1]} then ${heard[i]![1]}`);
  assert.ok(heard.every(([d]) => d >= 0 && d < 1), 'the laying never fills the bar: the pages are still to be drawn');
  assert.equal(heard[1]![1], LAY_WORDS.page(2));
  assert.ok(heard.some(([, x]) => x === LAY_WORDS.better(1, 5)));
  const pages = heard.filter(([, x]) => /^Laying out page/.test(x)).map(([, x]) => Number(/\d+/.exec(x)![0]));
  assert.deepEqual(pages, [...pages].sort((a, b) => a - b), 'the page named never goes back');
  let stop = false;
  const s = layWatch(() => undefined, () => t, { stopped: () => stop });
  s.sheet!(1);
  stop = true;
  assert.throws(() => s.sheet!(2), /stopped/, 'a laying given up on stops at its next sheet');
});

test('a PDF that keeps moving is never cut off however long it takes; one that stops moving is given up on, and its laying told to stop', async () => {
  const win = { document: {}, location: { href: 'http://localhost/preview/' } } as unknown as Window;
  const deck = Promise.resolve(null);
  const wait = (ms: number): Promise<void> => new Promise((ok) => { setTimeout(ok, ms); });   // lint-ok raw-time: a test's own stand-in for a slow device
  let stopped: (() => boolean) | undefined;
  const make = (steps: number[]): PartsMake => ({
    page: async () => 'page', lay: async () => {},
    pdf: async (_h, _t, env) => { stopped = env.stopped; for (const ms of steps) { await wait(ms); env.progress(0.5, 'step'); } return new Uint8Array([1]); },
  });
  const said: string[] = [];
  const moving = await makePartsPdf([{ deck, figures: undefined }], win, { progress: (_d, w) => said.push(w), talk: 'x', title: 'X', quietMs: 80 }, make([40, 40, 40, 40]));
  assert.ok(moving, 'four steps of 40 ms each, 160 ms in all, past a quiet limit of 80 ms: made');
  assert.equal(said[0], LAY_WORDS.numbers, 'the sheet says the numbers are being worked out before anything is laid');
  assert.equal(stopped?.(), false);
  const stuck = await makePartsPdf([{ deck, figures: undefined }], win, { progress: () => undefined, talk: 'x', title: 'X', quietMs: 80 }, make([20, 200]));
  assert.equal(stuck, null, 'a step that never comes: given up on');
  assert.equal(stopped?.(), true, 'and its laying told to stop');
});
