// The figures' names on paper keep off the drawing's ink (owner's rules, 13 Dec 2026, ruled on the design samples, for every figure of every talk and custom deck): a name slides off a vessel
// stroke to the nearest clear ground, tries two lines where one finds none, stays out of the faded edge, and three or more names crowded at one side leave the drawing for a column with
// elbow leaders. Synthetic ink grids (wrap.ts inkGrid's form), node only: grow.ts plans, figures/names-dom.ts writes the SVG.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GROW_MAX, REACH, edgeColumns, fadeInset, inkCost, linkLeaders, placeNames, stackOf, stackedAt, widenRows, type Ink, type NameBox, type Rect } from '../src/ui/deck/figures/grow.ts';
import { DENSE_WIDE_CAPTION_PT, QUIET_PT, columnNames, dropRepeats, evenNames, layNames, orphan, organCaption, printType, zeroRise } from '../src/ui/deck/figures/names-dom.ts';
import { FEATHER, GRID_W, SEAM, inkAttr, inkGrid } from '../src/ui/deck/figures/wrap.ts';

const PIC = { w: 818, h: 792 }, UNIT = 70 / 818;   // a figure printed 70 mm wide: 13.6-unit names print near 3.3 pt and grow
const CW = 160, CH = Math.round((CW * PIC.h) / PIC.w);
/** An ink grid over PIC with `on(x, y)` (picture units at each cell's middle) as the strong ink. */
function inkOf(on: (x: number, y: number) => boolean): Ink {
  const grid = new Uint8Array(CW * CH);
  for (let r = 0; r < CH; r++) for (let c = 0; c < CW; c++) grid[r * CW + c] = on(((c + 0.5) * PIC.w) / CW, ((r + 0.5) * PIC.h) / CH) ? 1 : 0;
  return { w: CW, h: CH, grid };
}
const sums = (ink: Ink): Float64Array => {
  const W = ink.w + 1, s = new Float64Array(W * (ink.h + 1));
  for (let y = 0; y < ink.h; y++) { let row = 0; for (let x = 0; x < ink.w; x++) { row += ink.grid[y * ink.w + x]!; s[(y + 1) * W + x + 1] = s[y * W + x + 1]! + row; } }
  return s;
};
/** Where a laid name stands, picture units. */
const laidBox = (b: NameBox, g: { k: number; dx: number; dy: number }): Rect =>
  ({ x: b.x + b.w / 2 - (b.w * g.k) / 2 + g.dx, y: b.y + b.h / 2 - (b.h * g.k) / 2 + g.dy, w: b.w * g.k, h: b.h * g.k });

test('a name grown on a vessel stroke slides to the nearest clear ground within reach; a clear name stays put', () => {
  // (a vertical vessel 24 units wide down the middle of the figure)
  const ink = inkOf((x) => x > 400 && x < 416), name = { x: 393, y: 300, w: 30, h: 17, f: 13.6 };
  const [g] = placeNames([{ box: name, anchor: { x: 408, y: 330 } }], PIC, UNIT, { ink });
  const at = laidBox(name, g!);
  assert.ok(g!.k > 1, 'it still grows toward 8 pt');
  assert.equal(inkCost(ink, sums(ink), at, PIC, 0), 0, 'its box covers no ink');
  assert.ok(Math.hypot(g!.dx, g!.dy) <= REACH * PIC.w * Math.SQRT2 + 1, 'within reach');
  // (the same name away from the vessel is grown about its middle and not moved)
  const clear = { x: 120, y: 300, w: 60, h: 17, f: 13.6 };
  const [c] = placeNames([{ box: clear }], PIC, UNIT, { ink });
  assert.equal(c!.dx, 0); assert.equal(c!.dy, 0); assert.equal(c!.two, false);
});

test('two names never land on each other when they slide', () => {
  const ink = inkOf((x) => x > 400 && x < 424);
  const a = { x: 380, y: 300, w: 60, h: 17, f: 13.6 }, b = { x: 300, y: 300, w: 60, h: 17, f: 13.6 };
  const g = placeNames([{ box: a, anchor: { x: 410, y: 330 } }, { box: b, anchor: { x: 330, y: 330 } }], PIC, UNIT, { ink });
  const A = laidBox(a, g[0]!), B = laidBox(b, g[1]!);
  assert.ok(!(A.x < B.x + B.w && B.x < A.x + A.w && A.y < B.y + B.h && B.y < A.y + A.h), 'they clear');
});

