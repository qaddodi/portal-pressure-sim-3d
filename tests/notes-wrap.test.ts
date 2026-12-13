// The wrap design of the Lecture notes (owner, 13 Dec 2026: he picked direction A, Wrap: the figure's edge melts into the paper with no box, and the words run down its right, each line stopping
// where the figure does; docs/approved/notes-wrap.md). Judged in node: the alpha and the outline over synthetic pictures (figures/wrap.ts), the SVG that carries them (figures/svg.ts), the
// geometry on Letter, A4 and the iPhone print dialog's sheet (notes-wrap.ts), and the sheets built from a stand-in of the notes tab's document (notes-pages.ts paginate).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROWS, figureAlpha, nameRects, parseColour, parseWrapAttr, wrapAttr, wrapRows } from '../src/ui/deck/figures/wrap.ts';
import { figureSvg } from '../src/ui/deck/figures/svg.ts';
import { AIR_MM, CHART_MM, FIG_SHARE, FIT_MM, MIN_TEXT_MM, plateFor, plateOf, roomOf } from '../src/ui/deck/notes-wrap.ts';
import { paginate, sheetBox } from '../src/ui/deck/notes-pages.ts';
import type { Item } from '../src/ui/shell/figure-image.ts';
import { Doc, El, all, block, el } from './notes-wrap-dom.ts';

const GROUND = [241, 236, 224] as const;
/** A picture w x h of the stage's ground with an ellipse of "organ" in it (centre cx,cy as fractions, radii rx,ry as fractions) and, if asked, a faint shading of the ground itself. */
function picture(w: number, h: number, e: { cx: number; cy: number; rx: number; ry: number } | null, shade = 0): { data: Uint8ClampedArray; w: number; h: number } {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, inside = e && ((x / w - e.cx) / e.rx) ** 2 + ((y / h - e.cy) / e.ry) ** 2 <= 1;
    const s = shade * (x / w);
    data.set(inside ? [226, 170, 150, 255] : [GROUND[0] - s, GROUND[1] - s, GROUND[2] - s, 255], i);
  }
  return { data, w, h };
}
const at = (a: Float32Array, w: number, x: number, y: number): number => a[y * w + x]!;

test('the figure keeps its own alpha: whole on what is drawn, nothing far from it, and no step between neighbours (no square, no harsh edge)', () => {
  const p = picture(144, 110, { cx: 0.42, cy: 0.5, rx: 0.3, ry: 0.32 }), a = figureAlpha(p, GROUND);
  assert.equal(at(a, 144, 60, 55), 1, 'the middle of the organ is whole');
  assert.equal(at(a, 144, 2, 2), 0, 'the corner of the ground is paper');
  assert.equal(at(a, 144, 140, 105), 0);
  let worst = 0;
  for (let y = 0; y < 110; y++) for (let x = 1; x < 144; x++) worst = Math.max(worst, Math.abs(at(a, 144, x, y) - at(a, 144, x - 1, y)));
  for (let x = 0; x < 144; x++) for (let y = 1; y < 110; y++) worst = Math.max(worst, Math.abs(at(a, 144, x, y) - at(a, 144, x, y - 1)));
  assert.ok(worst < 0.25, `the biggest step between two cells is ${worst.toFixed(2)} of the alpha`);
  // (the edge of the organ itself falls over several cells, never in one)
  const row = Array.from({ length: 144 }, (_, x) => at(a, 144, x, 55)), right = row.findLastIndex((v) => v > 0.99), gone = row.findIndex((v, x) => x > right && v < 0.02);
  assert.ok(gone - right >= 6, `from whole to nothing over ${gone - right} cells`);
});

