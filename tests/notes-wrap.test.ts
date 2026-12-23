// The wrap design of the Lecture notes (owner, 13 Dec 2026: he picked direction A, Wrap: the figure's edge melts into the paper with no box, and the words run down its right, each line stopping
// where the figure does; then "didn't wrap shit ... Has to be like a magazine": every block with a figure wraps, however long;
// docs/approved/notes-wrap.md). Judged in node: the alpha and the outline over synthetic pictures (figures/wrap.ts), the SVG that carries them (figures/svg.ts), the
// geometry on Letter (notes-wrap.ts), and the sheets built from a stand-in of the notes tab's document (notes-pages.ts paginate).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GROUND_FULL, GROUND_WHITE, ROWS, figureAlpha, nameRects, parseColour, parseWrapAttr, whitenGround, wrapAttr, wrapRows } from '../src/ui/deck/figures/wrap.ts';
import { figureSvg } from '../src/ui/deck/figures/svg.ts';
import {
  AIR_MM, BAND_MM, BODY_LINE_PT, FIG_STEPS, DC_LINES, HERO_ASPECT, KEY_MM, MAX_MEASURE_MM, MIN_MEASURE_MM,
  HERO_W_SHARE, CAP_MIN_MM, NAME_SIDE_RATIO, NUM_W_MM, SNAP_MM, colOf, dcRoom, figWMax, figShare, fill, nameSide, plateEls, plateOf, roomOf, storyOf,
  TRIM_ROWS, TRIM_SIDE, trimEmpty, CHART_SHARE, chartWidest,
} from '../src/ui/deck/notes-wrap.ts';
import { BALANCE_SLACK_MM, CAP_CROWDED, FREE_SHARE, OVERLEAF, PARTED, TRIES, gridShift, paginate, paginateIn, sheetBox, sheetScore } from '../src/ui/deck/notes-pages.ts';
import { joined } from '../src/ui/deck/notes-lay-base.ts';
import { GROW_MAX } from '../src/ui/deck/figures/grow.ts';
import { CSS } from '../src/ui/deck/handout.ts';
import type { Item } from '../src/ui/shell/figure-image.ts';
import { Doc, El, LINE_PX, all, block, el, para, sentences } from './notes-wrap-dom.ts';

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
// (a figure that carries a number: a bare whole-body picture with no number on it stays off the paper, figures/fit.ts)
const FIG_NUM = { stage: { x: 0, y: 0, w: 700, h: 560 }, picture: 'data:image/jpeg;base64,AAAA', items: [{ ...textItem, text: 'Portal vein 21.0' }], label: 'Portal vein' };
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

const BOXES = [['Letter', sheetBox()]] as const;
const hexagon = Array.from({ length: ROWS }, (_, r) => Math.round((0.55 + 0.38 * (1 - Math.abs(r - 23.5) / 24)) * 100) / 100);
const PROFILES: [string, number[]][] = [['even', Array.from({ length: ROWS }, () => 0.9)], ['hexagon', hexagon], ['spike', Array.from({ length: ROWS }, (_, r) => (r === 20 ? 1 : 0.6))],
  ['full', Array.from({ length: ROWS }, () => 1)]];

test('on every paper the figure is a journal\'s one-and-a-half-column figure and the words beside it keep one straight edge, clear of the widest it draws, never squeezed (design lead, 15 Dec)', () => {
  for (const [name, box] of BOXES) {
    const room = roomOf(box);
    for (const aspect of [0.85, 1.25, 1.9]) for (const [pn, rows] of PROFILES) for (const key of [false, true]) {
      const g = plateOf(rows, aspect, room.w, figShare(room.h), key), tag = `${name} ${aspect} ${pn}${key ? ' key' : ''}`;
      assert.ok(g.figW <= figWMax(room.w) + 1e-6, `${tag}: no wider than its share of the page (${g.figW.toFixed(1)} mm)`);
      assert.ok(g.figH <= figShare(room.h) + 1e-6, `${tag}: no taller than its share of the sheet`);
      assert.ok(Math.abs(g.figW / g.figH - aspect) < 1e-9, `${tag}: its own shape`);
      assert.ok(Math.abs(g.steps.reduce((a, s) => a + s.h, 0) - g.figH - (key ? KEY_MM : 0)) < 1e-6, `${tag}: the floats cover the figure (and its caption), no more`);
      // (one edge: the words beside the figure all start at the same x, its ink box and AIR_MM, never a staircase following its contour (his Circulation p3, Fig. 5))
      assert.equal(g.steps.length, 1, `${tag}: one straight edge (${g.steps.map((s) => s.w).join(' ')})`);
      const s = g.steps[0]!;
      assert.ok(room.w - s.w >= MIN_MEASURE_MM - 1e-6, `${tag}: a line beside the figure keeps ${MIN_MEASURE_MM} mm (${(room.w - s.w).toFixed(1)})`);
      assert.ok(Math.abs(s.w / SNAP_MM - Math.round(s.w / SNAP_MM)) < 1e-6, `${tag}: in whole ${SNAP_MM} mm steps`);
      assert.ok(Math.max(...rows) * g.figW + AIR_MM <= s.w + 1e-6, `${tag}: the words start at ${s.w}, ${AIR_MM} mm past the widest the figure draws`);
      assert.ok(s.w - (Math.max(...rows, key ? 1 : 0) * g.figW + AIR_MM) < SNAP_MM, `${tag}: and no further than a step past it`);
    }
  }
});

// ---- the plate of a block, and the sheets ----
const letter = roomOf(sheetBox());
const asEl = (e: El): HTMLElement => e as unknown as HTMLElement;
const dropEl = (e: HTMLElement): void => (e as unknown as El).remove();

test('a block with a wrap figure is a story: its plate has the title and key line across, the figure at the left and the floats beside it; the rest waits for the columns', () => {
  const d = new Doc(), sec = block(d, { fig: { aspect: HERO_ASPECT }, say: 6, kick: true });
  const s = storyOf(asEl(sec.cloneNode(true)))!;
  assert.ok(s, 'a story');
  assert.ok(s.hero, 'a block that opens a part with a wide figure is a hero');
  // (a figure near square never spans the page as a hero: it left the page's sides blank, the lobule on the 14 Dec proof; it stands beside the words)
  assert.equal(storyOf(asEl(block(d, { fig: { aspect: 1.25 }, say: 6, kick: true })))!.hero, false, 'a figure near square is not a hero');
  assert.equal(s.paras.length, 1);
  assert.deepEqual(s.after.map((e) => e.className.split(' ')[0]), ['screen', 'pic', 'src'], 'what is on screen, the chart and the sources go on under the plate');
  assert.equal(s.asks.length, 1);
  const { plate, head, body, text } = plateEls(s, plateOf(s.rows, s.aspect, letter.w, figShare(letter.h), s.key)) as unknown as Record<string, El>;
  assert.ok(plate!.classList.contains('plate') && plate!.classList.contains('slide'));
  assert.deepEqual(head!.children.map((c) => c.className || c.tagName), ['kick', 'h2', 'line-say'], 'the key line across, under the title');
  assert.match(body!.vars['--fw']!, /mm$/); assert.match(body!.vars['--fh']!, /mm$/);
  assert.ok(body!.children[0]!.classList.contains('fig'));
  const kinds = text!.children.map((c) => c.className.split(' ')[0]);
  const sp = kinds.filter((k) => k === 'plate-sp').length;
  assert.ok(sp >= 1 && kinds.slice(0, sp).every((k) => k === 'plate-sp'), 'the floats come first, so every line meets them');
  assert.deepEqual(kinds.slice(sp), [], 'nothing beside the figure until the words are filled');
});

test('the words beside the figure open with the case, then are filled sentence by sentence while they fit, then whole questions, the chart; the rest goes on in order, the broken paragraph first and marked as going on (the case never under the question: Sites 3, 14 Dec)', () => {
  const d = new Doc(), s = storyOf(asEl(block(d, { fig: {}, say: 9 })))!;
  const text = asEl(el(d, 'div', 'plate-text'));
  // (room for the key line and four sentences)
  const sentencesIn = (e: El): number => all(e).filter((x) => x.tagName === 'p').reduce((a, p) => a + (p.text ? p.text.split(/(?<=[.?!])\s+/).length : 0), 0);
  const rest = fill(s, text, () => sentencesIn(text as unknown as El) > 4, dropEl) as unknown as El[];
  assert.equal(sentencesIn(text as unknown as El), 4, 'four sentences beside the figure');
  assert.deepEqual(rest.map((e) => e.className), ['say cont', 'ask', 'pic', 'src']);
  assert.equal((text as unknown as El).children.filter((e) => !e.classList.contains('plate-sp'))[0]!.className, 'screen', 'the case opens the words beside the figure');
  assert.equal(sentencesIn(rest[0]!), 5, 'and the other five under it');
  const roomy = asEl(el(d, 'div', 'plate-text'));
  const all9 = fill(s, roomy, () => false, dropEl) as unknown as El[];
  assert.deepEqual(all9, [], 'with room, the whole block stands beside the figure');
  assert.deepEqual((roomy as unknown as El).children.map((e) => e.className.split(' ')[0]), ['screen', 'say', 'ask', 'pic', 'src'], 'in its order');
  // (room for the background, the question and the case, not the chart: the chart and the sources after it go on under the plate, never the sources before the chart)
  const some = asEl(el(d, 'div', 'plate-text'));
  const left = fill(s, some, () => all(some as unknown as El).some((e) => e.classList.contains('pic')), dropEl) as unknown as El[];
  assert.deepEqual(left.map((e) => e.className.split(' ')[0]), ['pic', 'src']);
  // (a case that does not fit beside the figure waits for the columns, and the box beside the figure still fills with the background: closed, it left 35 to 45% of the page blank beside
  // every plate (Sites 2, 3, 4 and 7, 14 Dec)); the question and the chart wait with the case, so it still comes before them
  const tight = asEl(el(d, 'div', 'plate-text'));
  const after = fill(s, tight, () => all(tight as unknown as El).some((e) => e.classList.contains('screen')) || sentencesIn(tight as unknown as El) > 4, dropEl) as unknown as El[];
  assert.equal(sentencesIn(tight as unknown as El), 4, 'the background fills beside the figure');
  assert.deepEqual(after.map((e) => e.className.split(' ')[0]), ['screen', 'say', 'ask', 'pic', 'src'], 'the case first under it, then the rest in its order');
});

test('no story for a block with no figure, or one whose figure has no outline', () => {
  const d = new Doc();
  assert.equal(storyOf(asEl(block(d))), null);
  assert.equal(storyOf(asEl(block(d, { fig: { rows: '' } }))), null);
});

test('the drop cap stays on the opening paragraph only: beside the figure, on the head of it a column breaks, never on the rest that goes on', () => {
  const d = new Doc(), sec = block(d, { fig: {}, say: 9 });
  all(sec).find((e) => e.className === 'say')!.children[0]!.className = 'lead';
  const s = storyOf(asEl(sec))!;
  assert.equal(s.lead, true, 'the story knows its first paragraph opens the words');
  const text = asEl(el(d, 'div', 'plate-text'));
  const sentencesIn = (e: El): number => all(e).filter((x) => x.tagName === 'p').reduce((a, p) => a + (p.text ? p.text.split(/(?<=[.?!])\s+/).length : 0), 0);
  const rest = fill(s, text, () => sentencesIn(text as unknown as El) > 3, dropEl) as unknown as El[];
  const beside = all(text as unknown as El).filter((e) => e.tagName === 'p');
  assert.deepEqual(beside.map((e) => e.className), ['lead'], 'the head beside the figure keeps it');
  assert.ok(rest[0]!.classList.contains('cont') && rest[0]!.children[0]!.className === '', 'the rest goes on without it');
  // (no room at all beside the figure: the whole paragraph goes on under the plate, and keeps it there)
  const none = fill(s, asEl(el(d, 'div', 'plate-text')), () => true, dropEl) as unknown as El[];
  assert.ok(!none[0]!.classList.contains('cont') && none[0]!.children[0]!.className === 'lead');
  const plain = storyOf(asEl(block(d, { fig: {}, say: 3 })))!;
  assert.equal(plain.lead, false);
});

test('beside the figure the opening paragraph opens with an initial three lines deep: the first three floats widened by its room, the letter set over them at the first line\'s start (rec 7)', () => {
  const d = new Doc(), sec = block(d, { fig: {}, say: 9 });
  all(sec).find((e) => e.className === 'say')!.children[0]!.className = 'lead';
  const s = storyOf(asEl(sec))!, room = roomOf(sheetBox());
  const g = plateOf(s.rows, s.aspect, room.w, figShare(room.h), s.key);
  const els = plateEls(s, g), body = els.body as unknown as El;
  const sentencesIn = (e: El): number => all(e).filter((x) => x.tagName === 'p').reduce((a, p) => a + (p.text ? p.text.split(/(?<=[.?!])\s+/).length : 0), 0);
  fill(s, els.text, () => sentencesIn(els.text as unknown as El) > 3, dropEl);
  const sps = (els.text as unknown as El).children.filter((c) => c.className === 'plate-sp');
  assert.equal(body.attrs['data-dc'], 'S', 'the plate draws the paragraph\'s own first letter');
  assert.equal(body.vars['--dc-x'], `${g.steps[0]!.w}mm`, 'at the first line\'s start');
  const mm = (v: string | undefined): number => Number.parseFloat(v ?? '0');
  // (the initial's room is its own letter's width, not one width for every letter: a wide P covered "ortal", 14 Dec proof)
  assert.ok(dcRoom('W') > dcRoom('S') && dcRoom('S') > dcRoom('I'), 'a wide letter takes more room than a narrow one');
  // (one float a line, as tall as the line in the line's own unit, so the floats and the lines never drift apart: a float rounded to the mm put the fourth line under the
  // widened third float, 14 Dec proof; its height in mm is data-h)
  let top = 0;
  for (const sp of sps) {
    const w = Number(sp.attrs['data-w']), h = Number(sp.attrs['data-h']), widened = top < DC_LINES * BAND_MM - 1e-6;
    assert.ok(h <= BAND_MM + 1e-3, 'a float is never taller than a line');
    if (h > BAND_MM - 1e-3) assert.equal(sp.vars.height, `${BODY_LINE_PT}pt`, 'a whole line\'s float is set in points, as the line is');
    assert.ok(Math.abs(mm(sp.vars.width) - (w + (widened ? dcRoom('S') : 0))) < 0.01, `the float at ${top.toFixed(1)} mm ${widened ? 'makes room for the initial' : 'is as it was'}`);
    top += h;
  }
  // (the letter never stands left of the lines under it: beside a figure that widens below its top, the lines under the initial were set out past it, 14 Dec proof)
  const dcs = sps.filter((sp) => 'data-dc-line' in sp.attrs), under = sps.find((sp) => !('data-dc-line' in sp.attrs));
  if (under) for (const sp of dcs) assert.ok(Number(sp.attrs['data-w']) >= Number(under.attrs['data-w']) - 1e-6, 'the initial\'s lines start no further left than the line under them');
  assert.ok(Math.abs(sps.filter((sp) => 'data-dc-line' in sp.attrs).reduce((a, sp) => a + Number(sp.attrs['data-h']), 0) - DC_LINES * BAND_MM) < 0.01, 'exactly the first three lines');
  // (no part of the paragraph beside the figure: no initial in the plate, the floats as they were)
  const els2 = plateEls(s, g);
  fill(s, els2.text, () => true, dropEl);
  assert.equal((els2.body as unknown as El).attrs['data-dc'], undefined);
  assert.equal(Number.parseFloat((els2.text as unknown as El).children.find((c) => c.className === 'plate-sp')!.vars.width!), g.steps[0]!.w);
});

test('the print copy of a figure loses the stage ground: ground-coloured pixels turn to paper white, the drawing keeps its colour, a smooth blend between (rec 8)', () => {
  const g = [242, 236, 224] as const;
  const px = new Uint8ClampedArray([...g, 255, g[0] - 4, g[1] - 3, g[2], 255, g[0] - 17, g[1] - 17, g[2] - 17, 255, 200, 120, 100, 255]);
  whitenGround(px, g);
  assert.deepEqual([...px.slice(0, 3)], [255, 255, 255], 'the ground is paper');
  assert.deepEqual([...px.slice(4, 7)], [255, 255, 255], 'and so is its own faint shading');
  assert.ok(px[8]! > g[0] - 17 && px[8]! < 255, 'a pixel between is blended');
  assert.deepEqual([...px.slice(12, 15)], [200, 120, 100], 'the drawing keeps its own colour');
  assert.ok(GROUND_WHITE === 6 && GROUND_FULL === 28);
});