test('a long name with no clear one-line spot is set in two lines (words, then value and unit, from the left) and keeps the version that covers less ink', () => {
  // (vessels 40 units wide every 160: the ground between holds a two-line name but never the one-line one)
  const ink = inkOf((x) => x % 160 < 40);
  const texts = [{ x: 300, y: 400, size: 13.6 }, { x: 395, y: 397, size: 22.9 }, { x: 432, y: 400, size: 13.6 }];
  const box = { x: 300, y: 385.7, w: 170, h: 28.6, f: 13.6 }, two = stackOf(box, texts)!;
  assert.ok(two && two.box.w < box.w && two.box.h > box.h, 'two lines: narrower and taller');
  assert.deepEqual(stackedAt(two, texts[1]!), { x: 300, y: 397 + two.l1 }, 'the value starts line 2 at the name\'s left');
  assert.deepEqual(stackedAt(two, texts[0]!), { x: 300, y: box.y + two.l1 / 2 }, 'the words stay on line 1');
  // (its label names a point beside it, so it may go as far as clear ground is, a leader back there)
  const [g] = placeNames([{ box, two, anchor: { x: 290, y: 400 } }], PIC, 0.3, { ink });
  assert.equal(g!.two, true, 'set in two lines');
  assert.equal(inkCost(ink, sums(ink), laidBox(two.box, g!), PIC, 0), 0, 'clear of every vessel');
  // (a name with no larger value has nothing for line 2)
  assert.equal(stackOf(box, [{ x: 300, y: 400, size: 13.6 }, { x: 350, y: 400, size: 13.6 }]), null);
  // (on clear ground the one line is kept)
  const [c] = placeNames([{ box, two }], PIC, 0.3, { ink: inkOf(() => false) });
  assert.equal(c!.two, false);
});

test('names stay out of the fade at the picture\'s own edge, ink or none', () => {
  const inset = fadeInset(PIC, SEAM, GRID_W, FEATHER);
  assert.ok(inset > FEATHER * PIC.h && inset < 0.12 * PIC.w);
  const names = [{ x: 4, y: 300, w: 60, h: 17, f: 13.6 }, { x: 790, y: 770, w: 40, h: 17, f: 13.6 }];
  for (const ink of [null, inkOf((x) => x > 400 && x < 424)]) {
    placeNames(names.map((box) => ({ box })), PIC, UNIT, { ink, inset }).forEach((g, i) => {
      const b = laidBox(names[i]!, g);
      assert.ok(b.x >= inset - 0.2 && b.y >= inset - 0.2 && b.x + b.w <= PIC.w - inset + 0.2 && b.y + b.h <= PIC.h - inset + 0.2, `name ${i} inside the shown part`);
    });
  }
});