test('a ground with a faint shading of its own is not drawn: only what differs from it is', () => {
  const a = figureAlpha(picture(144, 110, null, 9), GROUND);
  assert.equal(Math.max(...a), 0, 'no figure, no alpha');
  const b = figureAlpha(picture(144, 110, { cx: 0.5, cy: 0.5, rx: 0.2, ry: 0.2 }, 9), GROUND);
  assert.equal(at(b, 144, 72, 55), 1);
  assert.equal(at(b, 144, 5, 55), 0, 'the shaded ground far from the organ is paper');
});

test('the picture melts at its own edge too: an organ cut by the crop fades there, never ends in a straight line', () => {
  const a = figureAlpha(picture(144, 110, { cx: 0.0, cy: 0.5, rx: 0.5, ry: 0.4 }), GROUND);
  assert.ok(at(a, 144, 0, 55) < 0.2 && at(a, 144, 20, 55) > 0.95, 'near nothing at the very edge, whole a feather in');
  assert.ok(at(a, 144, 60, 0) < 0.2, 'and at the top');
});

test('the outline follows the figure row by row, and a name that stands out past it widens its rows', () => {
  const w = 144, h = 110, a = figureAlpha(picture(w, h, { cx: 0.35, cy: 0.5, rx: 0.3, ry: 0.35 }), GROUND), rows = wrapRows(a, w, h);
  assert.equal(rows.length, ROWS);
  const mid = rows[ROWS >> 1]!;
  assert.ok(mid > 0.55 && mid < 0.8, `the middle row ends at ${mid} of the width (the organ ends at 0.65 and its margin a little past)`);
  assert.ok(rows[2]! < mid && rows[ROWS - 3]! < mid, 'narrower toward the top and the foot');
  assert.ok(rows.every((v) => v >= 0 && v <= 1));
  // (a name at the right, rows 20 to 28 of 48: the rows hold it)
  const withName = wrapRows(a, w, h, [[0.7, 20 / ROWS, 0.95, 28 / ROWS]]);
  assert.equal(withName[24], 0.95);
  assert.equal(withName[10], rows[10]);
  assert.equal(wrapRows(figureAlpha(picture(w, h, null), GROUND), w, h).every((v) => v === 0), true, 'nothing drawn, no outline');
});

test('the names of a figure become rectangles in its own 0..1, rotated ones as their bounding box, and a faded or off-stage one is left out', () => {
  const stage = { x: 100, y: 50, w: 400, h: 300 };
  const t = (o: Partial<Extract<Item, { k: 'text' }>>): Item => ({ k: 'text', text: 'Portal vein', x: 300, y: 200, w: 80, font: 'normal 600 12px Inter', fill: '#000', halo: '#fff', haloW: 3, spacing: 0, rot: 0, alpha: 1, ...o });
  const [r] = nameRects([t({})], stage);
  assert.ok(r && Math.abs(r[0] - 0.5) < 1e-9 && Math.abs(r[2] - 0.7) < 1e-9 && r[1] < 0.5 && r[3] > 0.5, 'left 0.5, right 0.7, a line tall about the centre');
  assert.equal(nameRects([t({ alpha: 0.2 }), t({ x: 900 }), t({ text: ' ' })], stage).length, 0);
  const [q] = nameRects([t({ rot: Math.PI / 2 })], stage);
  assert.ok(q && q[3] - q[1] > 0.2 && q[2] - q[0] < 0.1, 'standing on its end');
});

test('colours the canvas hands back are read; the outline attribute round-trips and rejects anything else', () => {
  assert.deepEqual(parseColour('#f1ece0'), [241, 236, 224]);
  assert.deepEqual(parseColour('#abc'), [170, 187, 204]);
  assert.deepEqual(parseColour('rgb(241, 236, 224)'), [241, 236, 224]);
  assert.deepEqual(parseColour('rgba(241,236,224,1)'), [241, 236, 224]);
  assert.equal(parseColour('red'), null);
  const rows = [0, 0.5, 0.9, 1, ...Array.from({ length: 8 }, () => 0.7)];
  assert.deepEqual(parseWrapAttr(wrapAttr(rows)), rows);
  for (const bad of [null, '', '0.5', '0.5,x,0.6', Array.from({ length: 10 }, () => '1.5').join(','), Array.from({ length: 10 }, () => '0').join(',')]) assert.equal(parseWrapAttr(bad), null, String(bad));
});