test('a caption that is the figure\'s number alone keeps a narrow band clear under the figure; one with a lens key, a key\'s width', () => {
  const d = new Doc(), withKey = block(d, { fig: {} }), numOnly = block(d, { fig: {} });
  const cap = (b: El) => all(b).find((e) => e.className === 'fig-key')!;
  cap(withKey).append(el(d, 'span', 'fk-no', 0), el(d, 'span', 'fk-name', 0));
  cap(numOnly).append(el(d, 'span', 'fk-no', 0));
  assert.equal(storyOf(asEl(withKey))!.key, true);
  assert.equal(storyOf(asEl(numOnly))!.key, NUM_W_MM);
  const rows = Array.from({ length: ROWS }, () => 0.3), room = roomOf(sheetBox());
  const wide = plateOf(rows, 1.25, room.w, figShare(room.h), true), narrow = plateOf(rows, 1.25, room.w, figShare(room.h), NUM_W_MM);
  const tall = (g: typeof wide): number => g.steps.reduce((a, x) => a + x.h, 0);
  assert.ok(Math.abs(tall(narrow) - (narrow.figH + KEY_MM)) < 0.01 && Math.abs(tall(wide) - (wide.figH + KEY_MM)) < 0.01, 'both keep a line under the figure for the caption');
  assert.ok(wide.steps.at(-1)!.w >= wide.figW + AIR_MM - 1e-6, `the key's line, the figure's width with its key at the right, is clear of it (${wide.steps.at(-1)!.w} mm)`);
  assert.ok(narrow.steps.at(-1)!.w <= wide.steps.at(-1)!.w, `the number alone lends the words more room than a key (${narrow.steps.at(-1)!.w}, ${wide.steps.at(-1)!.w} mm)`);
});

test('a named caption under a small figure is set at least CAP_MIN_MM wide, in a second step of the words\' edge; a larger figure, a number alone and a bled figure keep theirs (17 Dec, kind L)', () => {
  const rows = Array.from({ length: ROWS }, () => 0.9), room = roomOf(sheetBox());
  const small = plateOf(rows, 1.25, room.w, 30, true), big = plateOf(rows, 1.25, room.w, figShare(room.h), true);
  assert.ok(small.figW < CAP_MIN_MM - 1, `the figure is small (${small.figW} mm)`);
  assert.equal(small.capW, CAP_MIN_MM, 'the caption is as wide as the least');
  assert.equal(small.steps.length, 2, 'the picture, then the caption: two steps');
  assert.ok(Math.abs(small.steps[0]!.h - small.figH) < 0.01 && small.steps[1]!.w >= CAP_MIN_MM + AIR_MM - 1e-6 && small.steps[1]!.w > small.steps[0]!.w, 'the caption\'s band is wider than the picture\'s');
  assert.ok(room.w - small.steps[1]!.w >= MIN_MEASURE_MM - 1e-6, 'the words beside the caption keep their measure');
  assert.equal(big.capW, 0, 'a figure wider than the least keeps its own width');
  assert.equal(plateOf(rows, 1.25, room.w, 30, NUM_W_MM).capW, 0, 'a number alone stays narrow');
  assert.equal(plateOf(rows, 1.25, room.w, 30, true, undefined, null, 4).capW, 0, 'a bled figure\'s caption is set in from its bled side');
});

test('a caption set across the plate (17 Dec, prehepatic p3 and p12) takes no room from the words: the float stack is the figure alone, and plateEls hands the caption back in its own row', () => {
  const d = new Doc(), b = block(d, { fig: {} });
  const rows = Array.from({ length: ROWS }, () => 0.5), room = roomOf(sheetBox());
  const inside = plateOf(rows, 1.25, room.w, figShare(room.h), true), across = plateOf(rows, 1.25, room.w, figShare(room.h), true, undefined, null, 0, true);
  assert.equal(across.steps.length, 1, 'the picture alone');
  assert.ok(Math.abs(across.steps[0]!.h - across.figH) < 0.01, 'no caption line under it');
  assert.ok(inside.steps.reduce((a, x) => a + x.h, 0) > across.steps[0]!.h, 'the caption beside the figure stood under it');
  const g = plateEls(storyOf(asEl(b))!, across, undefined, undefined, undefined, 'text') as unknown as Record<string, El | null>;
  assert.ok(g.cap && String(g.cap.className).includes('cap-row'), 'the caption row is its own element');
});