test('three names hung on dots at the left edge stand in a column beside the drawing, in their dots\' order, with elbow leaders, and the view widens to hold them', () => {
  const names = [{ x: 90, y: 360, w: 80, h: 17, f: 13.6 }, { x: 90, y: 400, w: 190, h: 28.6, f: 13.6 }, { x: 90, y: 440, w: 70, h: 17, f: 13.6 }];
  const dots = [{ x: 30, y: 395 }, { x: 40, y: 370 }, { x: 30, y: 420 }];
  // (each leader from its dot to its name's left side: names 0, 1, 2 hang on dots 1, 0, 2)
  const leads = [[dots[1]!, { x: 88, y: 368 }], [dots[0]!, { x: 88, y: 400 }], [dots[2]!, { x: 88, y: 448 }]] as const;
  const links = linkLeaders(names, dots, leads, PIC.w);
  assert.deepEqual(links.map((l) => [l.name, l.lead]).sort(), [[0, 0], [1, 1], [2, 2]]);
  const two = { box: { x: 90, y: 400, w: 110, h: 45.6, f: 13.6 }, w1: 110, w2: 80, l1: 17, vx: 205 };
  const cols = edgeColumns([{ box: names[0]! }, { box: names[1]!, two }, { box: names[2]! }], links, PIC);
  assert.equal(cols.names.length, 3);
  assert.ok(cols.ext.l >= 110 * GROW_MAX && cols.ext.r === 0, 'the view widens on the left by the widest grown name and its gap');
  const order = [...cols.names].sort((a, b) => a.about.y - b.about.y).map((c) => c.name);
  assert.deepEqual(order, [0, 1, 2], 'in the order of their dots down the figure');
  for (const c of cols.names) {
    assert.equal(c.side, 'l');
    assert.ok(Math.abs(c.box.x + c.box.w - c.about.x) < 1e-6 && c.about.x < 0, 'right-aligned to the column, outside the drawing');
    assert.ok(c.about.x - c.box.w * GROW_MAX >= -cols.ext.l - 1e-6, 'inside the widened view at the most it grows');
    assert.equal(c.path.length, 3);
    assert.deepEqual(c.path[0], links.find((l) => l.name === c.name)!.dot, 'its leader starts at its own dot');
    assert.ok(c.path[1].y === c.about.y && c.path[2].y === c.about.y && c.path[1].x > c.path[2].x && c.path[2].x > c.about.x, 'an elbow, then level into the column');
  }
  assert.equal(cols.names.find((c) => c.name === 1)!.two, true, 'the long name with a value breaks in two');
  // (grown as far as they ever grow, the column's names never meet)
  const ys = [...cols.names].sort((a, b) => a.about.y - b.about.y).map((c) => [c.about.y - (c.box.h * GROW_MAX) / 2, c.about.y + (c.box.h * GROW_MAX) / 2]);
  for (let i = 1; i < ys.length; i++) assert.ok(ys[i]![0]! >= ys[i - 1]![1]! - 1e-6);
  // (two crowded names are not a column)
  assert.equal(edgeColumns([{ box: names[0]! }, { box: names[2]! }], links.filter((l) => l.name !== 1).map((l, i) => ({ ...l, name: i })), PIC).names.length, 0);
  // (the outline the words follow takes in the widened view)
  const rows = widenRows([0, 0.5, 0.5, 0], PIC, { l: 400, r: 0 }, [[-300, 40, 0, 200]], false);
  assert.deepEqual(rows, [0.36, 0.66, 0.66, 0]);
});

// ---- the SVG itself, on a small stand-in DOM ------------------------------------------------------------------------------------------------------------------------------------
class E {
  children: E[] = []; attrs: Record<string, string> = {}; className = ''; readonly tagName: string; readonly ownerDocument: D;
  constructor(tagName: string, ownerDocument: D) { this.tagName = tagName; this.ownerDocument = ownerDocument; }
  getAttribute(k: string): string | null { return this.attrs[k] ?? null; }
  getAttributeNames(): string[] { return Object.keys(this.attrs); }
  setAttribute(k: string, v: string): void { this.attrs[k] = v; }
  textContent: string | null = null; parent: E | null = null;
  append(...xs: E[]): void { for (const x of xs) x.parent = this; this.children.push(...xs); }
  remove(): void { if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this); }
  replaceChildren(...xs: E[]): void { this.children = [...xs]; }
}
class D { createElementNS(_ns: string, t: string): E { return new E(t, this); } }
const el = (d: D, t: string, a: Record<string, string | number>, ...kids: E[]): E => {
  const e = new E(t, d);
  for (const [k, v] of Object.entries(a)) e.setAttribute(k, String(v));
  e.append(...kids);
  return e;
};
const nameG = (d: D, x: number, y: number, words: string, val?: number, anchor?: [number, number]): E => {
  const w = words.length * 8, kids = [el(d, 'text', { x, y: y + 8.5, 'font-size': 13.6 })];
  if (val != null) kids.push(el(d, 'text', { x: x + w + 5, y: y + 6, 'font-size': 22.9 }), el(d, 'text', { x: x + w + 45, y: y + 8.5, 'font-size': 12 }));
  return el(d, 'g', { 'data-name': `${x} ${y} ${val != null ? w + 80 : w} ${val != null ? 28.6 : 17} 12`, ...(anchor ? { 'data-anchor': `${anchor[0]} ${anchor[1]}` } : {}) }, ...kids);
};
// (the stand-in has only what names-dom.ts reads and writes, as tests/notes-wrap.test.ts's has: it is handed over as an Element)
const asEl = (e: E): Element => e as unknown as Element;
const dot = (d: D, x: number, y: number): E => el(d, 'rect', { x: x - 3.05, y: y - 3.05, width: 6.1, height: 6.1, rx: 3 });