const textItem: Item = { k: 'text', text: 'Portal vein', x: 120, y: 100, w: 70, font: 'normal 600 12px Inter', fill: '#222', halo: '#fff', haloW: 3, spacing: 0, rot: 0, alpha: 1 };
const FIG = { stage: { x: 0, y: 0, w: 700, h: 560 }, picture: 'data:image/jpeg;base64,AAAA', items: [textItem], label: 'Portal vein' };

test('the figure SVG masks only the picture, so its names stay real text, and carries the outline for the notes', () => {
  const svg = figureSvg({ ...FIG, wrap: { id: 'ncph-2', mask: 'data:image/png;base64,BBBB', rows: [0, 0.5, 0.8, 0.8, 0.8, 0.8, 0.8, 0.6, 0.4] } });
  assert.match(svg, /<mask id="fm-ncph-2" maskUnits="userSpaceOnUse" x="0" y="0" width="700" height="560" style="mask-type: alpha"><image href="data:image\/png;base64,BBBB"/);
  const img = /<image href="data:image\/jpeg[^>]*>/.exec(svg)![0];
  assert.match(img, /mask="url\(#fm-ncph-2\)"/, 'the picture wears the mask');
  assert.equal((svg.match(/mask="url/g) ?? []).length, 1, 'and nothing else does');
  assert.match(svg, /<text [^>]*>Portal vein<\/text>/, 'the name is text');
  assert.ok(svg.indexOf('<text') > svg.indexOf(img), 'laid over the picture, outside the mask');
  assert.deepEqual(parseWrapAttr(/data-wrap="([^"]*)"/.exec(svg)![1]), [0, 0.5, 0.8, 0.8, 0.8, 0.8, 0.8, 0.6, 0.4]);
  const two = figureSvg({ ...FIG, wrap: { id: 'a b<c', mask: 'data:image/png;base64,CC', rows: [0, 1, 1, 1, 1, 1, 1, 1] } });
  assert.match(two, /id="fm-abc"/, 'an id is made safe, and two figures of a page have two ids');
  assert.doesNotMatch(figureSvg(FIG), /mask|data-wrap/, 'a figure with no wrap is as before');
});

const BOXES = [['Letter', sheetBox('letter', false)], ['A4', sheetBox('a4', false)], ['iPhone dialog', sheetBox('letter', true)]] as const;
const hexagon = Array.from({ length: ROWS }, (_, r) => Math.round((0.55 + 0.38 * (1 - Math.abs(r - 23.5) / 24)) * 100) / 100);
const PROFILES: [string, number[]][] = [['even', Array.from({ length: ROWS }, () => 0.9)], ['hexagon', hexagon], ['spike', Array.from({ length: ROWS }, (_, r) => (r === 20 ? 1 : 0.6))],
  ['full', Array.from({ length: ROWS }, () => 1)]];

test('on every paper the figure leaves its chart beside it and the words never get narrower than a line, whatever the outline and the shape', () => {
  for (const [name, box] of BOXES) {
    const room = roomOf(box);
    for (const aspect of [0.85, 1.25, 1.9]) for (const [pn, rows] of PROFILES) {
      const g = plateOf(rows, aspect, room.w, room.h), tag = `${name} ${aspect} ${pn}`;
      assert.ok(g.figW + CHART_MM + 2 * AIR_MM <= room.w + 1e-6, `${tag}: the chart stands beside the figure (${g.figW.toFixed(1)} + ${CHART_MM} of ${room.w})`);
      assert.ok(g.figH <= FIG_SHARE * room.h + 1e-6 || g.figW === 40, `${tag}: no taller than its share of the sheet`);
      assert.ok(Math.abs(g.figW / g.figH - aspect) < 1e-9, `${tag}: its own shape`);
      assert.ok(Math.abs(g.steps.reduce((a, s) => a + s.h, 0) - g.figH) < 1e-6, `${tag}: the floats cover the figure's height, no more`);
      for (const s of g.steps) assert.ok(room.w - s.w >= MIN_TEXT_MM - 1e-6, `${tag}: a line is ${room.w - s.w} mm`);
      // (no line meets the figure: where the outline is, the float is as wide as the figure is there, plus the air, unless the line would be too narrow)
      let y = 0;
      for (const s of g.steps) {
        const r0 = Math.floor((y / g.figH) * ROWS), r1 = Math.min(ROWS - 1, Math.ceil(((y + s.h) / g.figH) * ROWS) - 1);
        const need = Math.min(room.w - MIN_TEXT_MM, Math.max(...rows.slice(r0, r1 + 1)) * g.figW + AIR_MM);
        assert.ok(s.w + 0.5 + 1e-6 >= need, `${tag}: at ${y.toFixed(1)} mm the float is ${s.w}, the figure ends at ${need.toFixed(1)}`);
        y += s.h;
      }
    }
  }
});

test('the hexagon is followed: its lines start at different places down the figure, widest at the middle; a flat outline is one step', () => {
  const room = roomOf(sheetBox('letter', false));
  const hex = plateOf(hexagon, 1.0, room.w, room.h), flat = plateOf(PROFILES[0]![1], 1.0, room.w, room.h);
  assert.ok(hex.steps.length >= 6, `${hex.steps.length} steps`);
  const widest = Math.max(...hex.steps.map((s) => s.w)), mid = hex.steps[Math.floor(hex.steps.length / 2)]!;
  assert.ok(mid.w >= widest - 3, 'widest at the middle');
  assert.ok(hex.steps[0]!.w < widest - 8, 'and starting nearer the page edge at the top');
  assert.equal(flat.steps.length, 1);
});

// ---- the plate of a block, and the sheets ----
const letter = roomOf(sheetBox('letter', false));
const asEl = (e: El): HTMLElement => e as unknown as HTMLElement;

test('a block with a wrap figure becomes a plate: the title across, the figure at the left, the words down its right in the mock\'s order, the chart and what is on screen under them', () => {
  const d = new Doc(), sec = block(d, { fig: {} });
  const plate = plateFor(asEl(sec.cloneNode(true)), letter) as unknown as El;
  assert.ok(plate.classList.contains('plate') && plate.classList.contains('slide'));
  const [head, body] = plate.children as [El, El];
  assert.deepEqual(head.children.map((c) => c.className || c.tagName), ['kick', 'h2']);
  assert.equal(body.className, 'plate-body');
  assert.match(body.vars['--fw']!, /mm$/); assert.match(body.vars['--fh']!, /mm$/);
  const [fig, text] = body.children as [El, El];
  assert.ok(fig.classList.contains('fig'));
  const kinds = text.children.map((c) => c.className.split(' ')[0]);
  const sp = kinds.filter((k) => k === 'plate-sp').length;
  assert.ok(sp >= 1 && kinds.slice(0, sp).every((k) => k === 'plate-sp'), 'the floats come first, so every line meets them');
  assert.deepEqual(kinds.slice(sp), ['line-say', 'say', 'ask', 'plate-aside', 'src']);
  assert.deepEqual(text.children.find((c) => c.className === 'plate-aside')!.children.map((c) => c.className.split(' ')[0]), ['screen', 'pic']);
  for (const s of text.children.filter((c) => c.className === 'plate-sp')) assert.ok(Number.parseFloat(s.vars.width!) >= 0 && Number.parseFloat(s.vars.height!) > 0);
  // (nothing is said twice or lost: every word of the block is in the plate once)
  assert.equal(all(plate).filter((e) => e.classList.contains('say')).length, 1);
  assert.equal(all(plate).filter((e) => e.classList.contains('screen')).length, 1);
});

test('no plate for a block with no figure, one whose figure has no outline, or a slide of many pictures', () => {
  const d = new Doc();
  assert.equal(plateFor(asEl(block(d)), letter), null);
  assert.equal(plateFor(asEl(block(d, { fig: { rows: '' } })), letter), null);
  assert.equal(plateFor(asEl(block(d, { fig: {}, pics: 6 })), letter), null);
});

function notes(d: Doc, blocks: El[]): El {
  const cover = el(d, 'header', 'cover', 160);
  const full = el(d, 'section', 'layout full', 0, cover, ...blocks, el(d, 'p', 'foot', 20));
  d.body.append(el(d, 'main', '', 0, full));
  return full;
}
const sheetsOf = (full: El): El[] => full.children[0]!.children;
const colsOf = (s: El): El => s.children.find((c) => c.className === 'cols')!;
const bandsOf = (s: El): El[] => s.children.filter((c) => c.classList.contains('band'));

test('each plate goes across the head of a sheet, the blocks after it fill the columns under it, and nothing runs over, on Letter, A4 and the iPhone dialog', () => {
  for (const [name, box] of BOXES) {
    const d = new Doc();
    const full = notes(d, [block(d, { fig: {}, say: 6 }), block(d, { say: 3 }), block(d, { fig: {}, say: 5 }), block(d, { fig: {}, say: 4 }), block(d, { say: 8 }), block(d, { say: 2 })]);
    const n = paginate(d as unknown as Document, asEl(full), { box, head: 'Talk', label: 'Lecture notes' });
    const sheets = sheetsOf(full);
    assert.equal(sheets.length, n);
    const plates = sheets.flatMap((s) => bandsOf(s).filter((b) => b.classList.contains('plate-band')));
    assert.equal(plates.length, 3, `${name}: the three figure blocks are plates`);
    for (const b of plates) assert.ok(b.children[0]!.classList.contains('plate'), `${name}: a plate band holds the plate`);
    sheets.forEach((s, i) => {
      for (const c of colsOf(s).children) assert.ok(c.scrollHeight <= c.clientHeight, `${name}: sheet ${i + 1} column holds ${c.scrollHeight} of ${c.clientHeight}`);
      assert.ok(colsOf(s).clientHeight * 25.4 / 96 >= FIT_MM - 1e-6 || !colsOf(s).children.some((c) => c.children.length), `${name}: a plate never runs off its sheet`);
      assert.equal(s.lastElementChild!.className, 'sheet-foot');
    });
    // (the plain block after the first plate sits in the columns of that plate's sheet; no plate's figure is in a column)
    const firstPlate = sheets.find((s) => bandsOf(s).some((b) => b.classList.contains('plate-band')))!;
    assert.ok(colsOf(firstPlate).children.some((c) => c.children.length), `${name}: the next block fills the columns under the plate`);
    for (const s of sheets) for (const c of colsOf(s).children) assert.equal(all(c).filter((e) => e.classList.contains('fig')).length, 0, `${name}: a plate's figure is never in a column`);
    // (every block is printed once)
    assert.equal(all(full).filter((e) => e.tagName === 'h2').length, 6, `${name}: six blocks, each title once`);
  }
});

test('a plate that fits no sheet is printed in the columns as before, with its figure, and nothing is lost', () => {
  const d = new Doc();
  const full = notes(d, [block(d, { fig: {}, say: 90 }), block(d, { fig: {}, say: 3 })]);
  paginate(d as unknown as Document, asEl(full), { box: sheetBox('letter', false), head: 'Talk' });
  const sheets = sheetsOf(full), plates = sheets.flatMap((s) => bandsOf(s).filter((b) => b.classList.contains('plate-band')));
  assert.equal(plates.length, 1, 'only the short one is a plate');
  const inCols = sheets.flatMap((s) => colsOf(s).children.flatMap(all));
  assert.equal(inCols.filter((e) => e.classList.contains('fig')).length, 1, 'the tall one keeps its figure in a column');
  assert.ok(inCols.filter((e) => e.classList.contains('say')).length >= 1);
  for (const s of sheets) for (const c of colsOf(s).children) assert.ok(c.scrollHeight <= c.clientHeight + 1e-6 || c.children.length === 1, 'no column runs over (a lone unit taller than a column stands alone, as always)');
});

test('the cover still opens page 1, and a plate may go under it when the columns keep their room', () => {
  const d = new Doc(), full = notes(d, [block(d, { fig: {}, say: 3 })]);
  paginate(d as unknown as Document, asEl(full), { box: sheetBox('letter', false) });
  const first = sheetsOf(full)[0]!;
  assert.deepEqual(bandsOf(first).map((b) => b.className), ['band', 'band plate-band']);
});

// ---- the page's rules, and the markup of a real talk ----
test('the print rules of a plate: floats, not shape-outside (Safari ignores it in print); the figure behind the words; no box round a figure', async () => {
  const { CSS } = await import('../src/ui/deck/handout.ts');
  assert.match(CSS, /\.full\.paged \.plate-sp \{ float: left; clear: left; \}/, 'one float a band of the figure\'s height');
  assert.doesNotMatch(CSS, /shape-outside/, 'Safari prints no shape-outside, so the lines are laid against the outline the notes\' own way');
  assert.match(CSS, /\.full\.paged \.plate \.fig \{ position: absolute; z-index: -1; left: 0; top: 0; width: var\(--fw\)/, 'the figure stands out of the flow, behind the words');
  assert.match(CSS, /\.full\.paged \.plate-body \{ position: relative; z-index: 0; min-height: var\(--fh\)/, 'its own stacking room, as tall as the figure');
  assert.match(CSS, new RegExp(`\\.full\\.paged \\.plate-aside \\{ margin-left: auto; width: ${CHART_MM}mm; \\}`), 'the chart keeps the width it always printed');
  const pic = /\.fig \.fig-pic \{([^}]*)\}/.exec(CSS)![1]!;
  assert.doesNotMatch(pic, /border-radius|background|border|box-shadow/, 'the figure has no box: its edge is the mask\'s');
  assert.doesNotMatch(CSS, /\.fig-pic \{[^}]*border-radius/);
});

test('over every talk, a block whose figure was drawn prints it where the plate looks for it: the first thing in the figure, in the top, with its outline', async () => {
  const { handoutHTML } = await import('../src/ui/deck/handout.ts');
  const { figureAsks } = await import('../src/ui/deck/figures/blocks.ts');
  const { builtinDecks, lazyDecks, loadBuiltin } = await import('../src/decks/registry.ts');
  const rows = Array.from({ length: ROWS }, () => 0.8);
  let blocks = 0;
  const ids = [...new Set([...builtinDecks().map((x) => x.id), ...lazyDecks().map((x) => x.id)])];
  for (const id of ids) {
    const d = (await loadBuiltin(id))!, asks = figureAsks(d);
    if (!asks.length) continue;
    const figures = new Map(asks.map((a) => [a.block, figureSvg({ ...FIG, wrap: { id: `${d.id}-${a.block}`, mask: 'data:image/png;base64,BB', rows } })]));
    const html = handoutHTML(d, [], '', undefined, figures);
    const found = html.match(/<div class="top">[^]*?<figure class="fig"><div class="fig-pic"><svg [^>]*data-wrap="[\d.,]+"/g) ?? [];
    assert.equal(found.length, asks.length, `${d.id}: every drawn figure sits in its block's top as a figure, a picture and its svg with the outline`);
    assert.equal(new Set(html.match(/<mask id="(fm-[^"]+)"/g)).size, asks.length, `${d.id}: each figure has an id of its own on the page`);
    blocks += asks.length;
  }
  assert.ok(blocks > 300, `${blocks} figures over the talks`);
});