test('the notes\' CSS sets a caption as wide as its column under a figure narrower than it, and as wide as --cw under a plate\'s small figure', () => {
  assert.match(CSS, /\.cols:not\(\.lone\) \.col figure:is\(\.fig:not\(\.group\), \.pic\) > :is\(\.fig-key, \.pic-cap\) \{ width: var\(--colw/, 'a column figure\'s caption takes the column\'s width');
  assert.match(CSS, /\.plate-body\[data-cw\] \.fig > :not\(\.fig-pic\) \{ width: var\(--cw\)/, 'a plate\'s wider caption takes --cw');
});

function notes(d: Doc, blocks: El[]): El {
  const cover = el(d, 'header', 'cover', 160);
  const full = el(d, 'section', 'layout full', 0, cover, ...blocks, el(d, 'p', 'foot', 20));
  d.body.append(el(d, 'main', '', 0, full));
  return full;
}
const sheetsOf = (full: El): El[] => full.children[0]!.children;
const regionsOf = (s: El): El[] => s.children.filter((c) => c.className === 'cols');
const bandsOf = (s: El): El[] => s.children.filter((c) => c.classList.contains('band'));
const sentenceCount = (e: El): number => all(e).filter((x) => x.tagName === 'p' && !x.children.length && /Sentence number/.test(x.text)).reduce((a, p) => a + p.text.split(/(?<=[.?!])\s+/).length, 0);

test('every block with a figure wraps, however long, on Letter: its plate across the sheet, the rest in the columns under it; nothing runs over and nothing is lost', () => {
  for (const [name, box] of BOXES) {
    const d = new Doc();
    const says = [6, 3, 40, 5, 90, 8, 2];
    const figs = [true, false, true, true, true, false, false];
    const full = notes(d, says.map((n, i) => block(d, { say: n, ...(figs[i] ? { fig: {} } : {}) })));
    const n = paginate(d as unknown as Document, asEl(full), { box, head: 'Talk', label: 'Lecture notes' });
    const sheets = sheetsOf(full);
    assert.equal(sheets.length, n);
    const plates = sheets.flatMap((s) => bandsOf(s).filter((b) => b.classList.contains('plate-band')));
    // (the figures are a journal's one-and-a-half-column size since the outside reviews, 13 Dec: a block that comes when more than a quarter of a sheet is free and its plate
    // will not fit there is set in the columns, its figure a column wide (rec 1c); every other figure block is a plate, and each figure prints once)
    assert.ok(plates.length >= 3, `${name}: the figure blocks are plates, the 40- and 90-sentence ones too (${plates.length})`);
    assert.equal(all(full).filter((e) => e.classList.contains('fig')).length, 4, `${name}: each figure once`);
    for (const s of sheets) for (const r of regionsOf(s)) for (const c of r.children) {
      assert.ok(c.scrollHeight <= c.clientHeight + 0.5, `${name}: a column holds ${c.scrollHeight} of ${c.clientHeight}`);
    }
    sheets.forEach((s) => assert.equal(s.lastElementChild!.className, 'sheet-foot'));
    assert.equal(all(full).filter((e) => e.tagName === 'h2').length, 7, `${name}: seven blocks, each title once`);
    assert.equal(sentenceCount(full), says.reduce((a, b) => a + b, 0), `${name}: every sentence of the background printed once`);
    assert.equal(all(full).filter((e) => e.classList.contains('screen')).length, 7, `${name}: what is on screen, once a block`);
  }
});

test('a plate under a sheet\'s columns closes them balanced: the region above it is set to a height and its two columns end level', () => {
  const d = new Doc();
  // (a wide figure whose drawing reaches its edge: the plate rule (plateHolds) lets it stand under a short block on page 1)
  const full = notes(d, [block(d, { say: 1 }), block(d, { fig: { aspect: 1.7, rows: Array(48).fill(1).join(',') }, say: 3 })]);
  paginate(d as unknown as Document, asEl(full), { box: sheetBox(), head: 'Talk' });
  const first = sheetsOf(full)[0]!;
  const kinds = first.children.map((c) => c.className);
  const at = kinds.indexOf('band plate-band');
  // (since 17 Dec the plate's few words stand beside its figure, so no region of columns follows it: the region above it is what closes balanced)
  assert.ok(at > 0 && kinds[at - 1] === 'cols', `the plate stands under a region of columns on page 1: ${kinds.join(', ')}`);
  const above = first.children[at - 1]!;
  assert.match(above.vars.height ?? '', /mm$/, 'the region above is set to its balanced height');
  const [a, b] = above.children.map((c) => c.scrollHeight) as [number, number];
  assert.ok(Math.max(a, b) <= above.clientHeight + 0.5, 'both columns fit it');
  assert.ok(above.clientHeight - Math.max(a, b) < BALANCE_SLACK_MM * 96 / 25.4 + 1e-6, 'and it is no taller than the taller column needs, to the balance slack');
});

test('a figure is made smaller when that keeps its whole block on the sheet, never narrower than the plate rule allows (lines beside it at most 112 mm); one that cannot be kept is not made smaller for it', () => {
  const box = sheetBox(), room = roomOf(box);
  const want = Math.min(figShare(room.h), figWMax(room.w) / 1.25), fullW = want * 1.25;
  const lay = (picH: number) => {
    // (words enough for a full plate: a block of few words is a column plate, notes-wrap.ts SHORT_CHARS)
    const d = new Doc(), full = notes(d, [block(d, { fig: {}, say: 19, picH })]);
    full.children.shift();   // (no cover: the plate opens a sheet of its own)
    paginate(d as unknown as Document, asEl(full), { box });
    const sheets = sheetsOf(full), body = all(full).find((e) => e.className === 'plate-body')!;
    const onPlateSheet = all(sheets.find((s) => all(s).includes(body))!).some((e) => e.classList.contains('pic'));
    return { figW: Number.parseFloat(body.vars['--fw']!), onPlateSheet };
  };
  const roomy = lay(190);
  // (a figure whose words end above its foot is set to their depth, never under the last of FIG_STEPS of its size: notes-pages.ts SNUG_TRIES)
  const snug = FIG_STEPS.at(-1)! * fullW - 0.1;
  // (a plate with room may grow past the one-column figure, to the widest the page allows: notes-pages.ts plateShare)
  assert.ok(roomy.figW <= figWMax(room.w, HERO_W_SHARE) + 0.1 && roomy.figW >= snug && roomy.onPlateSheet, `with room, the figure (${roomy.figW.toFixed(1)} of ${fullW.toFixed(1)} mm) and the chart under it`);
  // (a chart that fits with its Sources line under it: the line keeps with it (L3, 15 Dec); at 450 px only the chart fitted; at 500 px the figure steps down to its least, its Sources line alone overleaf)
  const tight = lay(450);
  // (in every version, whatever its scale: never so narrow that the words beside its widest line (the outline reaches 0.9 of its width) run past MAX_MEASURE_MM (design lead, 14 Dec))
  const least = (room.w - AIR_MM - MAX_MEASURE_MM) / 0.9;
  assert.ok(tight.figW < roomy.figW - 1 && tight.figW >= least - 0.01, `a smaller figure (${tight.figW.toFixed(1)} of ${fullW.toFixed(1)} mm, least ${least.toFixed(1)}) keeps the chart on its sheet`);
  assert.ok(tight.onPlateSheet);
  const never = lay(700);
  assert.ok(never.figW >= snug && !never.onPlateSheet, 'a chart no size can keep: the figure is not made smaller for it, the chart on the next sheet');
});

test('a chart never breaks from its caption: a chart taller than a column still keeps its number under it', () => {
  for (const [name, box] of BOXES) {
    const d = new Doc(), b = block(d, { say: 2 });
    const pic = all(b).find((e) => e.className === 'pic')!;
    pic.h = 0;
    pic.append(el(d, 'svg', '', 880), el(d, 'p', 'pic-cap', 40));
    const full = notes(d, [b]);
    paginate(d as unknown as Document, asEl(full), { box });
    const caps = all(full).filter((e) => e.className === 'pic-cap');
    assert.equal(caps.length, 1, name);
    assert.ok(caps[0]!.parentElement!.children.some((c) => c.tagName === 'svg'), `${name}: the caption stands with its chart`);
  }
});

test('a question never breaks from its answer between columns', () => {
  for (const [name, box] of BOXES) {
    const d = new Doc();
    const full = notes(d, [3, 40, 12, 7, 25].map((n, i) => block(d, { say: n, ...(i % 2 ? {} : { fig: {} }) })));
    paginate(d as unknown as Document, asEl(full), { box });
    const asks = all(full).filter((e) => e.classList.contains('ask'));
    assert.equal(asks.length, 5, `${name}: five questions`);
    for (const a of asks) assert.deepEqual(a.children.map((c) => c.className), ['lbl', 'q', 'a'], `${name}: label, question and answer together`);
  }
});

test('under a tall opening page 1 still holds the first block: a plate that keeps the plate rule, or where none can, the block in the columns with its figure a column wide; never the cover alone', () => {
  const box = sheetBox(), room = roomOf(box);
  for (const cover of [600, 300]) {
    const d = new Doc(), full = notes(d, [block(d, { fig: {}, say: 3 })]);
    full.children[0]!.h = cover;
    paginate(d as unknown as Document, asEl(full), { box });
    const page1 = all(sheetsOf(full)[0]!), body = page1.find((e) => e.className === 'plate-body');
    if (body) {
      const fw = Number.parseFloat(body.vars['--fw']!);
      assert.ok(room.w - 0.9 * fw - AIR_MM <= MAX_MEASURE_MM + 0.01, `cover ${cover} px: the plate keeps the rule (${fw.toFixed(1)} mm)`);
    } else {
      const fig = page1.find((e) => e.classList.contains('fig'));
      assert.ok(fig && fig.closest('.col') && !fig.style.getPropertyValue('width'), `cover ${cover} px: the block in the columns on page 1, its figure a column wide`);
    }
    assert.ok(page1.some((e) => e.tagName === 'h2'), `cover ${cover} px: page 1 is never the cover alone`);
  }
});

test('a plate that lays out a little taller than its room was worked out to be takes the largest size that fits, never prints its figure in a column', () => {
  const box = sheetBox();
  // (covers that leave a plate room for the least size the plate rule allows: a cover that leaves less sets the block in the columns, the test above)
  for (const [over, cover] of [[30, 300], [60, 260], [60, 300]] as const) {
    const d = new Doc();
    d.bodyOver = over;   // (the browser lays the plate taller than the estimate made from its head)
    const full = notes(d, [block(d, { fig: {}, say: 12 })]);
    full.children[0]!.h = cover;
    paginate(d as unknown as Document, asEl(full), { box });
    const body = all(full).find((e) => e.className === 'plate-body');
    assert.ok(body && all(sheetsOf(full)[0]!).includes(body), `${over} px over, cover ${cover} px: a plate on page 1`);
  }
});

test('a sheet the next plate leaves ends balanced: its last columns level, never the case and the chart down one column beside an empty one', () => {
  const d = new Doc();
  const full = notes(d, [block(d, { fig: {}, say: 10, picH: 190 }), block(d, { fig: {}, say: 3, picH: 190 })]);
  paginate(d as unknown as Document, asEl(full), { box: sheetBox() });
  const sheets = sheetsOf(full);
  assert.ok(sheets.length >= 2, 'the second plate opens the next sheet');
  const last = sheets[0]!.children.filter((c) => c.className === 'cols').at(-1)!;
  // (set to a height, level, under which the sheet ends; or the next block goes on in them (more than FREE_SHARE of the sheet was free): never a column left empty beside the chart)
  assert.ok(last.children.every((c) => c.children.length > 0), 'both of the last columns hold something');
  assert.ok(last.vars.height || all(last).some((e) => e.tagName === 'h2'), 'they are set to a height, or the next block goes on in them');
});

test('with no room for its plate, a block goes on in the columns there with its figure a whole column wide, never shrunk to a thumbnail, rather than open a new sheet under a blank third (run10, "those still suck")', () => {
  for (const say of [11, 12, 13]) {
    const d = new Doc(), full = notes(d, [block(d, { say }), block(d, { fig: {}, say: 3, picH: 190 })]);
    paginate(d as unknown as Document, asEl(full), { box: sheetBox(), head: 'Talk' });
    const fig = all(full).find((e) => e.classList.contains('fig'))!, plated = all(sheetsOf(full)[0]!).some((e) => e.className === 'plate-body');
    // (the plate on the first sheet with a smaller figure; where even its least does not fit, the block goes on in the columns there with its figure a whole column wide, never shrunk)
    assert.ok(plated || (fig.closest('.col') && !fig.style.getPropertyValue('width')), `${say} sentences before it: a plate on the first sheet or a column-wide figure, not a second sheet under a blank third`);
  }
  // (with the sheet nearly full (under FREE_SHARE of it free), the sheet ends balanced and the plate opens the next one, as before)
  const d = new Doc(), full = notes(d, [block(d, { say: 23 }), block(d, { fig: {}, say: 3, picH: 190 })]);
  paginate(d as unknown as Document, asEl(full), { box: sheetBox(), head: 'Talk' });
  assert.equal(all(full).filter((e) => e.className === 'plate-body').length, 1);
  assert.ok(FREE_SHARE === 0.08);
});

test('a chart too tall for what is left of a column waits for the head of the next one, its own block\'s words going on past it, never the next block\'s heading; charts keep their order', () => {
  const d = new Doc(), b = block(d, { say: 2, picH: 0 }), b2 = block(d, { say: 2, picH: 0 });
  const pic = all(b).find((e) => e.className === 'pic')!, pic2 = all(b2).find((e) => e.className === 'pic')!;
  // (the chart stands apart from the top, as the rest of a plate leaves it in the columns)
  pic.remove(); pic2.remove();
  pic.append(el(d, 'svg', '', 300), el(d, 'p', 'pic-cap', 20)); pic2.append(el(d, 'svg', '', 60), el(d, 'p', 'pic-cap', 20));
  const top = all(b).find((e) => e.className === 'top')!;
  top.parentElement!.insertBefore(pic, top.nextElementSibling); b2.insertBefore(pic2, all(b2).find((e) => e.className === 'top')!.nextElementSibling);
  const filler = block(d, { say: 16 }), head2 = all(b2).find((e) => e.tagName === 'h2')!;
  const full = notes(d, [filler, b, b2, block(d, { say: 30 })]);
  paginate(d as unknown as Document, asEl(full), { box: sheetBox() });
  const caps = all(full).filter((e) => e.className === 'pic-cap');
  const at = (e: El) => all(full).indexOf(e);
  assert.ok(at(caps[0]!) < at(caps[1]!), 'the first chart still prints before the second');
  const col = caps[0]!.closest('.col')!;
  assert.equal(col.parentElement!.children.indexOf(col) > 0 || sheetsOf(full).indexOf(col.closest('.sheet')!) > 0, true, 'the tall chart moved on');
  // (only its own block's words go on past it: the next block's heading prints after it, never before, where the chart would read as the next block's (Varices 8, 13 Dec))
  assert.ok(at(head2) > 0 && at(caps[0]!) < at(head2), 'the chart prints before the next block\'s heading');
});

test('the white space: over many talks on Letter, A4 and the iPhone sheet, sheets end full; nine in ten leave at most 12% of the page empty, none but the last a quarter (critique 13 Dec, rec 1d)', () => {
  let seed = 7;
  const rnd = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [name, box] of BOXES) {
    const empty: number[] = [];
    for (let t = 0; t < 20; t++) {
      const d = new Doc();
      const blocks = Array.from({ length: 12 }, () => block(d, { say: 2 + Math.floor(rnd() * 12), ...(rnd() < 0.7 ? { fig: {} } : {}), picH: rnd() < 0.3 ? 0 : 150 + rnd() * 120 }));
      blocks.forEach((b, i) => { all(b).find((e) => e.tagName === 'h2')!.text = `Block ${i}`; });
      const full = notes(d, blocks);
      paginate(d as unknown as Document, asEl(full), { box, head: 'Talk' });
      // (each block prints once: a sheet that laid plates was once taken for one that laid nothing, and its blocks printed again on the next sheet, 13 Dec)
      const titles = sheetsOf(full).flatMap((s) => all(s)).filter((e) => e.tagName === 'h2' && e.text.startsWith('Block ')).map((e) => e.text);
      assert.deepEqual([...titles].sort(), blocks.map((_, i) => `Block ${i}`).sort(), `${name}, talk ${t}: every block prints once`);
      for (const s of sheetsOf(full).slice(0, -1)) {
        // (the room under the last line of each column, over the sheet's two columns of its full inner height)
        const free = regionsOf(s).flatMap((r) => r.children).reduce((a, c) => a + Math.max(0, c.clientHeight - c.scrollHeight), 0);
        empty.push(free / (2 * Number(s.attrs['data-inner'] ?? 900)));
      }
    }
    empty.sort((a, b) => a - b);
    const p90 = empty[Math.floor(empty.length * 0.9)]!;
    assert.ok(p90 <= 0.125, `${name}: nine sheets in ten at most 12% empty (the tenth worst ${(100 * p90).toFixed(0)}%)`);
    assert.ok(empty.at(-1)! <= 0.25, `${name}: no sheet but the last a quarter empty (worst ${(100 * empty.at(-1)!).toFixed(0)}%)`);
  }
});

test('a sheet whose charts wait for the columns under its next plate is not taken for an empty one: no block prints twice (13 Dec, ten-years and five more talks)', () => {
  // (what is left after such a sheet begins with the chart that waited, the very unit the sheet began with, and was as long as what it began from: the sheet passed for one that laid
  // nothing and its two plates printed again on the next sheet; these eight blocks on A4 and the iPhone sheet did that)
  for (const box of [sheetBox()]) {
    let seed = 56;
    const rnd = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const d = new Doc();
    const blocks = Array.from({ length: 8 }, () => block(d, { say: 2 + Math.floor(rnd() * 12), ...(rnd() < 0.7 ? { fig: {} } : {}), picH: rnd() < 0.3 ? 0 : 150 + rnd() * 120 }));
    blocks.forEach((b, i) => { all(b).find((e) => e.tagName === 'h2')!.text = `Block ${i}`; });
    const full = notes(d, blocks);
    paginate(d as unknown as Document, asEl(full), { box, head: 'Talk' });
    const titles = sheetsOf(full).flatMap((s) => all(s)).filter((e) => e.tagName === 'h2' && e.text.startsWith('Block ')).map((e) => e.text);
    assert.deepEqual(titles, blocks.map((_, i) => `Block ${i}`), 'each block prints once, in order');
  }
});

test('the cover still opens page 1, and a plate goes under it', () => {
  const d = new Doc(), full = notes(d, [block(d, { fig: {}, say: 3 })]);
  paginate(d as unknown as Document, asEl(full), { box: sheetBox() });
  const first = sheetsOf(full)[0]!;
  assert.deepEqual(bandsOf(first).map((b) => b.className), ['band', 'band plate-band']);
});

test('a chart is trimmed to what it draws: its ground ends under its last mark, so no empty band stands under a chart (magazine samples, 14 Dec)', () => {
  const d = new Doc(), b = block(d, { say: 3, picH: 120 });
  const pic = all(b).find((e) => e.className === 'pic')!, svg = el(d, 'svg', '', 120);
  svg.setAttribute('viewBox', '0 0 300 200');
  // (the drawing inside the box across, so only its foot is cut; the bottom keeps CHART_PAD, 4, under the lowest mark, more than TRIM_AIR: the rounded box never cuts it, 51bbcd323)
  (svg as unknown as { getBBox: () => { x: number; y: number; width: number; height: number } }).getBBox = () => ({ x: 10, y: 4, width: 280, height: 120 });
  pic.append(svg);
  const full = notes(d, [b]);
  paginate(d as unknown as Document, asEl(full), { box: sheetBox() });
  assert.equal(svg.getAttribute('viewBox'), '0.00 0.00 300.00 128.00', 'from its top to four units under its lowest mark');
  assert.equal(svg.vars['aspect-ratio'], '300.00 / 128.00', 'and its box as tall as that');
});

// ---- the page's rules, and the markup of a real talk ----
test('the print rules of a plate: floats, not shape-outside (Safari ignores it in print); the figure behind the words; no box round a figure; the words hyphenated', async () => {
  const { CSS } = await import('../src/ui/deck/handout.ts');
  // (each float's shape is its own box, said outright: Chromium otherwise sets the lines beside a narrow float to the width of a wider float stacked under it, 14 Dec proof;
  // the box is what Safari uses anyway, so nothing hangs on a shape Safari would not print)
  assert.match(CSS, /\.full\.paged \.plate-sp \{ float: left; clear: left; shape-outside: inset\(0\); \}/, 'one float a band of the figure\'s height, shaped as its box');
  assert.doesNotMatch(CSS, /shape-outside: (?!inset\(0\))/, 'Safari prints no shape-outside, so the lines are laid against the outline the notes\' own way');
  assert.match(CSS, /\.full\.paged \.plate \.fig \{ position: absolute; z-index: -1; left: 0; top: 0; width: var\(--fw\)/, 'the figure stands out of the flow, behind the words');
  assert.match(CSS, /\.full\.paged \.plate-body \{ position: relative; z-index: 0; display: flow-root; min-height: var\(--fh\)/, 'its own stacking room, as tall as the figure, holding its floats');
  // (the words break only at the soft hyphens notes-type.ts makes (3 letters each side, never in an abbreviation, a name or a number and its unit), so the reading text is
  // hyphens: manual, never the browser's own auto breaks (wording ruling, 15 Dec routing section 7))
  assert.match(CSS, /:is\(\.say, \.ask\) \{ -webkit-hyphens: manual; hyphens: manual;/, 'the words hyphenated at the made breaks only');
  assert.doesNotMatch(CSS, /hyphens: auto/, 'no browser-chosen breaks');
  // (the first box beside the figure opens at its top: a margin on it collapsed through the words' box and moved the box and its floats down, so a case that opened the words ran the
  // plate past its figure and waited for the columns (hvpg 8, 15 Dec); a case's rules stand beside the figure, never across it)
  assert.match(CSS, /\.full\.paged \.plate-text > \.plate-sp \+ :not\(\.plate-sp\) \{ margin-top: 0; \}/, 'no margin opens the words beside a figure');
  assert.match(CSS, /\.full\.paged \.plate-text \.screen \.case \{ display: flow-root; \}/, 'a case beside a figure is a box of its own');
  const pic = /\.fig \.fig-pic \{([^}]*)\}/.exec(CSS)![1]!;
  assert.doesNotMatch(pic, /border-radius|background|border|box-shadow/, 'the figure has no box: its edge is the mask\'s');
  assert.doesNotMatch(CSS, /\.fig-pic \{[^}]*border-radius/);
  // (the plate's rules come after the paper's, so its type is not overridden by a rule of the same weight)
  assert.ok(CSS.lastIndexOf('.full.paged .plate-text .say {') > CSS.lastIndexOf('.full.paged .slide .say {'), 'the plate\'s rules follow the paper\'s');
});

test('the magazine page (owner 13 Dec: "Make notes better magazine like"): a journal opening, a drop cap on the opening words only, numbered figures, ruled heads, folios and columns', async () => {
  const { CSS } = await import('../src/ui/deck/handout.ts');
  // (the opening as the magazine samples he approved, 14 Dec: a running head over a hairline, the title very large, a step smaller for a longer title, never shrunk to fit)
  assert.match(CSS, /\.full\.paged \.cover :is\(\.eyebrow, \.meta\) \{ grid-row: 1;[^}]*border-bottom: \.5pt solid var\(--rule\)/, 'the opening\'s running head over a hairline');
  assert.match(CSS, /\.full\.paged \.cover h1 \{[^}]*font-size: 58pt;/, 'its title very large, in Inter (his pick on the outside reviews, 13 Dec)');
  assert.match(CSS, /\.full\.paged \.cover\.long h1 \{ font-size: 44pt;/);
  const { titleSize } = await import('../src/ui/deck/handout.ts');
  assert.equal(titleSize('The portal circulation'), '', 'a title that fits one line at 58 pt keeps it');
  assert.equal(titleSize('Measuring HVPG and PPG'), ' long', 'capitals are wider: a title of capitals takes the step down to stay on one line');
  assert.equal(titleSize('Sites and causes of portal hypertension'), ' longer');
  assert.match(CSS, /\nh1, h2 \{ font-weight: 600; \}/, 'titles and heads in the sans: no display face on them');
  assert.doesNotMatch(CSS, /\.dialog/, 'no other sheet: the iPhone dialog\'s smaller opening is gone');
  assert.match(CSS, /\.full\.paged \.cover-top, \.full\.paged \.cover-top > div \{ display: contents; \}/, 'the opening set in the journal\'s order by its grid');
  assert.match(CSS, /\.full\.paged \.say:not\(\.cont\) > p\.lead:first-child::first-letter \{ float: left;[^}]*font-size: 51\.6pt; line-height: 36pt;/,
    'the drop cap three lines deep, never on a paragraph that goes on');
  assert.match(CSS, /\.full\.paged \.plate-body\[data-dc\]::before \{ content: attr\(data-dc\); position: absolute; left: var\(--dc-x\);/, 'beside the figure, the plate draws the initial');
  assert.match(CSS, /:is\(\.fig-key, \.pic-cap\) (?:\.fk-no|:is\(\.fk-no, \.tk-no\)) \{[^}]*color: var\(--accent\)/, 'the figure\'s number in its caption, in the accent');
  assert.match(CSS, /\.fig-key \.fk-bar \{[^}]*border-radius: \.7mm;/, 'a key\'s colour bar rounded at both ends: no square corner on the page');
  assert.match(CSS, /\.paged \.sheet-head \{[^}]*border-bottom: \.5pt solid var\(--rule\)/, 'the running head over a hairline');
  assert.match(CSS, /\.paged \.sheet-foot \.n \{ font-size: 7\.6pt; font-weight: 500;[^}]*\}\s+\.paged \.sheet-foot \.n b \{[^}]*font-weight: 600; color: var\(--ink\); \}/,
    'the folio in Inter, as the heads are: the page number dark, the talk\'s name beside it light');
  assert.match(CSS, /\.paged \.sheet:nth-child\(odd\) \.sheet-foot \{ flex-direction: row-reverse; \}/, 'the folio at the outer edge of a spread');
  assert.doesNotMatch(CSS, /\.col \+ \.col:not\(:empty\) \{[^}]*border-left/, 'no rule between the columns: the samples part them with air');
  assert.match(CSS, /\.full\.paged \.plate-text \.say:not\(\.cont\) > p\.lead:first-child::first-letter \{ float: none;/,
    'beside the figure a raised initial: a floated cap cannot rise above the floats that trace the figure, and took the words under it');
  assert.ok(CSS.lastIndexOf('.plate-text .say:not(.cont) > p.lead') > CSS.lastIndexOf('.full.paged .say:not(.cont) > p.lead:first-child::first-letter'), 'after the drop cap rule');
  assert.doesNotMatch(CSS, /font-weight: (700|bold)/, 'weights on the ladder');
});

test('two voices (critique 13 Dec, recs 3, 4, 9, 11 to 13; his pick: serif): the reading text in the display face at its text size, the rest Inter; one accent ink for labels; said once', async () => {
  const { CSS, handoutHTML } = await import('../src/ui/deck/handout.ts');
  const { PAPER_VARS } = await import('../src/ui/deck/notes-wait.ts');
  assert.match(CSS, /\.full\.paged \.slide \.say \{[^}]*font-family: 'Fraunces'[^}]*font-size: 10pt; line-height: 13\.2pt; font-variation-settings: 'opsz' 10;/,
    'the background in the serif, 9.3 pt drawn, on a 13.2 pt line');
  assert.match(/\.full\.paged \.sum \{[^}]*\}/.exec(CSS)![0], /Fraunces[^}]*color: var\(--ink-2\)/, 'the talk\'s standfirst in the serif, in the second ink, as the samples set it (14 Dec)');
  assert.match(CSS, /\.full\.paged \.screen \{[^}]*font-size: 9pt; line-height: 12\.6pt;/, 'the case in Inter');
  assert.match(PAPER_VARS, /--accent: #8b2635;/, 'the samples\' oxblood');
  assert.match(CSS, /\.full\.paged :is\(\.kick, \.lbl\) \{[^}]*color: var\(--accent\)/, 'kickers and labels in the one accent');
  assert.doesNotMatch(CSS, /plate-head::before/, 'no bar over a plate\'s title');
  assert.match(CSS, /hyphenate-limit-chars: 7 3 4; -webkit-hyphenate-limit-before: 3; -webkit-hyphenate-limit-after: 4; -webkit-hyphenate-limit-lines: 2;/);
  // (the key line, the titles and the questions are never hyphenated and are balanced: since 15 Dec the rule is set once over the HEADS list (notes-type.ts), so it is judged by
  // what it covers, not by one selector's spelling, which pinned a list that every new kind of head changed)
  const headRule = [...CSS.matchAll(/\.full\.paged :is\(([^)]*)\) \{([^}]*)\}/g)].find((m) => /hyphens: manual/.test(m[2]!) && /text-wrap: balance/.test(m[2]!));
  assert.ok(headRule, 'one rule sets the heads unhyphenated and balanced');
  const covered = headRule[1]!.split(',').map((x) => x.trim());
  for (const sel of ['.line-say', 'h1', 'h2', '.q']) assert.ok(covered.includes(sel), `${sel} is never hyphenated and is balanced`);
  assert.match(CSS, /\.full\.paged \.mk \{[^}]*border-radius: 1\.8mm; background: var\(--ink\); color: var\(--paper\)/, 'a figure\'s marker in the words is a dark disc');
  const { builtinDecks, lazyDecks, loadBuiltin } = await import('../src/decks/registry.ts');
  const ids = [...new Set([...builtinDecks().map((x) => x.id), ...lazyDecks().map((x) => x.id)])];
  const decks = await Promise.all(ids.map((id) => loadBuiltin(id)));
  const html = decks.map((d) => (d && d.slides.some((x) => /\{#\d\}/.test(x.line ?? '')) ? handoutHTML(d, []) : '')).join('');
  assert.ok((html.match(/<span class="mk">\d<\/span>/g) ?? []).length >= 2, 'the markers named in the words are set as discs');
  assert.doesNotMatch(html, /\{#\d\}/, 'never the marker\'s source text');
});

test('charts are figures of the article: numbered in one sequence with the figures, the number under the chart; a slide of many pictures keeps it with its last picture', async () => {
  const { handoutHTML } = await import('../src/ui/deck/handout.ts');
  const { figureAsks } = await import('../src/ui/deck/figures/blocks.ts');
  const { loadBuiltin } = await import('../src/decks/registry.ts');
  const d = (await loadBuiltin('sites'))!, asks = figureAsks(d).filter((a) => !a.button || a.button.k === 0);
  const rows = Array.from({ length: ROWS }, () => 0.8);
  const figures = new Map(asks.map((a) => [a.block, figureSvg({ ...FIG_NUM, wrap: { id: `${d.id}-${a.block}`, mask: 'data:image/png;base64,BB', rows } })]));
  // (one chart a slide, and six pictures of one chart on the third slide: pictures of different kinds are figures of their own, picturesApart)
  const named = (i: number): string => (i === 4 ? ' aria-label="Pressure from gut to heart: Intestine 14, Portal vein 10"' : i === 5 ? ' aria-label="Across the lobule, pressure 9.5 mmHg"'
    : i === 0 ? ' aria-label="Hepatic inflow, now"' : i === 2 ? ' aria-label="Six patients"' : '');
  const charts = new Map(d.slides.map((sl, i) => [sl.id, i === 2 ? Array.from({ length: 6 }, (_, k) => `<svg data-k="${i}-${k}"${named(i)}></svg>`) : [`<svg data-k="${i}"${named(i)}></svg>`]]));
  const html = handoutHTML(d, [], '', charts, figures);
  const every = [...html.matchAll(/<b class="fk-no">Fig\. (\d+)<\/b>/g)].map((m) => Number(m[1]));
  assert.ok(every.length > asks.length, 'the charts carry numbers too');
  assert.deepEqual(every, every.map((_, k) => k + 1), 'one sequence, in the order they print');
  assert.match(html, /<div class="pic-last"><svg data-k="2-5"[^>]*><\/svg><p class="pic-cap"><b class="fk-no">Fig\. \d+<\/b><span class="fk-name"> Six patients\.<\/span><\/p><\/div><\/figure>/,
    'the number goes with the last of many pictures');
  assert.match(html, /<svg data-k="0"[^>]*><\/svg><p class="pic-cap"><b class="fk-no">Fig\. \d+<\/b><span class="fk-name"> Hepatic inflow\.<\/span><\/p><\/figure>/, 'and under a single chart (a head ending ", now" is the screen\'s moment: the caption leaves it, handout.ts chartName)');
  assert.match(html, /<svg data-k="4"[^>]*><\/svg><p class="pic-cap"><b class="fk-no">Fig\. \d+<\/b><span class="fk-name"> Pressure from gut to heart\.<\/span><\/p>/, 'the caption names the chart, from its own sentence');
  // (a chart whose sentence has no head a caption can use takes the words of its slide; a caption is never "Fig. 8." alone, critique rec 5)
  assert.match(html, /<svg data-k="1"[^>]*><\/svg><p class="pic-cap"><b class="fk-no">Fig\. \d+<\/b><span class="fk-name"> \S[^<]*\.<\/span><\/p><\/figure>/, 'a chart with no name of its own takes its slide\'s words, so every chart has a number and a caption (B1, 14 Dec)');
  // (a label with no colon names itself by its first clause, the charts thread's chartName, 14 Dec)
  assert.match(html, /<svg data-k="5"[^>]*><\/svg><p class="pic-cap"><b class="fk-no">Fig\. \d+<\/b><span class="fk-name"> Across the lobule\.<\/span>/);
  assert.doesNotMatch(html, /<b class="fk-no">Fig\. \d+<\/b><\/p>/, 'no caption is the number alone');
});

test('over every talk, a block whose figure was drawn prints it where the plate looks for it: the first thing in the figure, in the top, with its outline', async () => {
  const { handoutHTML } = await import('../src/ui/deck/handout.ts');
  const { figureAsks } = await import('../src/ui/deck/figures/blocks.ts');
  const { builtinDecks, lazyDecks, loadBuiltin } = await import('../src/decks/registry.ts');
  const rows = Array.from({ length: ROWS }, () => 0.8);
  let blocks = 0;
  const ids = [...new Set([...builtinDecks().map((x) => x.id), ...lazyDecks().map((x) => x.id)])];
  for (const id of ids) {
    // (a block of several figures prints them as one lettered group: tests/notes-figure-group.test.ts; here the blocks of one figure)
    const d = (await loadBuiltin(id))!, whole = figureAsks(d), all = whole.filter((a) => whole.filter((b) => b.of === a.of).length === 1);
    const asks = all;
    if (!asks.length) continue;
    const figures = new Map(all.map((a) => [a.block, figureSvg({ ...FIG_NUM, wrap: { id: `${d.id}-${a.block}`, mask: 'data:image/png;base64,BB', rows } })]));
    const html = handoutHTML(d, [], '', undefined, figures);
    const found = html.match(/<div class="top">[^]*?<figure class="fig"><div class="fig-pic"><svg [^>]*data-wrap="[\d.,]+"/g) ?? [];
    assert.equal(found.length, asks.length, `${d.id}: every drawn figure sits in its block's top as a figure, a picture and its svg with the outline`);
    assert.equal(new Set(html.match(/<mask id="(fm-[^"]+)"/g)).size, asks.length, `${d.id}: each figure has an id of its own on the page`);
    const nums = [...html.matchAll(/<p class="fig-key"><b class="fk-no">Fig\. (\d+)<\/b>/g)].map((m) => Number(m[1]));
    assert.equal(nums.length, asks.length, `${d.id}: each figure numbered in its caption`);
    const every = [...html.matchAll(/<b class="fk-no">Fig\. (\d+)<\/b>/g)].map((m) => Number(m[1]));
    assert.deepEqual(every, every.map((_, k) => k + 1), `${d.id}: figures and charts numbered in one sequence, in the order they print`);
    const leads = html.match(/<div class="say"><p class="lead">/g) ?? [];
    assert.equal(leads.length, 1, `${d.id}: one drop cap, on the first paragraph of background`);
    assert.ok(html.indexOf('<div class="say"><p class="lead">') === html.indexOf('<div class="say">'), `${d.id}: the first background the page prints`);
    // (a block of several figures is one lettered group and still a figure on the page, so it counts once)
    blocks += asks.length + new Set(whole.filter((a) => !all.includes(a)).map((a) => a.of)).size;
  }
  // (blocks of several figures, a slider's series, a timeline's, a button row's, are the group's and not counted here)
  assert.ok(blocks > 250, `${blocks} figures over the talks`);
});

test('a figure\'s empty rows at its top and foot are cut off it, the picture, its box and its outline together, once (HVPG 1, 14 Dec: the top third of the route was paper)', () => {
  const d = new Doc(), svg = el(d, 'svg', '');
  const rows = [...Array(15).fill(0), ...Array(29).fill(0.8), 0, 0, 0, 0];
  svg.setAttribute('viewBox', '0 0 818 792');
  svg.setAttribute('height', '792');
  svg.setAttribute('data-wrap', rows.join(','));
  trimEmpty(svg as unknown as Element);
  // (a row of air is kept above and below what is drawn)
  assert.equal(svg.getAttribute('viewBox'), `0 ${(792 * 14 / 48).toFixed(2)} 818 ${(792 * 31 / 48).toFixed(2)}`, 'fourteen empty rows off the top, three off the foot (at least TRIM_ROWS each)');
  assert.equal(svg.getAttribute('data-wrap'), [0, ...Array(29).fill(0.8), 0].join(','), 'the outline cut with it');
  const again = svg.getAttribute('viewBox');
  trimEmpty(svg as unknown as Element);
  assert.equal(svg.getAttribute('viewBox'), again, 'a trimmed figure is left as it is');
  const one = el(d, 'svg', '');
  one.setAttribute('viewBox', '0 0 100 100');
  one.setAttribute('data-wrap', [...Array(TRIM_ROWS - 1).fill(0), ...Array(46).fill(0.5)].join(','));
  trimEmpty(one as unknown as Element);
  assert.equal(one.getAttribute('viewBox'), '0 0 100 100', 'a sliver of paper under TRIM_ROWS rows is kept: the picture\'s own feather');
});

test('a figure\'s air left and right of what it draws is cut off it too, to TRIM_SIDE of its width, never into a name; its outline is read again from the cut edges (design lead rule 4, 15 Dec)', () => {
  const d = new Doc(), svg = el(d, 'svg', '');
  // (drawn from 30% to 70% of its width on every row: the outline from its left edge (data-wrap) and from its right (data-wrap-l))
  svg.setAttribute('viewBox', '0 0 1000 480');
  svg.setAttribute('width', '1000');
  svg.setAttribute('data-wrap', Array(48).fill(0.7).join(','));
  svg.setAttribute('data-wrap-l', Array(48).fill(0.7).join(','));
  trimEmpty(svg as unknown as Element);
  const [x, , w] = (svg.getAttribute('viewBox') ?? '').split(' ').map(Number);
  assert.ok(Math.abs(x! - 1000 * (0.3 - TRIM_SIDE)) < 0.5 && Math.abs(w! - 1000 * (0.4 + 2 * TRIM_SIDE)) < 0.5, `the box is the drawing and TRIM_SIDE each side: viewBox ${svg.getAttribute('viewBox')}`);
  assert.equal(svg.getAttribute('width'), w!.toFixed(2), 'its width cut with it');
  const r = Number((svg.getAttribute('data-wrap') ?? '').split(',')[0]), l = Number((svg.getAttribute('data-wrap-l') ?? '').split(',')[0]);
  assert.ok(Math.abs(r - (0.4 + TRIM_SIDE) / (0.4 + 2 * TRIM_SIDE)) < 1e-3 && Math.abs(l - r) < 1e-3, `the outline read from the new edges (${r}, ${l})`);
  const again = svg.getAttribute('viewBox');
  trimEmpty(svg as unknown as Element);
  assert.equal(svg.getAttribute('viewBox'), again, 'a trimmed figure is left as it is');
  // (a name that stands out past the drawing keeps its place in the box)
  const named = el(d, 'svg', '', 0, el(d, 'g', ''));
  named.setAttribute('viewBox', '0 0 1000 480');
  named.setAttribute('data-wrap', Array(48).fill(0.7).join(','));
  named.setAttribute('data-wrap-l', Array(48).fill(0.7).join(','));
  named.children[0]!.setAttribute('data-name', '80 100 150 30 14');
  trimEmpty(named as unknown as Element);
  const nx = Number((named.getAttribute('viewBox') ?? '').split(' ')[0]);
  assert.ok(nx <= 80 - ((GROW_MAX - 1) / 2) * 150 || nx <= 0, `the name at 80, 150 wide, keeps the room it may grow into on paper, about its middle (the box starts at ${nx})`);
  // (a name grows about its middle: the side beyond it keeps half the extra width a name grown GROW_MAX times takes, never the whole of it on each side (Circulation Fig. 3, 15 Dec))
  const edge = el(d, 'svg', '', 0, el(d, 'g', ''));
  edge.setAttribute('viewBox', '0 0 1000 480');
  edge.setAttribute('data-wrap', Array(48).fill(0.6).join(','));
  edge.setAttribute('data-wrap-l', Array(48).fill(0.8).join(','));
  edge.children[0]!.setAttribute('data-name', '500 100 100 30 14');
  trimEmpty(edge as unknown as Element);
  const [ex, , ew] = (edge.getAttribute('viewBox') ?? '').split(' ').map(Number);
  const want = 600 + ((GROW_MAX - 1) / 2) * 100 + TRIM_SIDE * 1000;
  assert.ok(Math.abs(ex! + ew! - want) < 1, `the box ends where the name, grown about its middle, ends, and TRIM_SIDE more (${ex! + ew!}, not ${want})`);
});

test('a figure that goes overleaf to head the next sheet costs less than one printed a page from its section behind another block (Ascites 6, 14 Dec)', () => {
  const m = { empty: 0, shrunk: 0, spilled: 0, stranded: false, lone: false, parted: 2 };
  assert.ok(OVERLEAF < PARTED);
  assert.ok(Math.abs(sheetScore({ ...m, overleaf: 2 }) - 2 * OVERLEAF) < 1e-9);
  assert.ok(Math.abs(sheetScore({ ...m, overleaf: 0 }) - 2 * PARTED) < 1e-9);
  // (the heading and first lines of a section under a figure band, its figures overleaf, beat a quarter of the page left blank)
  assert.ok(sheetScore({ ...m, empty: 0.13, spilled: 1, holes: 1, overleaf: 2 }) < sheetScore({ ...m, empty: 0.28, holes: 2, parted: 0 }));
  // (ascites p10, 17 Dec: a run-on page with two short column feet (empty 0.12, holes 2) beat a 73 mm blank foot (empty 0.33, holes 2); it scored 0.85 against 0.83 at OVERLEAF 0.1)
  assert.ok(sheetScore({ ...m, empty: 0.12, spilled: 1, holes: 2, overleaf: 2 }) < sheetScore({ ...m, empty: 0.33, holes: 2, parted: 0 }));
});

test('a version that grows a figure by setting its caption beside the words costs more where the figure\'s names crowd (prehepatic Fig. 4, 17 Dec)', () => {
  const m = { empty: 0.02, shrunk: 0, spilled: 0, stranded: false, lone: false };
  assert.ok(Math.abs(sheetScore({ ...m, crowded: true }) - sheetScore(m) - CAP_CROWDED) < 1e-9);
});

test('a figure\'s top is never cut into a name or ink the outline missed (Sites 12 and 15 on iPhone, 14 Dec: the atrium cut off at the top)', () => {
  const d = new Doc(), svg = el(d, 'svg', '');
  svg.setAttribute('viewBox', '0 0 480 480');
  svg.setAttribute('data-wrap', [...Array(15).fill(0), ...Array(33).fill(0.8)].join(','));
  // (the atrium's name stands in row 3 of 48)
  const t = el(d, 'text', 'Right atrium');
  t.setAttribute('y', String((480 * 3.5) / 48));
  svg.append(t);
  trimEmpty(svg as unknown as Element);
  const vb = (svg.getAttribute('viewBox') ?? '').split(' ').map(Number);
  assert.ok(vb[1]! < (480 * 3) / 48, `the name keeps its row and the one above it: viewBox ${svg.getAttribute('viewBox')}`);
});

test('an equation is part of the block\'s top, centred under the key line, in a plate\'s head too; never in what is on screen (Sites 2, HVPG 4, 8 and 9, 14 Dec: left-set at a page\'s foot)', async () => {
  const { loadBuiltin } = await import('../src/decks/registry.ts');
  const { handoutHTML } = await import('../src/ui/deck/handout.ts');
  const d = (await loadBuiltin('sites'))!;
  const html = handoutHTML(d, []);
  assert.match(html, /<div class="line-say"><p>[\s\S]*?<\/p><\/div><div class="eqs"><p class="eq">/, 'right under the key line');
  for (const scr of html.match(/<div class="screen">[\s\S]*?<\/div>\n/g) ?? []) assert.doesNotMatch(scr, /class="eq"/, 'never in what is on screen');
  const dd = new Doc(), sec = asEl(block(dd, { fig: {}, say: 2 }));
  const top = (sec as unknown as El).children.find((e) => e.classList.contains('top'))!;
  const eqs = el(dd, 'div', 'eqs');
  const at = top.children.findIndex((e) => e.classList.contains('line-say'));
  top.children.splice(at + 1, 0, eqs as unknown as El);
  const s = storyOf(sec)!;
  assert.ok(s.eqs, 'the story keeps the equations');
  const { head } = plateEls(s, plateOf(s.rows, s.aspect, 170, 60, s.key, undefined, s.cap), 'l');
  assert.ok(all(head as unknown as El).some((e) => e.classList.contains('eqs')), 'in the plate\'s head, across');
});

test('a block whose table cannot stand under level columns opens in the column beside the chart above it: its heading and words there, the table after them across the sheet (review item 32)', () => {
  const d = new Doc();
  // (a block that ends on a chart too tall to share a column, then a block whose top is its heading and a table across the page, then its words)
  const a = block(d, { say: 6, picH: 450 });
  const wide = el(d, 'figure', 'pic wide tbl', 220), h2 = el(d, 'h2', '', 26);
  const b = el(d, 'section', 'slide', 0, el(d, 'div', 'top', 0, h2, el(d, 'div', 'line-say', 56), wide), el(d, 'div', 'say', 0, para(d, sentences(5))));
  const full = notes(d, [a, b, block(d, { say: 8 })]);
  paginate(d as unknown as Document, asEl(full), { box: sheetBox(), head: 'Talk' });
  const sheets = sheetsOf(full), chart = all(a).find((e) => e.className === 'pic');
  const chartSheet = sheets.find((s) => all(s).some((e) => e.className === 'pic' && e.h === 450))!;
  const heads = all(chartSheet).filter((e) => e.tagName === 'h2' && e.closest('.col'));
  assert.ok(chart === undefined || heads.length >= 2, 'the next block\'s heading is set in the columns of the sheet the chart ends');
  const band = all(full).find((e) => e.className.includes('wide-band'))!;
  assert.ok(band && all(band).some((e) => e.className === 'pic wide tbl'), 'the table is laid across the sheet');
  const order = all(full);
  // (the heading stands in the foot of the column a waiting chart left short, ahead of the chart, never after its words: notes-pages.ts headUp, 17 Dec)
  const bHead = heads[1];
  assert.ok(bHead, 'the heading is set on the chart\'s sheet, beside the chart');
  assert.ok(order.indexOf(bHead!) < order.indexOf(band), 'and comes before its table');
});

test('a heading whose picture cannot stand in what is left of a column keeps its words under it there; the picture waits for the next column, never the heading moved on with it (review item 14)', () => {
  const d = new Doc();
  const filler = block(d, { say: 5, picH: 0 });
  for (const e of all(filler).filter((x) => x.className === 'pic' || x.className === 'screen')) e.remove();
  const b = el(d, 'section', 'slide', 0, el(d, 'div', 'top', 0, el(d, 'h2', '', 26), el(d, 'div', 'line-say', 56), el(d, 'figure', 'pic', 460)),
    el(d, 'div', 'say', 0, para(d, sentences(6))));
  const full = notes(d, [filler, b, block(d, { say: 10 })]);
  paginate(d as unknown as Document, asEl(full), { box: sheetBox(), head: 'Talk' });
  // (the composer lays copies: the filler's heading is the first laid, this block's the second; its words are the only ones that reach a sixth sentence... of six)
  const heads = all(full).filter((e) => e.tagName === 'h2' && e.closest('.col'));
  const headCol = heads[1]!.closest('.col')!, fillerCol = heads[0]!.closest('.col')!;
  const picCol = all(full).find((e) => e.className === 'pic' && e.h === 460)!.closest('.col')!;
  assert.equal(headCol, fillerCol, 'the heading stays in the column the block before it ends in');
  assert.notEqual(picCol, headCol, 'its picture heads the next column');
  const after = all(headCol).slice(all(headCol).indexOf(heads[1]!));
  assert.ok(after.some((e) => e.tagName === 'p' && e.text.startsWith('Sentence number 1 ')), 'its words go on under it');
});

test('the plate rule: a figure beside words is never narrower than its names allow at 6.5 pt, nor than leaves its words a line of 112 mm (design lead, items 13 and 31)', async () => {
  const { plateHolds, figureOf, NAME_FLOOR_PT } = await import('../src/ui/deck/notes-wrap.ts');
  const { GROW_MAX } = await import('../src/ui/deck/figures/grow.ts');
  const d = new Doc(), svg = d.createElement('svg');
  svg.setAttribute('viewBox', '0 0 800 600');
  svg.setAttribute('data-wrap', Array(48).fill(0.9).join(','));
  const g = d.createElement('g');
  g.setAttribute('data-name', '10 10 60 12 6');
  svg.append(g);
  const sec = el(d, 'section', 'slide', 0, el(d, 'div', 'top', 0, el(d, 'h2', '', 26), el(d, 'figure', 'fig', 0, el(d, 'div', 'fig-pic', 0, svg))));
  const f = figureOf(sec as unknown as HTMLElement)!;
  // (6 px letters on an 800 px stage, grown at most GROW_MAX: 6.5 pt needs the figure this wide)
  const want = (NAME_FLOOR_PT * 25.4 / 72) * 800 / (6 * GROW_MAX);
  assert.ok(Math.abs(f.floorW - want) < 1e-6, `${f.floorW} vs ${want}`);
  assert.equal(plateHolds(want - 1, 0.9, 185.9, f.floorW), false, 'narrower than its names allow');
  assert.equal(plateHolds(Math.max(want, 90), 0.9, 185.9, f.floorW), true);
  assert.equal(plateHolds(60, 0.9, 185.9, 0), false, 'its words would run 127 mm');
});

/** Every column of every sheet holds no more than its room: nothing runs past the page's foot, where the column cuts it off. */
const colsOver = (full: El): string[] => sheetsOf(full).flatMap((sh, i) => regionsOf(sh).flatMap((r) => r.children
  .filter((c) => c.scrollHeight > c.clientHeight + 0.5).map((c) => `sheet ${i + 1}: a column holds ${Math.round(c.scrollHeight)} px in ${Math.round(c.clientHeight)}`)));

test('a figure group under its heading is a band across the sheet or waits for the next sheet, and no column\'s content passes the page foot (gastric-varices Figs 7 and 8, 14 Dec pm)', () => {
  // (a group of panels of the usual shape, which goes across the sheet; and one of tall panels, each with its monitor under it, which at a column's width prints taller than the column)
  for (const [name, box] of BOXES) for (const aspect of [1.2, 0.3]) {
    for (const before of [6, 14, 22]) {
      const d = new Doc(), colW = colOf(roomOf(box).w);
      d.figAtMm = colW;
      d.figPx = ((colW / aspect + 18) * 96) / 25.4;
      const full = notes(d, [block(d, { say: before }), block(d, { group: aspect, say: 5 }), block(d, { say: 6 })]);
      paginate(d as unknown as Document, asEl(full), { box });
      assert.deepEqual(colsOver(full), [], `${name}, ${before} sentences before the group: every column holds what it has room for`);
      const g = all(full).find((e) => e.classList.contains('group'))!;
      // (the group's picture is a band across the sheet (its heading over it, or its heading in the columns of the sheet before), or, set in a column, it fits there)
      const col = g.closest('div.col') ?? all(full).find((e) => e.classList.contains('col') && all(e).includes(g));
      assert.ok(!col || col.scrollHeight <= col.clientHeight + 0.5, `${name}, ${before}: the group never runs past its column`);
      // (read as a group under its heading: a band across the sheet, never a column's figure, wherever its panels can be large there)
      if (aspect > 1) assert.ok(g.closest('section.slide')?.parentElement?.classList.contains('band'), `${name}, ${before}: the group of aspect ${aspect} is a band across the sheet`);
      // (its heading prints once, before its words)
      const h2s = all(full).filter((e) => e.tagName === 'h2');
      assert.equal(h2s.length, 3, `${name}, ${before}: each block's title prints once`);
    }
  }
});

test('a plate is as tall as its figure prints, its legend measured, never the estimate from its letters alone', () => {
  for (const [name, box] of BOXES) {
    const d = new Doc(), colW = colOf(roomOf(box).w);
    // (a figure whose legend prints 22 mm deep at a column's width: deeper than its letters say)
    d.figAtMm = colW;
    d.figPx = ((colW / 1.25 + 22) * 96) / 25.4;
    const full = notes(d, [block(d, { fig: {}, say: 12 }), block(d, { fig: {}, say: 8 })]);
    paginate(d as unknown as Document, asEl(full), { box });
    const bodies = all(full).filter((e) => e.classList.contains('plate-body'));
    assert.ok(bodies.length, `${name}: a plate is laid`);
    for (const b of bodies) {
      const fig = b.children.find((c) => c.classList.contains('fig'))!, fh = (Number.parseFloat(b.vars['--fh']!) * 96) / 25.4;
      assert.ok(fh >= fig.height - 0.5, `${name}: the plate's room ${Math.round(fh)} px holds its figure as printed, ${Math.round(fig.height)} px`);
    }
    assert.deepEqual(colsOver(full), [], `${name}: every column holds what it has room for`);
  }
});

test('what is on screen goes beside the figure a piece at a time, and page 1\'s running order stands beside it: no blank paper beside the opening plate (design lead ruling A3, 14 Dec)', () => {
  for (const [name, box] of BOXES) for (const say of [2, 4, 6]) {
    const d = new Doc();
    // (the case and its readings fit beside the figure; its lab table, taller than the figure, does not)
    const b = block(d, { fig: {}, say, picH: 120 }), scr = all(b).find((e) => e.className === 'screen')!;
    scr.h = 0;
    scr.append(el(d, 'p', 'case', 40), el(d, 'div', 'rd', 70), el(d, 'table', 'labs', 420));
    const cover = el(d, 'header', 'cover', 120, el(d, 'div', 'aims', 60), el(d, 'nav', 'rail', 90));
    const full = el(d, 'section', 'layout full', 0, cover, b, block(d, { say: 8 }), el(d, 'p', 'foot', 20));
    d.body.append(el(d, 'main', '', 0, full));
    paginate(d as unknown as Document, asEl(full), { box });
    const text = all(full).find((e) => e.className === 'plate-text');
    assert.ok(text, `${name}, ${say}: the block is a plate`);
    const beside = all(text!);
    assert.ok(beside.some((e) => e.className === 'case') && beside.some((e) => e.className === 'rd'), `${name}, ${say}: the case and its readings stand beside the figure`);
    assert.ok(!beside.some((e) => e.className === 'labs'), `${name}, ${say}: the lab table that does not fit goes on in the columns`);
    assert.equal(all(full).filter((e) => e.className === 'labs').length, 1, `${name}, ${say}: and prints once`);
    const rail = all(full).find((e) => e.className === 'rail');
    assert.ok(rail && all(sheetsOf(full)[0]!).includes(rail), `${name}, ${say}: the running order is on page 1`);
    assert.deepEqual(colsOver(full), [], `${name}, ${say}: every column holds what it has room for`);
  }
});

test('figures float and words flow: a figure that does not fit the rest of its column waits for the next column\'s head and the words after it fill the room (his ask, 14 Dec pm)', () => {
  for (const [name, box] of BOXES) for (const before of [6, 12, 18, 21, 24, 27]) {
    const d = new Doc();
    // (a figure set in the columns (too wide a view for a plate) under its heading, as tall as a third of a column, its block's case and words after it)
    d.figAtMm = colOf(roomOf(box).w);
    d.figPx = 330;
    d.lineChars = 60;
    const full = notes(d, [block(d, { say: before }), block(d, { fig: { aspect: 5 }, say: 10, picH: 0 }), block(d, { say: 12 })]);
    paginate(d as unknown as Document, asEl(full), { box });
    const cols = sheetsOf(full).flatMap((sh) => regionsOf(sh).flatMap((r) => r.children)).filter((c) => c.children.length);
    cols.forEach((c, i) => {
      const next = cols[i + 1];
      // (the last two columns end the notes level, balanced (Try.srcUp makes that the kept version where it is the more even): neither is held to the room it has)
      if (!next || i >= cols.length - 2) return;
      // (a column short of its room only where the next column opens with a figure or a chart that waited for it, a float at the column's head)
      const opens = next.children[0]?.children[0], waited = !!opens && opens.matches('div.top') && ['fig', 'pic'].some((k) => opens.children[0]?.classList.contains(k));
      // (or with a heading the room left could not hold with three lines of its words under it (design lead ruling, 14 Dec pm))
      const headed = !!opens && opens.matches('div.top') && opens.children.some((k) => k.tagName === 'h2') && c.clientHeight - c.scrollHeight < 14 + 26 + 56 + 70 + 3 * LINE_PX;
      assert.ok(c.scrollHeight >= 0.85 * c.clientHeight || waited || headed,
        `${name}, ${before} sentences before: a column holds ${Math.round((100 * c.scrollHeight) / c.clientHeight)}% of its room and the next opens with ${opens?.children.map((k) => k.tagName + '.' + k.className).join(' ')}`);
    });
    assert.deepEqual(colsOver(full), [], `${name}, ${before}: every column holds what it has room for`);
  }
});

test('what is on screen breaks between its pieces in the columns: the case stays under its heading where the room allows, its readings and lab table go on (layout check, 14 Dec pm)', () => {
  for (const [name, box] of BOXES) for (const before of [14, 16, 18, 20]) {
    const d = new Doc();
    // (a block with no plate (a wide view), its case short, its readings and lab table tall)
    const b = block(d, { fig: { aspect: 5 }, say: 6, picH: 0 }), scr = all(b).find((e) => e.className === 'screen')!;
    scr.h = 0;
    scr.append(el(d, 'div', 'case', 60), el(d, 'div', 'rd', 160), el(d, 'table', 'labs', 260));
    const full = notes(d, [block(d, { say: before }), b, block(d, { say: 10 })]);
    paginate(d as unknown as Document, asEl(full), { box });
    for (const k of ['case', 'rd', 'labs']) assert.equal(all(full).filter((e) => e.className === k).length, 1, `${name}, ${before}: the ${k} prints once`);
    // (no column ends short of its room by more than the next piece of the screen it could have taken)
    const cols = sheetsOf(full).flatMap((sh) => regionsOf(sh).flatMap((r) => r.children)).filter((c) => c.children.length);
    cols.forEach((c, i) => {
      const next = cols[i + 1], opens = next?.children[0]?.children[0], first = opens?.children[0];
      if (!first || !opens!.matches('div.top') || !first.classList.contains('screen')) return;
      const piece = first.children[0]!;
      assert.ok(c.clientHeight - c.scrollHeight < piece.height, `${name}, ${before}: a column left ${Math.round(c.clientHeight - c.scrollHeight)} px for a ${piece.className} of ${piece.height}`);
    });
    assert.deepEqual(colsOver(full), [], `${name}, ${before}: every column holds what it has room for`);
  }
});

test('a section that ends while its figure waits sets the figure smaller in the room it leaves, never past its names\' floor (design lead ruling, 14 Dec pm)', () => {
  const PT = 6.5 * (25.4 / 72);
  for (const [name, box] of BOXES) for (const size of [16, 11]) for (const pre of [8, 10, 12, 14, 16, 18]) {
    const d = new Doc(), colW = colOf(roomOf(box).w);
    d.figAtMm = colW;
    d.figPx = 1;
    // (a short section, its words, then its chart, after another section; the chart's smallest word, `size` units of 420 across, prints at the floor at `floor` mm)
    const svg = el(d, 'svg', '', 0, el(d, 'text', '', 0));
    svg.setAttribute('viewBox', '0 0 420 300');
    svg.children[0]!.setAttribute('font-size', String(size));
    const chart = el(d, 'figure', 'pic', 330, svg);
    const sec = el(d, 'section', 'slide', 0, el(d, 'div', 'top', 0, el(d, 'h2', '', 26), el(d, 'div', 'line-say', 56)), el(d, 'div', 'say', 0, para(d, sentences(3))), chart);
    const full = notes(d, [block(d, { say: pre }), sec, block(d, { say: 12 })]);
    paginate(d as unknown as Document, asEl(full), { box });
    const floor = (PT * 420) / size, w = Number.parseFloat(chart.vars.width ?? '');
    assert.ok(!(w > 0) || w >= floor - 0.1, `${name}, ${size}, ${pre}: the chart is never set under its floor (${w} mm, floor ${floor.toFixed(1)})`);
    const cols = sheetsOf(full).flatMap((sh) => regionsOf(sh).flatMap((r) => r.children)).filter((c) => c.children.length);
    const col = cols.find((c) => all(c).includes(chart))!, before = cols[cols.indexOf(col) - 1];
    // (where the chart opens its column, having waited, the room it left could not hold it even at its floor)
    const atHead = col.children[0]?.children[0] === chart;
    if (atHead && before) {
      const left = before.clientHeight - before.scrollHeight, least = (330 * Math.min(colW, floor)) / colW;
      assert.ok(left < least + 1, `${name}, ${size}, ${pre}: ${Math.round(left)} px left before the chart, which fits ${Math.round(least)} px at its floor`);
    }
    assert.deepEqual(colsOver(full), [], `${name}, ${size}, ${pre}: every column holds what it has room for`);
  }
});

test('a heading needs two lines of its own words under it (owner, 17 Dec; three before), not its whole first paragraph: a long sentence breaks between words at a column\'s foot (design lead ruling, 14 Dec pm)', () => {
  const long = `${Array.from({ length: 90 }, (_, i) => `word${i}`).join(' ')}.`;
  for (const [name, box] of BOXES) for (const pre of [10, 11, 12, 13, 14, 15, 16, 17, 18]) {
    const d = new Doc();
    d.lineChars = 60;
    // (a section with no figure, its words one long sentence of about ten lines)
    const sec = el(d, 'section', 'slide', 0, el(d, 'div', 'top', 0, el(d, 'h2', '', 26), el(d, 'div', 'line-say', 56)), el(d, 'div', 'say', 0, para(d, long)), el(d, 'p', 'src', 14));
    const full = notes(d, [block(d, { say: pre }), sec, block(d, { say: 8 })]);
    paginate(d as unknown as Document, asEl(full), { box });
    const cols = sheetsOf(full).flatMap((sh) => regionsOf(sh).flatMap((r) => r.children)).filter((c) => c.children.length);
    cols.forEach((c, i) => {
      const opens = cols[i + 1]?.children[0]?.children[0];
      if (!opens || !opens.matches('div.top') || !opens.children.some((k) => k.tagName === 'h2')) return;
      const left = c.clientHeight - c.scrollHeight, need = 26 + 56 + 3 * LINE_PX;
      assert.ok(left < need, `${name}, ${pre}: a heading went on with ${Math.round(left)} px left, room for it and two lines (${need} px)`);
    });
    // (nor a heading left at a column's foot with none of its words under it)
    for (const c of cols) {
      const tail = c.children.at(-1)?.children.at(-1);
      assert.ok(!(tail?.matches('div.top') && tail.children.every((k) => k.tagName === 'h2' || k.matches('div.line-say') || k.matches('p.kick'))), `${name}, ${pre}: a heading alone at a column's foot`);
    }
    assert.equal(all(full).filter((e) => e.tagName === 'p' && /word\d/.test(e.text)).map((e) => e.text).join(' '), long, `${name}, ${pre}: the sentence prints whole, once, in order`);
    assert.deepEqual(colsOver(full), [], `${name}, ${pre}: every column holds what it has room for`);
  }
});

test('a heading and its key line stand at a column\'s foot where the case under them cannot break and heads the next column, rather than the whole block move on and leave the foot blank (Outflow 4 and 5, 15 Dec)', () => {
  let stood = 0;
  for (const [name, box] of BOXES) for (const pre of [4, 6, 8, 10, 12, 14, 16, 18, 20]) {
    const d = new Doc();
    d.lineChars = 60;
    // (a block with no plate: its heading and key line, a case that is one piece 150 px tall, then its words)
    const sec = el(d, 'section', 'slide', 0, el(d, 'div', 'top', 0, el(d, 'h2', '', 26), el(d, 'div', 'line-say', 56)), el(d, 'div', 'top', 0, el(d, 'div', 'screen', 150)),
      el(d, 'div', 'say', 0, para(d, sentences(8))), el(d, 'p', 'src', 14));
    const full = notes(d, [block(d, { say: pre }), sec, block(d, { say: 8 })]);
    paginate(d as unknown as Document, asEl(full), { box });
    const cols = sheetsOf(full).flatMap((sh) => regionsOf(sh).flatMap((r) => r.children)).filter((c) => c.children.length);
    cols.forEach((c, i) => {
      const tail = c.children.at(-1)?.children.at(-1);
      if (!tail?.matches('div.top') || !tail.children.every((k) => k.tagName === 'h2' || k.matches('div.line-say'))) return;
      stood++;
      const next = cols[i + 1]?.children[0]?.children[0];
      assert.ok(next?.matches('div.top') && next.children.some((k) => k.matches('div.screen')), `${name}, ${pre}: the case opens the column after a heading that stands at a foot`);
    });
    assert.equal(all(full).filter((e) => e.matches('div.screen') && e.h === 150).length, 1, `${name}, ${pre}: the case prints once`);
    assert.deepEqual(colsOver(full), [], `${name}, ${pre}: every column holds what it has room for`);
  }
  assert.ok(stood > 0, 'the walk meets a heading standing at a foot (not vacuous)');
});

test('the review\'s heading stays with its first question\'s question line; an answer taller than a whole column goes on to the next column (rulings of 14 Dec pm and 15 Dec, L4)', () => {
  const words = (n: number, w: string): string => `${Array.from({ length: n }, (_, i) => `${w}${i}`).join(' ')}.`;
  for (const [name, box] of BOXES) for (const pre of [4, 8, 12, 16, 20]) {
    const d = new Doc();
    d.lineChars = 60;
    // (a first question whose answer is longer than the room any column leaves under the heading)
    const li = el(d, 'li', '', 0, el(d, 'p', 'q', 0), el(d, 'p', 'a', 0));
    li.setAttribute('data-n', '1');
    li.children[0]!.text = words(14, 'ask');
    li.children[1]!.text = words(500, 'ans');
    const check = el(d, 'section', 'check later', 0, el(d, 'p', 'lbl', 14), el(d, 'h2', '', 26), el(d, 'ol', '', 0, li));
    const full = notes(d, [block(d, { say: pre }), block(d, { say: 6 })]);
    full.insertBefore(check, full.children.at(-1)!);
    paginate(d as unknown as Document, asEl(full), { box });
    const qs = all(full).filter((e) => e.className === 'q' && /ask\d/.test(e.text)), as = all(full).filter((e) => e.className === 'a' && /ans\d/.test(e.text));
    assert.equal(qs.length, 1, `${name}, ${pre}: the question prints once`);
    assert.equal(as.map((e) => e.text).join(' '), words(500, 'ans'), `${name}, ${pre}: the answer prints whole, once`);
    const q = qs[0]!, head = all(full).find((e) => e.tagName === 'h2' && e.parentElement?.className === 'qhead')!;
    assert.equal(q.closest('div.col'), head.closest('div.col'), `${name}, ${pre}: the review's heading and its first question line share a column`);
    assert.deepEqual(colsOver(full), [], `${name}, ${pre}: every column holds what it has room for`);
  }
});

test('no chart stands alone in its column beside an empty one over a plate: the next block goes on in the empty column (design lead ruling, 14 Dec pm, the item 32 rule)', () => {
  for (const [name, box] of BOXES) for (const pre of [6, 9, 12, 15, 18, 21, 24]) {
    const d = new Doc();
    // (a plate whose words all stand beside its figure, its chart and sources line going on under it (they do not break), then another block with a plate)
    const full = notes(d, [block(d, { say: pre }), block(d, { fig: {}, say: 2, picH: 300 }), block(d, { fig: {}, say: 10 }), block(d, { say: 8 })]);
    paginate(d as unknown as Document, asEl(full), { box });
    for (const [i, sh] of sheetsOf(full).entries()) {
      sh.children.forEach((r, j) => {
        if (r.className !== 'cols' || !sh.children[j + 1]?.classList.contains('plate-band')) return;
        const held = r.children.map((c) => c.children.length);
        assert.ok(held.every((n) => n > 0) || held.every((n) => n === 0), `${name}, ${pre}: sheet ${i + 1} sets a plate under a column beside an empty one`);
      });
    }
    assert.deepEqual(colsOver(full), [], `${name}, ${pre}: every column holds what it has room for`);
  }
});

// (the journal rule, design lead rulings A, B and C, 14 Dec pm: figures float, words flow. Each pins where the words go when a figure or a table waits)
const openings = (full: El): { col: El; opens: El | undefined }[] => {
  const cols = sheetsOf(full).flatMap((sh) => regionsOf(sh).flatMap((r) => r.children));
  return cols.map((c, i) => ({ col: c, opens: cols[i + 1]?.children[0]?.children[0] }));
};

test('a heading whose figure is too tall for a column\'s foot, a chart after it, keeps its words under it there; the figure and then the chart wait for the next column (ruling B)', () => {
  for (const [name, box] of BOXES) for (const pre of [4, 8, 12, 16, 20]) {
    const d = new Doc();
    d.lineChars = 60;
    d.figAtMm = colOf(roomOf(box).w);
    d.figPx = 420;
    // (a block with no plate: its heading (its title marked by its height), a figure 420 px tall at a column's width, its chart, then its words)
    const sec = el(d, 'section', 'slide', 0, el(d, 'div', 'top', 0, el(d, 'h2', '', 27), el(d, 'div', 'line-say', 56),
      el(d, 'figure', 'fig', 330, el(d, 'div', 'fig-pic', 0), el(d, 'p', 'fig-key', 14)), el(d, 'figure', 'pic', 200)),
      el(d, 'div', 'say', 0, para(d, sentences(14))), el(d, 'p', 'src', 14));
    const full = notes(d, [block(d, { say: pre }), sec, block(d, { say: 8 })]);
    paginate(d as unknown as Document, asEl(full), { box });
    for (const { col, opens } of openings(full)) {
      if (!opens?.matches('div.top') || !opens.children.some((k) => k.tagName === 'h2' && k.h === 27)) continue;
      const left = col.clientHeight - col.scrollHeight, need = 27 + 56 + 4 * LINE_PX;
      assert.ok(left < need, `${name}, ${pre}: the heading went on with its figure, ${Math.round(left)} px left, room for it and three lines (${need} px)`);
    }
    // (the figure prints before its chart, each once)
    const figs = all(full).filter((e) => (e.matches('figure.fig') && e.h === 330) || (e.matches('figure.pic') && e.h === 200)).map((e) => e.className);
    assert.deepEqual(figs, ['fig', 'pic'], `${name}, ${pre}: the figure, then the chart`);
    assert.deepEqual(colsOver(full), [], `${name}, ${pre}: every column holds what it has room for`);
  }
});

test('the talk\'s wide table with no room left at a sheet\'s foot heads the next sheet, and the review questions after it fill the columns here (ruling C)', () => {
  const words = (n: number, w: string): string => `${Array.from({ length: n }, (_, i) => `${w}${i}`).join(' ')}.`;
  for (const [name, box] of BOXES) for (const pre of [6, 12, 18, 24]) {
    const d = new Doc();
    d.lineChars = 60;
    // (the summary: its heading and a table across the sheet, 420 px tall; then the review, eight questions of about 100 px each)
    const sum = el(d, 'section', 'slide', 0, el(d, 'div', 'top', 0, el(d, 'h2', '', 26), el(d, 'div', 'line-say', 56), el(d, 'figure', 'pic wide', 420)), el(d, 'p', 'src', 14));
    const items = Array.from({ length: 8 }, (_, i) => {
      const li = el(d, 'li', '', 0, el(d, 'p', 'q', 0), el(d, 'p', 'a', 0));
      li.children[0]!.text = words(10, `ask${i}x`);
      li.children[1]!.text = words(20, `ans${i}x`);
      return li;
    });
    const check = el(d, 'section', 'check later', 0, el(d, 'p', 'lbl', 14), el(d, 'h2', '', 26), el(d, 'ol', '', 0, ...items));
    const full = notes(d, [block(d, { say: pre }), block(d, { say: 6 }), sum]);
    full.insertBefore(check, full.children.at(-1)!);
    paginate(d as unknown as Document, asEl(full), { box });
    const sheets = sheetsOf(full), at = sheets.findIndex((sh) => all(sh).some((e) => e.matches('figure.pic.wide')));
    const table = all(sheets[at]!).find((e) => e.matches('figure.pic.wide'))!;
    const isQ = (e: El): boolean => e.className === 'q' && /^ask\d/.test(e.text);
    const after = all(full).slice(all(full).indexOf(table)).filter(isQ).length;
    // (the sheet before the table's ends full while review questions still print after the table: none of its columns keeps room for a question)
    if (at > 0 && after > 0) {
      for (const c of regionsOf(sheets[at - 1]!).at(-1)!.children) {
        const left = c.clientHeight - c.scrollHeight;
        assert.ok(left < 150, `${name}, ${pre}: the sheet before the table leaves ${Math.round(left)} px of a column blank, ${after} questions printing after it`);
      }
    }
    assert.equal(all(full).filter(isQ).length, 8, `${name}, ${pre}: each question prints once`);
    assert.deepEqual(colsOver(full), [], `${name}, ${pre}: every column holds what it has room for`);
  }
});

test('a wide algorithm with no room left at a sheet\'s foot heads the next sheet, and the next block\'s words fill the columns here (ten-years p12, 17 Dec)', () => {
  for (const [name, box] of BOXES) for (const pre of [6, 12, 18, 24]) {
    const d = new Doc();
    d.lineChars = 60;
    const algo = el(d, 'section', 'slide', 0, el(d, 'div', 'top', 0, el(d, 'h2', '', 26), el(d, 'div', 'line-say', 56), el(d, 'figure', 'pic wide', 420)), el(d, 'div', 'say', 0, para(d, sentences(8))));
    const full = notes(d, [block(d, { say: pre }), block(d, { say: 6 }), algo, block(d, { say: 40 }), block(d, { say: 40 })]);
    paginate(d as unknown as Document, asEl(full), { box });
    const sheets = sheetsOf(full), at = sheets.findIndex((sh) => all(sh).some((e) => e.matches('figure.pic.wide')));
    if (at > 0) {
      for (const c of regionsOf(sheets[at - 1]!).at(-1)!.children) {
        const left = c.clientHeight - c.scrollHeight;
        assert.ok(left < 150, `${name}, ${pre}: the sheet before the algorithm leaves ${Math.round(left)} px of a column blank`);
      }
    }
    assert.deepEqual(colsOver(full), [], `${name}, ${pre}: every column holds what it has room for`);
  }
});

/** A block whose figure is a group of two panels across (`aspect`, the group's width over its height), each naming things at their smallest so the group prints its names at 6.5 pt
 *  at `floorMm` wide; its heading's title is marked by its height (27). */
const groupBlock = (d: Doc, aspect: number, floorMm: number, say: number): El => {
  const pw = 0.48, stageW = 400, f = (6.5 * (25.4 / 72) * stageW) / (floorMm * pw * GROW_MAX);
  const panel = (): El => {
    const svg = el(d, 'svg', '', 0, el(d, 'g', '', 0));
    svg.setAttribute('viewBox', `0 0 ${stageW} 300`);
    svg.children[0]!.setAttribute('data-name', `0 0 10 10 ${f}`);
    return svg;
  };
  const g = el(d, 'figure', 'fig group', 0, el(d, 'div', 'gp-grid', 0, panel(), panel()), el(d, 'p', 'fig-key gp-cap', 14));
  Object.assign(g.attrs, { 'data-aspect': String(aspect), 'data-pw': String(pw), 'data-cap-chars': '120', 'data-cap-keys': '1' });
  return el(d, 'section', 'slide', 0, el(d, 'div', 'top', 0, el(d, 'h2', '', 27), el(d, 'div', 'line-say', 56), g), el(d, 'div', 'say', 0, para(d, sentences(say))));
};

test('a group\'s picture that waits for the next sheet is first set under its words here, as small as its names allow at 6.5 pt; it heads the next sheet only when even that cannot fit (ruling A)', () => {
  for (const [name, box] of BOXES) for (const pre of [35, 45, 55, 65]) {
    const d = new Doc(), page = roomOf(box), aspect = 2.2, floorMm = 0.4 * page.w;
    d.lineChars = 60;
    // (a figure prints `figPx` tall at the page's width: the group's own shape)
    d.figAtMm = page.w;
    d.figPx = ((page.w / aspect) * 96) / 25.4;
    const full = notes(d, [block(d, { say: pre }), groupBlock(d, aspect, floorMm, 10), block(d, { say: 8 })]);
    paginate(d as unknown as Document, asEl(full), { box });
    const sheets = sheetsOf(full), g = all(full).find((e) => e.matches('figure.fig') && e.classList.contains('group'))!;
    const fw = Number.parseFloat(g.parentElement?.vars['--fw'] ?? '');
    assert.ok(!(fw > 0) || fw >= floorMm - 0.5, `${name}, ${pre}: the group prints ${fw.toFixed(1)} mm wide, under its names' floor (${floorMm.toFixed(1)} mm)`);
    const gi = sheets.findIndex((sh) => all(sh).includes(g)), hi = sheets.findIndex((sh) => all(sh).some((e) => e.tagName === 'h2' && e.h === 27));
    // (where the picture heads the sheet after its heading's, that sheet had no room for it at its floor: its last region, its words balanced, left less than the picture needs there)
    if (gi > hi) {
      const r = regionsOf(sheets[hi]!).at(-1)!, words = r.children.reduce((a, c) => a + c.scrollHeight, 0) / 2;
      const free = r.clientHeight - words, need = ((floorMm / aspect + 8) * 96) / 25.4;
      assert.ok(free < need, `${name}, ${pre}: the group went overleaf with ${Math.round(free)} px left under its words, where it fits in ${Math.round(need)} px at its floor`);
    }
    assert.deepEqual(colsOver(full), [], `${name}, ${pre}: every column holds what it has room for`);
  }
});

test('a group\'s picture that cannot fit under its words heads the next sheet, and the headings and words after it run ahead in the part; figures, a plate\'s too, print after it (ruling A)', () => {
  const nextWords = Array.from({ length: 60 }, (_, i) => `Next words ${i} say one thing.`).join(' ');
  for (const [name, box] of BOXES) for (const kind of ['chart', 'plate', 'labs'] as const) for (const pre of [4, 14, 24, 34]) {
    const plate = kind === 'plate';
    const d = new Doc(), page = roomOf(box), aspect = 0.6;
    d.lineChars = 60;
    d.figAtMm = page.w;
    d.figPx = ((page.w / aspect) * 96) / 25.4;
    // (a tall group whose names need it nearly a page tall, then a block of the same part: its heading, its chart, its words; or a block set as a plate)
    let next: El;
    if (plate) {
      next = block(d, { fig: {}, say: 4 });
      all(next).find((e) => e.tagName === 'h2')!.h = 28;
      all(next).find((e) => e.matches('div.say'))!.children[0]!.text = nextWords;
    } else {
      // (or a block whose case is a lab table: its words run ahead, the table follows the picture)
      const labs = kind === 'labs' ? [el(d, 'div', 'screen', 0, el(d, 'table', 'labs', 120))] : [];
      next = el(d, 'section', 'slide', 0, el(d, 'div', 'top', 0, el(d, 'h2', '', 28), el(d, 'div', 'line-say', 56), el(d, 'figure', 'pic', 210), ...labs),
        el(d, 'div', 'say', 0, para(d, nextWords)), el(d, 'p', 'src', 14));
    }
    const full = notes(d, [block(d, { say: pre }), groupBlock(d, aspect, 0.9 * page.w, 6), next, block(d, { say: 8 })]);
    paginate(d as unknown as Document, asEl(full), { box });
    const sheets = sheetsOf(full), es = all(full), g = es.find((e) => e.matches('figure.fig') && e.classList.contains('group'))!;
    const gi = sheets.findIndex((sh) => all(sh).includes(g)), hi = sheets.findIndex((sh) => all(sh).some((e) => e.tagName === 'h2' && e.h === 27));
    // (while the next block's words go on past the waiting picture, the sheet it waited from is full: none of its columns keeps room for a heading and three lines, or for four lines)
    const nx = es.filter((e) => e.tagName === 'p' && /^Next words/.test(e.text));
    const goesOn = nx.some((p) => es.indexOf(p) > es.indexOf(g)), headed = all(sheets[hi]!).some((e) => e.tagName === 'h2' && e.h === 28);
    if (gi > hi && goesOn) {
      for (const c of regionsOf(sheets[hi]!).at(-1)!.children) {
        const left = c.clientHeight - c.scrollHeight, room = headed ? 5 * LINE_PX : 28 + 56 + 4 * LINE_PX;
        assert.ok(left < room, `${name}, ${kind}, ${pre}: ${Math.round(left)} px of a column left blank while the group's picture waits overleaf`);
      }
    }
    assert.equal(nx.map((p) => p.text).join(' '), nextWords, `${name}, ${kind}, ${pre}: the next block's words print whole, once`);
    // (figures print in their order: none of the blocks after the group prints a figure or a chart ahead of its picture)
    const from = es.findIndex((e) => e.tagName === 'h2' && e.h === 27), at = es.indexOf(g);
    const early = es.slice(from, at).filter((e) => e.matches('figure.fig') || e.matches('figure.pic') || e.tagName === 'table');
    assert.deepEqual(early.map((e) => e.className), [], `${name}, ${kind}, ${pre}: a figure printed ahead of the waiting group`);
    assert.equal(es.filter((e) => e.tagName === 'h2' && e.h === 28).length, 1, `${name}, ${kind}, ${pre}: the next block's heading prints once`);
    assert.deepEqual(colsOver(full), [], `${name}, ${kind}, ${pre}: every column holds what it has room for`);
  }
});

test('text never waits for a figure: past a group\'s picture that waits overleaf, the next part\'s heading and words run ahead, the heading never apart from its first words, the picture one page from its mention at most and figures in their order (design lead, 15 Dec)', () => {
  const nextWords = Array.from({ length: 60 }, (_, i) => `Next words ${i} say one thing.`).join(' ');
  let across = 0, acrossEq = 0;
  for (const [name, box] of BOXES) for (const kind of ['chart', 'plate'] as const) for (const pre of [4, 14, 24, 34]) {
    const d = new Doc(), page = roomOf(box), aspect = 0.6;
    d.lineChars = 60;
    d.figAtMm = page.w;
    d.figPx = ((page.w / aspect) * 96) / 25.4;
    // (the block after the tall group opens the next part of the talk: its small line, its title, then a chart or a figure set as a plate, then its words; the chart's block
    // carries an equation under its key line, words too, which run ahead with the heading (hvpg 12, 15 Dec))
    const next = kind === 'plate' ? block(d, { fig: {}, say: 4, kick: true })
      : el(d, 'section', 'slide', 0, el(d, 'div', 'top', 0, el(d, 'p', 'kick', 14), el(d, 'h2', '', 28), el(d, 'div', 'line-say', 56), el(d, 'div', 'eqs', 20), el(d, 'figure', 'pic', 210)),
        el(d, 'div', 'say', 0, para(d, nextWords)), el(d, 'p', 'src', 14));
    if (kind === 'plate') { all(next).find((e) => e.tagName === 'h2')!.h = 28; all(next).find((e) => e.matches('div.say'))!.children[0]!.text = nextWords; }
    const blocks = [block(d, { say: pre }), groupBlock(d, aspect, 0.9 * page.w, 6), next, block(d, { say: 8 })];
    blocks.forEach((b, i) => {
      b.setAttribute('data-part', i < 2 ? 'One' : 'Two');
      for (const e of all(b)) if (e.tagName === 'h2' || e.matches('figure.fig') || e.matches('figure.pic')) e.setAttribute('data-b', String(i));
    });
    const full = notes(d, blocks);
    paginate(d as unknown as Document, asEl(full), { box });
    const sheets = sheetsOf(full), es = all(full), g = es.find((e) => e.matches('figure.fig') && e.classList.contains('group'))!;
    const on = (e: El): number => sheets.findIndex((sh) => all(sh).includes(e));
    const gi = on(g), hi = on(es.find((e) => e.tagName === 'h2' && e.h === 27)!);
    const kick = es.find((e) => e.matches('p.kick') && !!e.parentElement && all(e.parentElement).some((k) => k.tagName === 'h2' && k.h === 28))!;
    const title = es.find((e) => e.tagName === 'h2' && e.h === 28)!, nx = es.filter((e) => e.tagName === 'p' && /^Next words/.test(e.text));
    // (the part's small line and title print on the page of that part's first words)
    assert.ok(on(kick) === on(title) && on(title) === on(nx[0]!), `${name}, ${kind}, ${pre}: the part's heading (p${on(kick) + 1}, p${on(title) + 1}) apart from its first words (p${on(nx[0]!) + 1})`);
    // (the waiting picture lands no more than one page after its first mention, its block's heading; and figures print in their blocks' order, so their numbers run in page order.
    // A figure that waits behind a picture nearly a page tall can still land two pages on: elastic figures (design lead rule 3, 15 Dec) are what set it smaller to land a page on)
    const figs = es.filter((e) => (e.matches('figure.fig') || e.matches('figure.pic')) && e.getAttribute('data-b') != null);
    for (const f of figs.filter((x) => x === g)) {
      const b = f.getAttribute('data-b'), fp = on(f), hp = on(es.find((e) => e.tagName === 'h2' && e.getAttribute('data-b') === b)!);
      assert.ok(fp >= hp && fp - hp <= 1, `${name}, ${kind}, ${pre}: block ${b}'s figure on p${fp + 1}, its heading on p${hp + 1}`);
    }
    const order = figs.map((f) => Number(f.getAttribute('data-b')));
    assert.deepEqual(order, [...order].sort((a, b) => a - b), `${name}, ${kind}, ${pre}: figures out of their order`);
    // (while the next part's words run ahead, the page the picture waited from is full: no column keeps room for its heading and three lines)
    const ahead = nx.some((p) => es.indexOf(p) < es.indexOf(g) && on(p) < gi);
    if (ahead) {
      across++;
      if (kind === 'chart') acrossEq++;
      for (const c of regionsOf(sheets[hi]!).at(-1)!.children) {
        const left = c.clientHeight - c.scrollHeight;
        assert.ok(left < 14 + 28 + 56 + 4 * LINE_PX, `${name}, ${kind}, ${pre}: ${Math.round(left)} px of a column left blank while the picture waits overleaf`);
      }
    }
    assert.equal(nx.map((p) => p.text).join(' '), nextWords, `${name}, ${kind}, ${pre}: the next part's words print whole, once`);
    assert.equal(es.filter((e) => e.tagName === 'h2' && e.h === 28).length, 1, `${name}, ${kind}, ${pre}: the next part's heading prints once`);
    assert.deepEqual(colsOver(full), [], `${name}, ${kind}, ${pre}: every column holds what it has room for`);
  }
  // (the words did run on past the picture across the part's heading, where the page had room for them: they waited for the figure before)
  assert.ok(across > 0, 'the next part\'s words never ran ahead of the waiting picture');
  assert.ok(acrossEq > 0, 'a heading with an equation under it never ran ahead of the waiting picture');
});

test('a figure\'s names face the margin, never the words: a plate sets its figure on the side its names stand on and its words on the other, on every paper (owner, 15 Dec)', () => {
  // (names as figures/svg.ts writes them, x y w h f in the stage's units, the stage 875 wide: on the right, on the left, in a column beside the drawing, or on both sides alike)
  const named = (d: Doc, xs: number[], col?: 'l' | 'r'): El[] => xs.map((x) => {
    const g = el(d, 'g', '');
    g.setAttribute('data-name', `${x} 100 120 30 14`);
    if (col) g.setAttribute('data-col', `${col} 0 0`);
    return g;
  });
  const svgWith = (d: Doc, names: El[]): El => { const s = el(d, 'svg', '', 0, ...names); s.setAttribute('viewBox', '0 0 875 700'); return s; };
  const d0 = new Doc();
  assert.equal(nameSide(asEl(svgWith(d0, named(d0, [600, 700, 650, 100])))), 'r', 'three names right, one left: right');
  assert.equal(nameSide(asEl(svgWith(d0, named(d0, [20, 60, 700])))), 'l', 'two names left, one right: left');
  assert.equal(nameSide(asEl(svgWith(d0, named(d0, [20, 700])))), null, 'one each side: no side');
  assert.equal(nameSide(asEl(svgWith(d0, named(d0, [20, 40], 'r')))), 'r', 'a column of names stands on its column\'s side');
  assert.equal(nameSide(asEl(svgWith(d0, []))), null, 'no names: no side');
  assert.equal(nameSide(asEl(svgWith(d0, named(d0, [600, 700, 20, 40, 60])))), 'l', 'more on the left: left, so most names face the margin');
  assert.ok(NAME_SIDE_RATIO >= 1, 'a side is where most of the names are');
  // (a block alone on its sheet: the page maker may stand a figure with no room for words as a centred hero, which has no words to face away from, so the rule is read where words stand beside it)
  let beside = 0;
  for (const [name, box] of BOXES) for (const side of ['l', 'r'] as const) for (const say of [10, 16, 22, 30]) {
    const d = new Doc();
    const b = block(d, { fig: {}, say });
    const svg = all(b).find((e) => e.tagName === 'svg' && e.getAttribute('data-wrap') != null)!;
    svg.setAttribute('data-wrap-l', svg.getAttribute('data-wrap')!);
    svg.append(...named(d, side === 'r' ? [620, 700, 660] : [10, 40, 80]));
    const full = notes(d, [b]);
    paginate(d as unknown as Document, asEl(full), { box });
    const plates = sheetsOf(full).flatMap((s) => bandsOf(s).filter((x) => x.classList.contains('plate-band'))).flatMap((x) => x.children).filter((e) => e.classList.contains('plate') && !e.classList.contains('at-c'));
    for (const p of plates) { beside++; assert.equal(p.classList.contains('at-r'), side === 'r', `${name}, say ${say}: names on the ${side === 'r' ? 'right' : 'left'}, a plate set its figure ${p.classList.contains('at-r') ? 'right' : 'left'}`); }
  }
  assert.ok(beside > 0, 'some plate stands with words beside it');
});

test('the front matter on page 1: the objectives always there, after block 1 or under Fig. 1 or beside it, never ahead of block 1 in a column; the running order on page 1 or opening page 2; no name of the figure under 6.5 pt (design lead A4, 14 Dec)', async () => {
  const { figureOf } = await import('../src/ui/deck/notes-wrap.ts');
  // (block 1 short or long, the objectives short or tall, the cover short or tall enough that nothing can stand under the figure)
  for (const [name, box] of BOXES) for (const say of [2, 6, 10, 14]) for (const tall of [60, 140]) for (const cov of [120, 300]) {
    const d = new Doc(), at = `${name}, say ${say}, objectives ${tall}, cover ${cov}`;
    // (the opening plate's block, its sources marked, its figure naming a place in letters that print at 6.5 pt only at 84 mm wide or more)
    const b = block(d, { fig: {}, say, picH: 120 });
    all(b).find((e) => e.className === 'src')!.text = 'Source: the first block.';
    const g = d.createElement('g');
    g.setAttribute('data-name', '10 10 60 12 8');
    all(b).find((e) => e.tagName === 'svg')!.append(g);
    const floorW = figureOf(b as unknown as HTMLElement)!.floorW;
    // (the objectives and the running order on the cover, as handout.ts writes them)
    const cover = el(d, 'header', 'cover', cov, el(d, 'div', 'aims', tall), el(d, 'nav', 'rail', 90));
    const full = el(d, 'section', 'layout full', 0, cover, b, block(d, { say: 8 }), el(d, 'p', 'foot', 20));
    d.body.append(el(d, 'main', '', 0, full));
    paginate(d as unknown as Document, asEl(full), { box });
    const es = all(full), rail = es.find((e) => e.className === 'rail')!, aims = es.find((e) => e.className.split(' ').includes('aims'))!;
    const src = es.find((e) => e.text === 'Source: the first block.')!, [one, two] = sheetsOf(full);
    assert.ok(all(one!).includes(aims), `${at}: the objectives are on page 1`);
    const first2 = two ? regionsOf(two)[0]?.children[0]?.children[0] : undefined;
    assert.ok(all(one!).includes(rail) || first2 === rail, `${at}: the running order is on page 1, or opens page 2 before anything else`);
    const inCol = all(full).some((c) => c.className === 'col' && all(c).includes(aims));
    assert.ok(!inCol || es.indexOf(src) < es.indexOf(aims), `${at}: no column prints block 1's sources after the objectives`);
    // (where block 1 ends on page 1, nothing of it prints after the objectives, unless they head the words beside the figure, before all of block 1's words)
    const beside = aims.parentElement?.className === 'plate-text';
    if (all(one!).includes(src) && !beside) assert.ok(es.indexOf(src) < es.indexOf(aims), `${at}: block 1 ends on page 1, so the objectives follow it`);
    if (beside) assert.equal(aims.parentElement!.children.find((k) => !k.className.includes('plate-sp')), aims, `${at}: beside the figure the objectives come first`);
    const body = all(one!).find((e) => e.className === 'plate-body');
    if (body) assert.ok(parseFloat(body.style.getPropertyValue('--fw')) >= floorW - 0.01, `${at}: the opening figure is ${body.style.getPropertyValue('--fw')} wide, its names need ${floorW.toFixed(1)} mm`);
  }
});

test('every piece of a case prints once: what is left of a plate\'s block is laid as copies, so a trial lay never empties the case it measured (gastric-varices p1, 14 Dec)', () => {
  // (a case and its readings in the block of a plate, opening the notes and further on, with words long enough that the case goes on under the plate)
  for (const [name, box] of BOXES) for (const say of [4, 10, 18]) for (const lead of [false, true]) {
    const d = new Doc();
    const b = block(d, { fig: {}, say, picH: 120 });
    const screen = all(b).find((e) => e.className === 'screen')!;
    const caseP = el(d, 'p', 'case', 120), labs = el(d, 'table', 'labs', 90);
    caseP.text = 'CASE-ONE'; labs.text = 'LABS-TWO';
    screen.append(caseP, labs);
    // (the opening paragraph, its drop cap marked as handout.ts writes it: the case then follows the background (fill, s.lead) and waits whole for the columns under the plate)
    if (!lead) all(b).find((e) => e.className === 'say')!.children[0]!.className = 'lead';
    const full = el(d, 'section', 'layout full', 0, ...(lead ? [block(d, { say: 12 })] : []), b, block(d, { say: 8 }), el(d, 'p', 'foot', 20));
    d.body.append(el(d, 'main', '', 0, full));
    paginate(d as unknown as Document, asEl(full), { box });
    for (const t of ['CASE-ONE', 'LABS-TWO']) {
      assert.equal(all(sheetsOf(full)[0]!.parentElement!).filter((e) => e.text === t).length, 1, `${name}, say ${say}, ${lead ? 'after a block' : 'opening'}: ${t} prints once`);
    }
  }
});

test('over a plate, no column holds a piece beside an empty one: the block after it goes on in the empty column instead (design lead A11, 14 Dec)', () => {
  // (talks of short and long blocks, a figure's block after them, on Letter, A4 and the iPhone sheet: whatever is left over a plate is shared between both columns, or the plate waits)
  const held = (c: El): number => c.children.reduce((a, k) => a + k.height, 0);
  for (const [name, box] of BOXES) for (const a of [3, 7, 11, 15, 21]) for (const b of [2, 5, 9]) {
    const d = new Doc();
    const full = notes(d, [block(d, { say: a }), block(d, { say: b }), block(d, { fig: {}, say: 6 }), block(d, { say: a }), block(d, { fig: {}, say: 4 }), block(d, { say: 8 })]);
    paginate(d as unknown as Document, asEl(full), { box });
    for (const [i, sh] of sheetsOf(full).entries()) for (const [j, r] of sh.children.entries()) {
      if (r.className !== 'cols' || sh.children[j + 1]?.className !== 'band plate-band') continue;
      const hs = r.children.map(held);
      assert.ok(Math.min(...hs) > 0 || Math.max(...hs) <= LINE_PX + 1e-6, `${name}, blocks of ${a} and ${b}, page ${i + 1}: ${hs.map((h) => (h / LINE_PX).toFixed(1)).join(' and ')} lines over the plate`);
    }
  }
});

test('a paragraph runs on past a plate as magazine runaround: beside the figure it breaks between sentences, never on a hyphenated line, and the column under it starts on the next line of the grid (design lead A11, 14 Dec)', () => {
  // (the grid: the column under the plate is set down to the next line of the words' grid at or under the plate's foot, never a line more)
  const L = (13.2 * 25.4) / 72;
  assert.equal(gridShift(0, L), 0, 'the last line ends at the foot: the column starts there');
  assert.ok(Math.abs(gridShift(1, L) - (L - 1)) < 1e-9, 'a millimetre short of the foot: set down to the next line');
  assert.ok(Math.abs(gridShift(L, L)) < 1e-9, 'a whole line short: no set-down');
  assert.ok(Math.abs(gridShift(2.5 * L, L) - 0.5 * L) < 1e-9, 'two and a half lines short: half a line');
  assert.ok([0.3, 1, 4, 7.7, 12].every((g) => gridShift(g, L) >= 0 && gridShift(g, L) < L), 'never a line or more of its own');
  // (the break: the words beside the figure end with a sentence, so the width changes at a sentence's end, never inside a word)
  let seen = 0;
  for (const [name, box] of BOXES) for (const say of [8, 14, 22]) {
    const d = new Doc();
    d.lineChars = 60;
    const full = notes(d, [block(d, { say: 2 }), block(d, { fig: {}, say }), block(d, { say: 6 })]);
    paginate(d as unknown as Document, asEl(full), { box });
    for (const text of all(full).filter((e) => e.className === 'plate-text')) {
      const ps = all(text).filter((e) => e.tagName === 'p' && e.text);
      const plate = text.closest('section');
      if (!ps.length || !plate?.classList.contains('open')) continue;
      seen++;
      assert.match(ps.at(-1)!.text, /[.?!]$/, `${name}, ${say}: the words beside the figure end with a sentence: "…${ps.at(-1)!.text.slice(-30)}"`);
    }
  }
  assert.ok(seen > 0, 'some plate\'s words go on in the columns');
});

test('the sheets laid in turns (paginateIn) are the sheets laid in one go, and the laying rests at least once for each sheet it lays (the app is never held for the whole laying)', async () => {
  const build = (): { d: Doc; full: El } => {
    const d = new Doc();
    return { d, full: notes(d, [6, 3, 40, 5, 90, 8, 2].map((n, i) => block(d, { say: n, ...([true, false, true, true, true, false, false][i] ? { fig: {} } : {}) }))) };
  };
  const shape = (full: El): string => all(full).map((e) => `${e.tagName}.${e.className}`).join('|');
  const a = build(), b = build(), box = sheetBox();
  const nA = paginate(a.d as unknown as Document, asEl(a.full), { box, head: 'Talk', label: 'Lecture notes' });
  let rests = 0;
  const nB = await paginateIn(b.d as unknown as Document, asEl(b.full), { box, head: 'Talk', label: 'Lecture notes' }, () => { rests++; });
  assert.equal(nB, nA);
  assert.equal(shape(b.full), shape(a.full), 'the same sheets');
  assert.ok(rests >= nA, `rested ${rests} times for ${nA} sheets`);
});

test('a watch over the laying hears every sheet; one that can spare no time lays the first laying only, and one that can spare all lays exactly the sheets an unwatched laying does (20 Dec, stuck at 94%)', async () => {
  const build = (): { d: Doc; full: El } => {
    const d = new Doc();
    return { d, full: notes(d, [6, 3, 40, 5, 90, 8, 2].map((n, i) => block(d, { say: n, ...([true, false, true, true, true, false, false][i] ? { fig: {} } : {}) }))) };
  };
  const shape = (full: El): string => all(full).map((e) => `${e.tagName}.${e.className}`).join('|');
  const box = sheetBox(), plain = build();
  const n0 = paginate(plain.d as unknown as Document, asEl(plain.full), { box, head: 'Talk', label: 'Lecture notes' });
  const run = async (spare: boolean) => {
    const b = build(), layings: number[] = [];
    let sheets = 0;
    const watch = { laying: (k: number) => layings.push(k), sheet: () => { sheets++; }, spare: () => spare };
    const n = await paginateIn(b.d as unknown as Document, asEl(b.full), { box, head: 'Talk', label: 'Lecture notes', watch }, () => undefined);
    return { n, layings, sheets, shape: shape(b.full) };
  };
  const all1 = await run(true), none = await run(false);
  assert.equal(all1.n, n0);
  assert.equal(all1.shape, shape(plain.full), 'watching changes nothing laid');
  assert.deepEqual(none.layings, [0], 'no time to spare: the first laying only');
  assert.ok(none.sheets >= none.n && all1.sheets >= all1.n, 'every sheet kept is heard');
});

test('a figure drawn in the wide frame spans the sheet as a hero wherever its block stands, not only where it opens a part; any other wide view that opens no part, and a near-square one, stay as they were', () => {
  const d = new Doc();
  const hero = (aspect: number, kick: boolean, wide = false): boolean => storyOf(asEl(block(d, { fig: { aspect, wide }, say: 6, kick })))!.hero;
  assert.equal(hero(1.56, false, true), true, 'a wide-frame figure mid-part is a hero');
  assert.equal(hero(2.4, false, true), true, 'the wider, the more so');
  assert.equal(hero(1.9, false, false), false, 'a wide view not drawn in the wide frame that opens no part is a column plate as before');
  assert.equal(hero(HERO_ASPECT, true), true, 'a wide view that opens a part is a hero as before');
  assert.equal(hero(1.03, false, true), false, 'a near-square figure is never a hero, marked or not');
});

test('a wide-frame figure in the middle of a part is laid across the sheet, its block\'s words kept, its figure printed once, on every sheet size', () => {
  for (const [name, box] of BOXES) {
    const d = new Doc();
    const full = notes(d, [block(d, { say: 6 }), block(d, { fig: { aspect: 1.6, wide: true, rows: Array(48).fill(1).join(',') }, say: 5 }), block(d, { say: 4 })]);
    paginate(d as unknown as Document, asEl(full), { box, head: 'Talk' });
    assert.equal(all(full).filter((e) => e.classList.contains('fig')).length, 1, `${name}: the figure once`);
    const plates = sheetsOf(full).flatMap((s) => bandsOf(s).filter((b) => b.classList.contains('plate-band')));
    assert.equal(plates.length, 1, `${name}: the panorama is a plate across the sheet`);
    assert.equal(sentenceCount(full), 6 + 5 + 4, `${name}: no sentence lost`);
  }
});

test('a chart beside a plate\'s figure is as wide as the room allows, between four fifths of a column and a column, never the narrowest at once', () => {
  const doc = new Doc();
  const widthOf = (q: El): number => Number(/\* ([\d.]+)\)/.exec(q.vars.width ?? '')?.[1] ?? 1);
  // (the room: the chart overflows past `fits` of a column wide)
  const lay = (fits: number): { share: number; over: boolean } => {
    const q = el(doc, 'figure', 'pic');
    const over = (): boolean => widthOf(q) > fits + 1e-9;
    chartWidest(asEl(q), over);
    return { share: widthOf(q), over: over() };
  };
  const roomy = lay(0.97);
  assert.ok(roomy.share > 0.95 && roomy.share <= 0.97 + 1e-9 && !roomy.over, `97% of a column fits, the chart is at ${roomy.share}`);
  const half = lay(0.9);
  assert.ok(half.share > 0.88 && half.share <= 0.9 + 1e-9 && !half.over, `90% fits, the chart is at ${half.share}`);
  assert.equal(lay(0.8).share, CHART_SHARE, 'where only the narrowest fits, it stays there');
  const none = lay(0.5);
  assert.equal(none.share, CHART_SHARE);
  assert.ok(none.over, 'where not even the narrowest fits the caller still sees an overflow and drops it');
});

test('a key line runs the whole measure it stands in, a plate sets no measure of its own on it (the CSS: notes-sizes.test.ts)', () => {
  const d = new Doc(), s = storyOf(asEl(block(d, { fig: { aspect: HERO_ASPECT }, say: 6, kick: true })))!;
  const g = plateOf(s.rows, s.aspect, letter.w, figShare(letter.h), s.key);
  const line = (plateEls(s, g, 'l', 0) as unknown as Record<string, El>).head!.children.find((c) => c.className === 'line-say')!;
  assert.equal(line.vars['max-width'], undefined, 'a plate sets no width of its own on its key line');
});

test('a review question stays whole and its answer goes on in the next column: pieces print the answer once, two lines at least each (owner, 17 Dec)', () => {
  let broke = 0;
  const words = (n: number, w: string): string => `${Array.from({ length: n }, (_, i) => `${w}${i}`).join(' ')}.`;
  for (const [name, box] of BOXES) for (const pre of [4, 8, 12, 16, 20]) {
    const d = new Doc();
    d.lineChars = 60;
    const li = el(d, 'li', '', 0, el(d, 'p', 'q', 0), el(d, 'p', 'a', 0));
    li.setAttribute('data-n', '2');
    li.children[0]!.text = words(8, 'ask');
    li.children[1]!.text = words(60, 'ans');
    const check = el(d, 'section', 'check later', 0, el(d, 'p', 'lbl', 14), el(d, 'h2', '', 26), el(d, 'ol', '', 0,
      el(d, 'li', '', 0, el(d, 'p', 'q', 0), el(d, 'p', 'a', 0)), li));
    check.children.at(-1)!.children[0]!.children[0]!.text = words(8, 'first');
    check.children.at(-1)!.children[0]!.children[1]!.text = words(6, 'one');
    const full = notes(d, [block(d, { say: pre }), block(d, { say: 6 })]);
    full.insertBefore(check, full.children.at(-1)!);
    paginate(d as unknown as Document, asEl(full), { box });
    const qs = all(full).filter((e) => e.className === 'q' && /ask\d/.test(e.text)), as = all(full).filter((e) => e.className === 'a' && /ans\d/.test(e.text));
    assert.equal(qs.length, 1, `${name}, ${pre}: the question prints once, whole`);
    assert.equal(as.map((e) => e.text).join(' '), words(60, 'ans'), `${name}, ${pre}: the answer prints whole, once`);
    if (as.length > 1) broke++;
    for (const a of as) assert.ok(as.length === 1 || a.text.length >= 75, `${name}, ${pre}: a piece of the answer holds two lines`);
    assert.deepEqual(colsOver(full), [], `${name}, ${pre}: every column holds what it has room for`);
  }
  assert.ok(broke > 0, 'the walk meets an answer that goes on (not vacuous)');
});

test('a split review at the end of the notes keeps every question and answer whole through last-sheet balance (joined)', () => {
  let broke = 0;
  const words = (n: number, w: string): string => `${Array.from({ length: n }, (_, i) => `${w}${i}`).join(' ')}.`;
  for (const [name, box] of BOXES) for (const pre of [8, 12, 16, 20, 24, 28, 32, 36]) {
    const d = new Doc();
    d.lineChars = 60;
    const items = [0, 1, 2].map((k) => {
      const li = el(d, 'li', '', 0, el(d, 'p', 'q', 0), el(d, 'p', 'a', 0), el(d, 'p', 'src', 14));
      li.setAttribute('data-n', String(k + 1));
      li.children[0]!.text = words(10, `q${k}x`);
      li.children[1]!.text = words(k < 2 ? 120 : 25, `a${k}x`);
      return li;
    });
    const check = el(d, 'section', 'check', 0, el(d, 'p', 'lbl', 14), el(d, 'h2', '', 26), el(d, 'ol', '', 0, ...items));
    const full = notes(d, [block(d, { say: pre }), check]);
    paginate(d as unknown as Document, asEl(full), { box });
    for (let k = 0; k < 3; k++) {
      const qs = all(full).filter((e) => e.className === 'q' && e.text.includes(`q${k}x0`));
      const as = all(full).filter((e) => e.className === 'a' && e.text.includes(`a${k}x`));
      assert.equal(qs.length, 1, `${name}, ${pre}, q${k}: prints once`);
      assert.equal(as.map((e) => e.text).join(' '), words(k < 2 ? 120 : 25, `a${k}x`), `${name}, ${pre}, a${k}: answer prints once after balance`);
      if (as.length > 1) broke++;
    }
    assert.deepEqual(colsOver(full), [], `${name}, ${pre}: every column holds what it has room for`);
  }
  assert.ok(broke > 0, 'last-sheet review meets an answer split before balance');
});

test('splitting an answer between words never leaves a comparison sign dangling at a column\'s foot', () => {
  let broke = 0;
  const text = `${Array.from({ length: 8 }, () => 'Criteria apply when HVPG ≥ 10 mmHg or LSM ≥ 25 kPa in practice').join('. ')}.`;
  for (const pre of [4, 8, 12, 16, 20, 24]) {
    const d = new Doc();
    d.lineChars = 60;
    const li = el(d, 'li', '', 0, el(d, 'p', 'q', 0), el(d, 'p', 'a', 0));
    li.children[0]!.text = 'Which threshold applies here in patients with cACLD?';
    li.children[1]!.text = text;
    const check = el(d, 'section', 'check', 0, el(d, 'p', 'lbl', 14), el(d, 'h2', '', 26), el(d, 'ol', '', 0, li));
    const full = notes(d, [block(d, { say: pre }), check, block(d, { say: 4 })]);
    paginate(d as unknown as Document, asEl(full), { box: sheetBox() });
    const as = all(full).filter((e) => e.className === 'a' && e.text.includes('Criteria'));
    assert.equal(as.map((e) => e.text).join(' '), text, `${pre}: full text kept`);
    if (as.length > 1) {
      broke++;
      for (const a of as) assert.doesNotMatch(a.text, /[<>≤≥=±≈~]$/, `${pre}: piece "${a.text.slice(-12)}" ends on a comparison sign`);
    }
  }
  assert.ok(broke > 0, 'meets sign-bearing answer split');
});

test('an inline ask question stays whole while its long answer continues in the next column, including at the end of notes', () => {
  let broke = 0;
  const words = (n: number, w: string): string => `${Array.from({ length: n }, (_, i) => `${w}${i}`).join(' ')}.`;
  for (const [name, box] of BOXES) for (const pre of [4, 6, 8, 10, 12]) {
    const d = new Doc();
    d.lineChars = 60;
    const ask = el(d, 'div', 'ask', 0, el(d, 'p', 'lbl', 14), el(d, 'p', 'q', 0), el(d, 'p', 'a', 0));
    ask.children[1]!.text = words(8, 'askq');
    ask.children[2]!.text = words(400, 'aska');
    const sec = el(d, 'section', 'slide', 0, el(d, 'div', 'top', 0, el(d, 'h2', '', 26), el(d, 'div', 'line-say', 56)), ask, el(d, 'p', 'src', 14));
    const full = notes(d, [block(d, { say: pre }), sec]);
    paginate(d as unknown as Document, asEl(full), { box });
    const qs = all(full).filter((e) => e.className === 'q' && /askq\d/.test(e.text));
    const as = all(full).filter((e) => e.className === 'a' && /aska\d/.test(e.text));
    const conts = all(full).filter((e) => e.hasClass('ask') && e.hasClass('cont'));
    assert.equal(qs.length, 1, `${name}, ${pre}: inline ask question prints once`);
    assert.equal(as.map((e) => e.text).join(' '), words(400, 'aska'), `${name}, ${pre}: inline ask answer prints once`);
    for (const c of conts) assert.ok(!c.children.some((k) => k.className === 'q'), `${name}, ${pre}: continued ask holds no duplicate question`);
    if (as.length > 1) broke++;
    assert.deepEqual(colsOver(full), [], `${name}, ${pre}: every column holds what it has room for`);
  }
  assert.ok(broke > 0, 'the walk meets an inline ask answer that continues');
});

test('a figure that waited for the next column never joins the question before it, and that question keeps its Sources line when the columns are laid again (Gastric varices 3)', () => {
  const d = new Doc(), from = asEl(el(d, 'section', 'slide', 0)), src = asEl(el(d, 'p', 'src', 14));
  const ask = asEl(el(d, 'div', 'ask', 0, el(d, 'p', 'q', 14), el(d, 'p', 'a', 30))), fig = asEl(el(d, 'div', 'top cont', 0, el(d, 'figure', 'pic', 200)));
  const out = joined([{ el: ask, from, first: false, last: false, tail: src }, { el: fig, from, first: false, last: true, goesOn: true }]);
  assert.deepEqual(out.map((u) => u.el), [ask, fig]);
  assert.equal(out[0]!.tail, src);
});

test('the words of a block whose heading stands over a wide algorithm never print before that heading (Gastric varices 4)', () => {
  for (const [name, box] of BOXES) for (const pre of [6, 9, 12, 15, 18, 21, 24, 27, 30]) for (const second of [6, 14, 22]) {
    const d = new Doc();
    d.lineChars = 60;
    const say = el(d, 'p', '', 0), h = el(d, 'h2', 'algo-h', 26);
    say.text = Array.from({ length: 160 }, (_, i) => `own${i}`).join(' ') + '.';
    const algo = el(d, 'section', 'slide', 0, el(d, 'div', 'top', 0, h, el(d, 'div', 'line-say', 56), el(d, 'figure', 'pic wide', 420)), el(d, 'div', 'say', 0, say));
    const full = notes(d, [block(d, { say: pre }), block(d, { say: second }), algo, block(d, { say: 40 })]);
    paginate(d as unknown as Document, asEl(full), { box });
    const order = all(full), head = order.findIndex((e) => e.hasClass('algo-h')), words = order.findIndex((e) => /own0\b/.test(e.text));
    assert.ok(head >= 0 && words > head, `${name}, ${pre}, ${second}: the words stand at ${words}, their heading at ${head}`);
  }
});