test('the SVG: a crowded left edge becomes a column (old leaders gone, elbow paths in, view widened, outline widened); a name on a vessel is moved off it with its leader', () => {
  const d = new D();
  const ink = inkOf((x) => x > 400 && x < 424), rows = Array.from({ length: 48 }, (_, i) => (i && i < 47 ? 0.8 : 0)).join(',');
  const svg = el(d, 'svg', { viewBox: '0 0 818 792', width: 818, height: 792, 'data-wrap': rows, 'data-wrap-l': rows, 'data-ink': inkAttr(ink.grid, ink.w, ink.h) },
    el(d, 'image', { x: 0, y: 0, width: 818, height: 792 }),
    el(d, 'rect', { x: 40, y: 370, width: 48, height: 1, fill: 'rgba(44, 38, 30, 0.5)' }), dot(d, 40, 370.5),
    el(d, 'line', { x1: 30, y1: 400, x2: 88, y2: 405 }), dot(d, 30, 400),
    el(d, 'line', { x1: 35, y1: 430, x2: 88, y2: 445 }), dot(d, 35, 430),
    el(d, 'line', { x1: 500, y1: 200, x2: 419, y2: 208 }), dot(d, 500, 200),
    nameG(d, 90, 362, 'Arteriole', undefined, [40, 370.5]), nameG(d, 90, 392, 'Hepatic lymph', 730, [30, 400]), nameG(d, 90, 438, 'Bile ductule', undefined, [35, 430]),
    nameG(d, 385, 200, 'Vein', undefined, [500, 200]));
  columnNames(asEl(svg));
  const vb = svg.getAttribute('viewBox')!.split(' ').map(Number);
  assert.ok(vb[0]! < 0 && Math.abs(vb[2]! + vb[0]! - 818) < 0.2 && vb[3] === 792, 'the view widens on the left, the picture where it was');
  assert.equal(svg.getAttribute('width'), String(vb[2]));
  const kids = svg.children;
  assert.equal(kids.filter((k) => k.tagName === 'path').length, 3, 'three elbow leaders');
  assert.equal(kids.indexOf(kids.find((k) => k.tagName === 'path')!), 1, 'laid over the picture, under the names');
  assert.equal(kids.filter((k) => k.tagName === 'line').length, 1, 'the column names\' straight leaders are gone; the other stays');
  assert.equal(kids.filter((k) => k.tagName === 'rect' && k.getAttribute('height') === '1').length, 0);
  const cols = kids.filter((k) => k.getAttribute('data-col') != null);
  assert.equal(cols.length, 3);
  for (const g of cols) {
    const [x, , w] = g.getAttribute('data-name')!.split(' ').map(Number), at = Number(g.getAttribute('data-col')!.split(' ')[1]);
    assert.ok(Math.abs(x! + w! - at) < 0.2 && at < 0, 'right-aligned to the column beside the drawing');
  }
  const lymph = cols.find((g) => g.children.length === 3)!, ys = lymph.children.map((t) => Number(t.getAttribute('y')));
  assert.ok(ys[1]! - ys[0]! > 10, 'the long name breaks: its value on line 2');
  const wrapped = svg.getAttribute('data-wrap')!.split(',').map(Number);
  assert.ok(Math.abs(wrapped[10]! - (-vb[0]! + 0.8 * 818) / vb[2]!) < 0.011, 'the outline follows the picture to its new place');
  columnNames(asEl(svg));
  assert.equal(svg.getAttribute('viewBox'), vb.join(' '), 'done once');
  // (on paper: the column's names grow about the column's edge, the name on the vessel moves off it and its leader follows)
  layNames(asEl(svg), 70);
  for (const g of cols) assert.match(g.getAttribute('transform') ?? '', /scale\(/);
  const vein = kids.find((k) => k.getAttribute('data-name')?.startsWith('385 '))!, t = /translate\(([-\d.]+) ([-\d.]+)\) scale\(([\d.]+)\)/.exec(vein.getAttribute('transform')!)!;
  const [, , w, h] = vein.getAttribute('data-name')!.split(' ').map(Number), k = Number(t[3]);
  const box = { x: Number(t[1]) - (w! * k) / 2, y: Number(t[2]) - (h! * k) / 2, w: w! * k, h: h! * k };
  assert.equal(inkCost(ink, sums(ink), box, PIC, 0), 0, 'off the vessel');
  const lead = kids.find((k) => k.tagName === 'line')!, end = { x: Number(lead.getAttribute('x2')), y: Number(lead.getAttribute('y2')) };
  assert.ok(end.x >= box.x - 0.1 && end.x <= box.x + box.w + 0.1 && end.y >= box.y - 0.1 && end.y <= box.y + box.h + 0.1, 'its leader reaches where it now stands');
});

test('a pale vessel on an organ is ink; the organ shading and its fade to paper are not', () => {
  // (Fig. 3 and 5 of Circulation: a lilac vein, channels 164 152 176, on a near-grey organ, 218 213 207, shaded darker to the left and fading to white at its right edge;
  // and a pale blue vein on a pink organ. Neither vein is saturated or dark, which is all the strong-ink rule sees)
  const w = 60, h = 40, paint = (organ: (x: number) => number[], vein: number[]): Uint8Array => {
    const data = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = x >= 28 && x < 31 ? vein : organ(x);
      data.set([c[0]!, c[1]!, c[2]!, 255], (y * w + x) * 4);
    }
    return inkGrid({ data, w, h });
  };
  const mix = (a: number[], t: number): number[] => a.map((v) => v + (255 - v) * t);
  const grey = (x: number): number[] => (x > 50 ? mix([218, 213, 207], (x - 50) / 10) : [218 - (50 - x) * 0.8, 213 - (50 - x) * 0.8, 207 - (50 - x) * 0.8]);
  const pink = (x: number): number[] => (x > 50 ? mix([225, 180, 165], (x - 50) / 10) : [225 - (50 - x) * 0.6, 180 - (50 - x) * 0.6, 165 - (50 - x) * 0.6]);
  for (const [organ, vein, name] of [[grey, [164, 152, 176], 'lilac on grey'], [pink, [150, 168, 205], 'pale blue on pink']] as const) {
    const g = paint(organ, [...vein]), at = (x: number): number => g[20 * w + x]!;
    assert.equal(at(29), 1, `${name}: the vein is ink`);
    for (const x of [5, 15, 40, 52, 56]) assert.equal(at(x), 0, `${name}: the organ at ${x} is not ink`);
  }
});

test('a name with no clear ground within reach goes further, up to FAR_REACH times, and keeps a leader to the point its label names; one with no such point stays near; one that finds ground near stays leaderless', () => {
  // (a vein 200 units wide down the middle, as Fig. 5's IVC and atrium run under the names beside them: clear ground lies only beyond it)
  const ink = inkOf((x) => x > 300 && x < 500), name = { x: 380, y: 300, w: 30, h: 17, f: 13.6 }, anchor = { x: 400, y: 330 };
  const [g] = placeNames([{ box: name, anchor }], PIC, UNIT, { ink });
  const r = laidBox(name, g!);
  assert.ok(r.x + r.w <= 300 || r.x >= 500, `clear of the vein (${r.x.toFixed(0)} to ${(r.x + r.w).toFixed(0)})`);
  assert.deepEqual(g!.from, anchor, 'a leader to its anchor, never to the empty place it stood (design lead, 14 Dec 2026)');
  // (with no anchor and no leader of its own it has nothing to point at: it stays within reach, with no leader)
  const [lone] = placeNames([{ box: name }], PIC, UNIT, { ink }), lr = laidBox(name, lone!);
  assert.equal(lone!.from, undefined, 'no leader to nowhere');
  assert.ok(Math.hypot(lr.x + lr.w / 2 - 395, lr.y + lr.h / 2 - 308.5) <= REACH * PIC.w * 1.5, 'it stays near where the app set it');
  const near = { x: 302, y: 300, w: 30, h: 17, f: 13.6 }, [h] = placeNames([{ box: near }], PIC, UNIT, { ink: inkOf((x) => x > 300 && x < 330) });
  assert.equal(h!.from, undefined, 'a short slide keeps no leader');
});

test('a reading keeps the words that say its quantity: "above healthy" stays on the printed name (the owner\'s rule: every label says its own quantity)', () => {
  const d = new D();
  const word = (x: number, t: string): E => { const e = el(d, 'text', { x, y: 20, 'font-size': 13.6 }); e.textContent = t; return e; };
  const g = el(d, 'g', { 'data-name': '10 10 350 28.6 13.6' }, word(10, 'Right'), word(60, 'atrium'), word(100, '14.6'), word(140, 'mmHg'), word(200, 'above'), word(250, 'healthy'));
  const svg = el(d, 'svg', { viewBox: '0 0 818 792' }, g);
  evenNames(asEl(svg));
  const said = g.children.map((t) => t.textContent);
  assert.ok(said.includes('above') && said.includes('healthy'), 'the quantity is still said');
  assert.ok(Number(g.getAttribute('data-name')!.split(' ')[2]) >= 300, 'and the box still holds it');
});

test('a label with only the tail of a reading ("mmHg above healthy") names nothing and is an orphan; a real name is not', () => {
  const d = new D();
  const word = (x: number, t: string): E => { const e = el(d, 'text', { x, y: 20, 'font-size': 12 }); e.textContent = t; return e; };
  assert.equal(orphan(asEl(el(d, 'g', { 'data-name': '0 0 120 15 12' }, word(0, 'mmHg'), word(40, 'above'), word(80, 'healthy')))), true);
  assert.equal(orphan(asEl(el(d, 'g', { 'data-name': '0 0 40 15 12' }, word(0, 'healthy')))), true);
  assert.equal(orphan(asEl(el(d, 'g', { 'data-name': '0 0 120 15 12' }, word(0, 'Healthy'), word(60, 'vein')))), false);
  assert.equal(orphan(asEl(el(d, 'g', { 'data-name': '0 0 120 15 12' }, word(0, '13.1'), word(40, 'mmHg')))), false);
});

test('an organ caption (capitals, no number, set letter by letter) is told from a reading, so a crowded one can be left off', () => {
  const d = new D();
  const word = (x: number, t: string): E => { const e = el(d, 'text', { x, y: 20, 'font-size': 12 }); e.textContent = t; return e; };
  const g = (...w: string[]): Element => asEl(el(d, 'g', { 'data-name': '0 0 200 15 12' }, ...w.map((t, i) => word(i * 10, t))));
  assert.equal(organCaption(g('S', 'M', 'A', 'L', 'L')), true);
  assert.equal(organCaption(g('ESOPHAGUS')), true);
  assert.equal(organCaption(g('Portal vein', '21.0')), false);
  assert.equal(organCaption(g('HV', '7.6')), false);
  assert.equal(organCaption(g('Ascites', '6.1', 'L')), false);
});

test('a name that reads no rise over healthy is left off; a real rise and an absolute 0.0 are kept', () => {
  const d = new D();
  const word = (x: number, t: string): E => { const e = el(d, 'text', { x, y: 20, 'font-size': 12 }); e.textContent = t; return e; };
  const g = (...w: string[]): Element => asEl(el(d, 'g', { 'data-name': '0 0 200 15 12' }, ...w.map((t, i) => word(i * 40, t))));
  assert.equal(zeroRise(g('Right atrium', '0.0', 'mmHg above healthy')), true);
  assert.equal(zeroRise(g('Right atrium', '5.2', 'mmHg above healthy')), false);
  assert.equal(zeroRise(g('IVC', '10.0', 'mmHg above healthy')), false);
  assert.equal(zeroRise(g('Right atrium', '0.0', 'mmHg')), false);
});

test('the panels of a group name a structure once: a name with no reading that panel a carries is dropped from the later panels, with its dot and leader; readings stay', () => {
  const d = new D();
  const word = (x: number, t: string): E => { const e = el(d, 'text', { x, y: 20, 'font-size': 13.6 }); e.textContent = t; return e; };
  const named = (x: number, y: number, ...ts: string[]): E => el(d, 'g', { 'data-name': `${x} ${y} 90 17 13.6` }, ...ts.map((t, i) => word(x + i * 30, t)), ...ts.map((t, i) => word(x + i * 30, t)));
  const panel = (...kids: E[]): E => el(d, 'svg', { viewBox: '0 0 818 792', width: 818, height: 792 }, el(d, 'image', { x: 0, y: 0, width: 818, height: 792 }), ...kids);
  const a = panel(named(300, 100, 'Arteriole'), named(300, 200, 'Sinusoids', '9.4'));
  const b = panel(el(d, 'line', { x1: 200, y1: 108, x2: 298, y2: 108 }), dot(d, 200, 108), named(300, 100, 'Arteriole'),
    el(d, 'line', { x1: 200, y1: 208, x2: 298, y2: 208 }), dot(d, 200, 208), named(300, 200, 'Sinusoids', '11.4'));
  dropRepeats([asEl(a), asEl(b)]);
  assert.equal(a.children.length, 3, 'the first panel keeps everything');
  const names = b.children.filter((k) => k.getAttribute('data-name') != null);
  assert.equal(names.length, 1, 'the repeated structure is gone');
  assert.equal(names[0]!.children.map((t) => t.textContent).includes('11.4'), true, 'the reading stays');
  assert.equal(b.children.filter((k) => k.tagName === 'line').length, 1, 'its leader went with it');
  assert.equal(b.children.filter((k) => k.tagName === 'rect').length, 1, 'and its dot');
});

test('on a dense wide view (the sinusoid) a caption prints below the names, never bigger than the pressures (owner, 17 Dec 2026)', () => {
  const d = new D(), UNIT_MM = 0.25, pt = (px: number): number => (px * UNIT_MM * 72) / 25.4;
  const text = (x: number, t: string, a: Record<string, string | number> = {}): E => { const e = el(d, 'text', { x, y: 20, 'font-size': 12, ...a }); e.textContent = t; return e; };
  const name = (y: number, ...w: E[]): E => el(d, 'g', { 'data-name': `0 ${y} 200 15 12` }, ...w);
  const svg = el(d, 'svg', { viewBox: '0 0 800 400', 'data-wide': '' },
    name(0, text(0, 'Sinusoid'), text(60, '18.4')), name(20, text(0, 'Portal venule'), text(80, '19.1')), name(40, text(0, 'Central vein'), text(80, '8.2')),
    name(60, text(0, 'Fenestrae'), text(60, '40%')), name(80, text(0, 'Hepatic lymph'), text(80, '3,760')), name(100, text(0, 'Protein'), text(50, '58%')),
    name(120, text(0, 'KUPFFER CELL', { 'letter-spacing': 0.7 })));
  printType(asEl(svg), UNIT_MM);
  const sizes = svg.children.map((g) => pt(Number(g.children[0]!.getAttribute('font-size'))));
  assert.ok(Math.abs(sizes[0]! - 6.5) < 0.05, 'the pressures print at the dense step');
  assert.ok(Math.abs(sizes[6]! - DENSE_WIDE_CAPTION_PT) < 0.05 && sizes[6]! < sizes[0]!, 'the caption prints under them');
});

test('an accessory name (data-rank quiet) prints on the label step, under the pressures and under an organ\'s caption; an organ caption is unchanged', () => {
  const d = new D(), UNIT_MM = 0.25, pt = (px: number): number => (px * UNIT_MM * 72) / 25.4;
  const text = (x: number, t: string, a: Record<string, string | number> = {}): E => { const e = el(d, 'text', { x, y: 20, 'font-size': 12, ...a }); e.textContent = t; return e; };
  const name = (y: number, a: Record<string, string>, ...w: E[]): E => el(d, 'g', { 'data-name': `0 ${y} 200 15 12`, ...a }, ...w);
  const svg = el(d, 'svg', { viewBox: '0 0 800 400' },
    name(0, {}, text(0, 'Sinusoid'), text(60, '18.4')),
    name(20, { 'data-rank': 'quiet' }, text(0, 'KUPFFER CELL', { 'letter-spacing': 0.7 })), name(40, {}, text(0, 'SPLEEN', { 'letter-spacing': 0.7 })));
  printType(asEl(svg), UNIT_MM);
  const [pressure, quiet, organ] = svg.children.map((g) => pt(Number(g.children[0]!.getAttribute('font-size'))));
  assert.ok(Math.abs(pressure! - 8) < 0.05 && Math.abs(quiet! - QUIET_PT) < 0.05 && quiet! < organ!, 'quiet 6.8, below the 7.6 caption and the 8 pt name');
  assert.ok(Math.abs(organ! - 7.6) < 0.05, 'an organ\'s caption keeps the fine step');
});
