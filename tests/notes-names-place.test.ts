// Where the printed figures' names stand (owner's audit of the Lecture notes, 14 Dec 2026, items 7, 11, 22 and 24; figures/names-dom.ts), judged on the SVG itself, node only:
// 24 a reading never stands under an organ caption (an organ caption takes no reading line, and a reading with no name of its own is left off with its dot and leader);
// 7 and 22 no two names of a figure meet, and none prints under the floor because it was shrunk to clear another: the name that matters least is left off, with its dot and its leader;
// 11 a column is only for parts in its own band, and a leader that runs far is seen all the way (at least LEAD_MIN_MM on paper, over a paper halo).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { columnAll, columnNames, FAR_LINES, FLOOR_PT, LEAVE_LINES, layNames, nameless, PRINT_STAY, splitCaptions } from '../src/ui/deck/figures/names-dom.ts';
import { PRINT_CAPTION_PT, PRINT_NAME_PT } from '../src/ui/deck/figures/grow.ts';
import { inkAttr, parseInkAttr } from '../src/ui/deck/figures/wrap.ts';

class E {
  children: E[] = []; attrs: Record<string, string> = {}; className = ''; readonly tagName: string; readonly ownerDocument: D;
  constructor(tagName: string, ownerDocument: D) { this.tagName = tagName; this.ownerDocument = ownerDocument; }
  getAttribute(k: string): string | null { return this.attrs[k] ?? null; }
  getAttributeNames(): string[] { return Object.keys(this.attrs); }
  setAttribute(k: string, v: string): void { this.attrs[k] = v; }
  textContent: string | null = null; parent: E | null = null;
  get parentElement(): E | null { return this.parent; }
  append(...xs: E[]): void { for (const x of xs) { x.parent = this; this.children.push(x); } }
  replaceChildren(...xs: E[]): void { this.children = [...xs]; for (const x of xs) x.parent = this; }
}
class D { createElementNS(_ns: string, t: string): E { return new E(t, this); } }
const d = new D();
const el = (t: string, a: Record<string, string | number>, ...kids: E[]): E => {
  const e = new E(t, d);
  for (const [k, v] of Object.entries(a)) { if (k === 'class') e.className = String(v); else e.setAttribute(k, String(v)); }
  e.append(...kids);
  return e;
};
const text = (x: number, y: number, said: string, size = 13.6, more: Record<string, string | number> = {}): E => { const e = el('text', { x, y, 'font-size': size, ...more }); e.textContent = said; return e; };
const asEl = (e: E): Element => e as unknown as Element;
const dot = (x: number, y: number): E => el('rect', { x: x - 3.05, y: y - 3.05, width: 6.1, height: 6.1, rx: 3 });
const names = (svg: E): E[] => svg.children.filter((k) => k.getAttribute('data-name') != null);
// (a printed line is one text of runs, oneTextPerLine: its words are its runs')
const deep = (e: E): string => e.textContent ?? e.children.map(deep).join('');
const said = (g: E): string => g.children.map(deep).join(' ').replace(/\s+/g, ' ').trim();
const PIC = { w: 818, h: 792 };
const inkOf = (cw: number, ch: number, on: (x: number, y: number) => boolean): string => {
  const grid = new Uint8Array(cw * ch);
  for (let r = 0; r < ch; r++) for (let c = 0; c < cw; c++) grid[r * cw + c] = on(((c + 0.5) * PIC.w) / cw, ((r + 0.5) * PIC.h) / ch) ? 1 : 0;
  return inkAttr(grid, cw, ch);
};
/** Where a laid name stands, as growTransform wrote it: its middle and its size in units. */
const laidAt = (g: E): { x: number; y: number; w: number; h: number } => {
  const [, , , w, h] = (g.getAttribute('data-name') ?? '').split(' ').map(Number) as [number, number, number, number, number];
  const [bx, by] = (g.getAttribute('data-name') ?? '').split(' ').map(Number) as [number, number];
  const m = /translate\(([-\d.]+) ([-\d.]+)\) scale\(([\d.]+)\)/.exec(g.getAttribute('transform') ?? '');
  const k = m ? Number(m[3]) : 1, cx = m ? Number(m[1]) : bx + w / 2, cy = m ? Number(m[2]) : by + h / 2;
  return { x: cx - (w * k) / 2, y: cy - (h * k) / 2, w: w * k, h: h * k };
};

test('a reading with no name of its own is nameless; one with a structure, a gradient or an absolute value is not', () => {
  const g = (...ts: string[]): Element => asEl(el('g', { 'data-name': '0 0 200 17 13.6' }, ...ts.map((t, i) => text(i * 40, 8, t))));
  assert.equal(nameless(g('+763%', 'vs healthy')), true);
  assert.equal(nameless(g('11.6', 'mmHg', 'above', 'healthy')), true);
  assert.equal(nameless(g('Sinusoids', '11.6', 'mmHg above healthy')), false);
  assert.equal(nameless(g('LGV', '0.6')), false);
  assert.equal(nameless(g('13.1', 'mmHg')), false, 'a bare absolute reading is not a change with its name lost');
  assert.equal(nameless(g('HVPG', '+17.0 vs healthy')), false);
});

test('item 24: an organ caption takes no reading line: "RIGHT ATRIUM" and "+763% vs healthy" grouped as one name are split, and the nameless reading goes with its dot and leader', () => {
  // (the app's caption is letter-spaced capitals; the reading under it is another vessel's, its name lost: svg.ts nameGroups had joined the two by their boxes)
  const cap = text(272, 20, 'RIGHT ATRIUM', 12, { 'letter-spacing': 3 }), reading = text(275, 44, '+763% vs healthy', 12);
  const group = el('g', { 'data-name': '272 12 190 44 12' }, cap, reading);
  const svg = el('svg', { viewBox: '0 0 818 792', width: 818, height: 792 }, el('image', { x: 0, y: 0, width: 818, height: 792 }),
    el('line', { x1: 200, y1: 40, x2: 270, y2: 44 }), dot(200, 40), group, el('g', { 'data-name': '300 200 90 17 13.6' }, text(300, 208, 'Varices 0.6')));
  const root = el('div', {}, el('div', { class: 'fig-pic' }, svg));
  columnAll(asEl(root));
  const ns = names(svg);
  assert.ok(!ns.some((g) => said(g).includes('RIGHT') && said(g).includes('763')), 'the caption and the reading are never one name');
  assert.ok(!ns.some((g) => said(g).includes('763')), 'the reading that names nothing is left off');
  assert.ok(ns.some((g) => said(g) === 'RIGHT ATRIUM'), 'the caption stays');
  assert.ok(ns.some((g) => said(g) === 'Varices 0.6'), 'a real name stays');
  assert.equal(svg.children.filter((k) => k.tagName === 'line' || k.tagName === 'rect').length, 0, 'its leader and its dot went with it');
});

test('item 24: a caption and a real name set close are two names, each with a box of its own, both kept', () => {
  const group = el('g', { 'data-name': '300 12 160 44 12' }, text(300, 20, 'ESOPHAGUS', 12, { 'letter-spacing': 3 }), text(302, 44, 'Azygos 0.4', 12));
  const svg = el('svg', { viewBox: '0 0 818 792' }, el('image', { x: 0, y: 0, width: 818, height: 792 }), group);
  splitCaptions(asEl(svg));
  const ns = names(svg);
  assert.equal(ns.length, 2);
  const [a, b] = ns.map((g) => g.getAttribute('data-name')!.split(' ').map(Number)) as [number[], number[]];
  assert.ok(a![1]! + a![3]! <= b![1]! + 0.5 || b![1]! + b![3]! <= a![1]! + 0.5, 'their boxes do not share a line');
  assert.deepEqual(ns.map(said).sort(), ['Azygos 0.4', 'ESOPHAGUS']);
  // (a caption alone, and a station abbreviation beside its reading, are left as they are)
  const one = el('svg', { viewBox: '0 0 818 792' }, el('g', { 'data-name': '0 0 100 17 12' }, text(0, 8, 'STOMACH', 12, { 'letter-spacing': 3 })), el('g', { 'data-name': '0 40 90 17 12' }, text(0, 48, 'IVC', 12), text(40, 48, '5.4', 12)));
  splitCaptions(asEl(one));
  assert.equal(names(one).length, 2);
});

test('items 7 and 22: names that cannot all stand clear in a small figure: none meets another, none is under the floor, the least important are left off with dot and leader, and the figure says which', () => {
  // (a 60 mm panel, 14 readings in a figure with no clear ground at all and room for about half of them)
  const ink = inkOf(96, 40, () => true);
  const rows = Array.from({ length: 14 }, (_, i) => ({ y: 10 + i * 12, words: i === 3 ? 'HVPG 6.0 mmHg' : i % 4 === 0 ? `Vein ${i}` : `Station ${i} ${10 + i}.0 mmHg above healthy`, n: i }));
  const kids = rows.flatMap((r) => [el('line', { x1: 20, y1: r.y + 8, x2: 60, y2: r.y + 8 }), dot(20, r.y + 8),
    el('g', { 'data-name': `62 ${r.y} ${r.words.length * 7.5} 17 13.6`, 'data-anchor': `20 ${r.y + 8}` }, text(62, r.y + 8, r.words))]);
  const svg = el('svg', { viewBox: '0 0 818 200', width: 818, height: 200, 'data-ink': ink }, el('image', { x: 0, y: 0, width: 818, height: 200 }), ...kids);
  const box = el('div', { class: 'fig-pic gp' }, svg);
  box.append();
  layNames(asEl(svg), 60);
  const live = names(svg);
  assert.ok(live.length > 0 && live.length < 14, `some stand, some are left off (${live.length} of 14)`);
  const rs = live.map(laidAt), pad = 0;
  for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
    const a = rs[i]!, b = rs[j]!;
    assert.ok(!(a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad), `names ${i} and ${j} do not meet`);
  }
  for (const g of live) {
    const m = /scale\(([\d.]+)\)/.exec(g.getAttribute('transform') ?? ''), k = m ? Number(m[1]) : 1;
    assert.ok((13.6 * k * (60 / 818)) / (25.4 / 72) >= FLOOR_PT - 0.05, `${said(g)} prints at no less than ${FLOOR_PT} pt`);
  }
  assert.ok(live.some((g) => said(g).startsWith('HVPG')), 'the gradient, the slide\'s key reading, is the last to go');
  // (what was left off took its leader and its dot: every dot and leader left belongs to a name left)
  // (a name that came to stand over its own dot needs no leader and keeps none: every dot and leader left is a standing name's, one each at most)
  const dots = svg.children.filter((k) => k.tagName === 'rect').length, lines = svg.children.filter((k) => k.tagName === 'line' && k.getAttribute('data-halo') == null).length;
  assert.ok(dots <= live.length && lines <= live.length && dots === lines, `${dots} dots and ${lines} leaders for ${live.length} names`);
  const lost = (svg.getAttribute('data-dropped') ?? '').split('; ').filter(Boolean);
  assert.equal(lost.length, 14 - live.length, 'every reading left off is kept for the caption');
  assert.ok(!lost.some((w) => w.startsWith('HVPG')));
});

test('item 22: two names that fit are both kept (nothing is left off that does not have to be)', () => {
  const svg = el('svg', { viewBox: '0 0 818 792', width: 818, height: 792, 'data-ink': inkOf(96, 40, () => false) }, el('image', { x: 0, y: 0, width: 818, height: 792 }),
    el('g', { 'data-name': '100 100 120 17 13.6' }, text(100, 108, 'Right atrium 3.5')), el('g', { 'data-name': '100 400 80 17 13.6' }, text(100, 408, 'IVC 5.4')));
  layNames(asEl(svg), 100);
  assert.equal(names(svg).length, 2);
  assert.equal(svg.getAttribute('data-dropped'), null);
});

test('item 11: a column is for the parts in its own band; a name whose part lies in the middle of the figure stays by it; and a far leader is seen all the way', () => {
  const rows = Array.from({ length: 48 }, (_, i) => (i && i < 47 ? 0.8 : 0)).join(',');
  const build = (strayX: number, vessel: [number, number]): E => {
    // (three names hung on dots at the left edge, and a name at `strayX` on a vessel 350 wide, with no clear ground within its reach)
    const ink = inkOf(160, 40, (x) => x > vessel[0] && x < vessel[1]);
    return el('svg', { viewBox: '0 0 818 792', width: 818, height: 792, 'data-wrap': rows, 'data-wrap-l': rows, 'data-ink': ink }, el('image', { x: 0, y: 0, width: 818, height: 792 }),
      el('line', { x1: 40, y1: 370, x2: 88, y2: 370 }), dot(40, 370), el('line', { x1: 30, y1: 400, x2: 88, y2: 405 }), dot(30, 400), el('line', { x1: 35, y1: 430, x2: 88, y2: 445 }), dot(35, 430),
      el('g', { 'data-name': '90 362 70 17 13.6', 'data-anchor': '40 370' }, text(90, 370, 'Arteriole')),
      el('g', { 'data-name': '90 397 70 17 13.6', 'data-anchor': '30 400' }, text(90, 405, 'Lymphatic')),
      el('g', { 'data-name': '90 437 70 17 13.6', 'data-anchor': '35 430' }, text(90, 445, 'Ductule')),
      el('g', { 'data-name': `${strayX} 200 40 17 13.6`, 'data-anchor': `${strayX + 20} 222` }, text(strayX, 208, 'Vein')));
  };
  const mid = build(405, [250, 600]);
  columnNames(asEl(mid));
  const midNames = names(mid), vein = midNames.find((g) => said(g) === 'Vein')!;
  assert.equal(midNames.filter((g) => g.getAttribute('data-col') != null).length, 3, 'the three names at the edge make the column');
  assert.equal(vein.getAttribute('data-col'), null, 'the name whose part is mid-figure does not go to the column');
  // (the same name near the column's side does join it: the band is what keeps the other out)
  const near = build(110, [100, 420]);
  columnNames(asEl(near));
  assert.equal(names(near).find((g) => said(g) === 'Vein')!.getAttribute('data-col') !== null, true);
  // (its leader, a far one, is made visible at the printed size)
  layNames(asEl(near), 70);
  const unit = 70 / Number(near.getAttribute('viewBox')!.split(' ')[2]);
  const far = near.children.filter((k) => k.getAttribute('data-far') != null);
  assert.ok(far.length >= 1, 'the column\'s far leaders are marked');
  for (const f of far) {
    assert.ok(Number(f.getAttribute('stroke-width')) * unit >= 0.2 - 0.01, 'at least 0.2 mm wide on paper');
    const i = near.children.indexOf(f), halo = near.children[i - 1]!;
    assert.equal(halo.getAttribute('data-halo'), '', 'over a paper halo that is wider');
    assert.ok(Number(halo.getAttribute('stroke-width')) > Number(f.getAttribute('stroke-width')));
  }
  assert.equal(parseInkAttr(near.getAttribute('data-ink')) !== null, true);
});

test('an organ caption stands on its own organ or is left off: never slid far onto another organ, never tucked under another name as if a line of it (RIGHT ATRIUM on the liver, KIDNEY under the IMV)', () => {
  const cap = (x: number, y: number, said: string): E => el('g', { 'data-name': `${x} ${y - 7.5} ${said.length * 9} 15 12` }, text(x, y, said, 12, { 'letter-spacing': 2 }));
  const reading = el('g', { 'data-name': '300 200 150 17 13.6' }, text(300, 208, 'Inferior mesenteric vein 11 mmHg'));
  // (clear ground everywhere but a broad band down the middle, where the atrium's caption was set: it can only stand clear far from there)
  const build = (): E => el('svg', { viewBox: '0 0 818 792', width: 818, height: 792, 'data-ink': inkOf(96, 40, (x) => x > 360 && x < 500) }, el('image', { x: 0, y: 0, width: 818, height: 792 }),
    reading, cap(302, 234, 'KIDNEY'), cap(400, 600, 'RIGHT ATRIUM'), cap(100, 600, 'STOMACH'));
  const svg = build();
  layNames(asEl(svg), 120);
  const left = names(svg).map(said);
  assert.ok(left.some((w) => w.startsWith('Inferior mesenteric vein')), 'the reading stands');
  assert.ok(!left.includes('KIDNEY'), `a caption tucked under a reading is left off (${left.join(' | ')})`);
  assert.ok(!left.includes('RIGHT ATRIUM'), 'a caption that could only stand far from its organ is left off');
  assert.ok(left.includes('STOMACH'), 'a caption on clear ground of its own stays');
});

test('every leader on a printed figure ends at its own label\'s anchor and at its name: none ends in empty tissue (design lead, 14 Dec 2026, "a leader always joins its name to its anchor")', () => {
  // (random figures: crowded ink, names beside the points their labels name, some hung on the app's leaders with a dot, some on leaders with no dot, some on none)
  let seed = 7;
  const rnd = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  let leaders = 0, named = 0;
  for (let f = 0; f < 40; f++) {
    const blobs = Array.from({ length: 6 }, () => ({ x: rnd() * 818, y: rnd() * 792, r: 60 + rnd() * 120 }));
    const ink = inkOf(96, 40, (x, y) => blobs.some((b) => Math.hypot(x - b.x, y - b.y) < b.r));
    const kids: E[] = [el('image', { x: 0, y: 0, width: 818, height: 792 })], anchors: { x: number; y: number }[] = [];
    const n = 5 + Math.floor(rnd() * 6);
    for (let i = 0; i < n; i++) {
      const a = { x: 80 + rnd() * 650, y: 60 + rnd() * 660 }, kind = i % 3, bx = Math.round(a.x + 12), by = Math.round(a.y - 30 - rnd() * 40);
      anchors.push(a);
      if (kind === 0) kids.splice(1, 0, el('line', { x1: a.x, y1: a.y, x2: bx, y2: by + 8.5 }), dot(a.x, a.y));
      if (kind === 1) kids.splice(1, 0, el('line', { x1: a.x, y1: a.y, x2: bx, y2: by + 8.5 }));
      kids.push(el('g', { 'data-name': `${bx} ${by} 110 17 13.6`, 'data-anchor': `${a.x} ${a.y}` }, text(bx, by + 8, `Vessel ${f}-${i} 12 mmHg`)));
    }
    const svg = el('svg', { viewBox: '0 0 818 792', width: 818, height: 792, 'data-ink': ink }, ...kids);
    layNames(asEl(svg), 60 + rnd() * 60);
    const live = names(svg);
    // (where each name stands: its box grown about its middle by growTransform, or as it is)
    const boxOf = (g: E): { x: number; y: number; w: number; h: number } => {
      const [bx, by, w, h] = g.getAttribute('data-name')!.split(' ').map(Number) as [number, number, number, number];
      const m = /translate\(([-\d.]+) ([-\d.]+)\) scale\(([\d.]+)\)/.exec(g.getAttribute('transform') ?? '');
      const k = m ? Number(m[3]) : 1, cx = m ? Number(m[1]) : bx + w / 2, cy = m ? Number(m[2]) : by + h / 2;
      return { x: cx - (w * k) / 2, y: cy - (h * k) / 2, w: w * k, h: h * k };
    };
    const boxes = new Map(live.map((g) => [g, boxOf(g)] as const));
    const own = new Map(live.map((g) => { const [x, y] = g.getAttribute('data-anchor')!.split(' ').map(Number); return [g, { x: x!, y: y! }] as const; }));
    const onBox = (p: { x: number; y: number }, b: { x: number; y: number; w: number; h: number }): boolean =>
      p.x >= b.x - 1 && p.x <= b.x + b.w + 1 && p.y >= b.y - 1 && p.y <= b.y + b.h + 1;
    for (const k of svg.children) {
      if (k.tagName !== 'line' || k.getAttribute('data-halo') != null) continue;
      const ends = [{ x: Number(k.getAttribute('x1')), y: Number(k.getAttribute('y1')) }, { x: Number(k.getAttribute('x2')), y: Number(k.getAttribute('y2')) }];
      // (the end at an anchor, and the name that anchor is the label's)
      const hit = live.flatMap((g) => ends.map((e, at) => ({ g, at, d: Math.hypot(e.x - own.get(g)!.x, e.y - own.get(g)!.y) }))).sort((a, b) => a.d - b.d)[0];
      assert.ok(hit && hit.d < 1, `figure ${f}: a leader (${ends.map((e) => `${e.x.toFixed(0)},${e.y.toFixed(0)}`).join(' to ')}) ends at a name's anchor`);
      assert.ok(onBox(ends[1 - hit.at]!, boxes.get(hit.g)!), `figure ${f}: its other end is on that name (${said(hit.g)} ${JSON.stringify(boxes.get(hit.g))} ${JSON.stringify(ends)} ${hit.g.getAttribute("transform")} ${hit.g.getAttribute("data-name")} far=${k.getAttribute("data-far")})`);
      leaders++;
    }
    named += live.length;
    // (and no leader is left for a name that was left off)
    const dropped = anchors.filter((a) => !live.some((g) => { const o = own.get(g)!; return Math.hypot(o.x - a.x, o.y - a.y) < 0.01; }));
    for (const a of dropped) assert.ok(!svg.children.some((k) => k.tagName === 'line' && [0, 1].some((e) => Math.hypot(Number(k.getAttribute(`x${e + 1}`)) - a.x, Number(k.getAttribute(`y${e + 1}`)) - a.y) < 1)), `figure ${f}: a name left off takes its leader`);
  }
  assert.ok(leaders > 60 && named > 150, `${leaders} leaders of ${named} names judged`);
});

test('a name the page\'s words mention is never left off a printed figure, however crowded (design lead, 14 Dec 2026)', () => {
  const words = ['Portal', 'Splenic', 'Gastric', 'Hepatic', 'Renal', 'Azygos', 'Umbilical', 'Rectal', 'Cystic', 'Pancreatic', 'Caval', 'Ileal', 'Colic', 'Sigmoid', 'Lumbar', 'Phrenic'];
  let seed = 11;
  const rnd = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const build = (f: number): { svg: E; said: string[] } => {
    // (crowded: many names in a small part of the picture, over ink, so some must go)
    const blobs = Array.from({ length: 5 }, () => ({ x: 200 + rnd() * 400, y: 200 + rnd() * 400, r: 80 + rnd() * 120 }));
    const ink = inkOf(96, 40, (x, y) => blobs.some((b) => Math.hypot(x - b.x, y - b.y) < b.r));
    const kids: E[] = [el('image', { x: 0, y: 0, width: 818, height: 792 })], said: string[] = [];
    for (let i = 0; i < 12; i++) {
      const a = { x: 300 + rnd() * 220, y: 300 + rnd() * 200 }, bx = Math.round(a.x + 10), by = Math.round(a.y - 20 - rnd() * 20), w = words[(f + i) % words.length]!;
      said.push(`${w} vein`);
      kids.push(el('g', { 'data-name': `${bx} ${by} 120 17 13.6`, 'data-anchor': `${a.x} ${a.y}` }, text(bx, by + 8, `${w} vein ${10 + i} mmHg`)));
    }
    return { svg: el('svg', { viewBox: '0 0 818 792', width: 818, height: 792, 'data-ink': ink }, ...kids), said };
  };
  let droppedPlain = 0, droppedMentioned = 0, keptMentioned = 0;
  for (let f = 0; f < 24; f++) {
    const s0 = seed, mm = 50 + (f % 4) * 15;
    const plain = build(f);
    layNames(asEl(plain.svg), mm);
    seed = s0;
    const told = build(f), mention = told.said.filter((_, i) => i % 2 === f % 2);
    const page = `In this figure ${mention.map((m) => `the ${m.toLowerCase()}`).join(', ')} are shown; pressure rises upstream.`;
    layNames(asEl(told.svg), mm, undefined, undefined, page);
    const left = names(told.svg).map(said), leftPlain = names(plain.svg).map(said);
    droppedPlain += told.said.length - leftPlain.length;
    droppedMentioned += mention.filter((m) => !leftPlain.some((w) => w.startsWith(m))).length;
    for (const m of mention) assert.ok(left.some((w) => w.startsWith(m)), `figure ${f}: "${m}" is in the page's words and stays (${left.join(' | ')})`);
    keptMentioned += mention.length;
  }
  // (the figures are crowded enough that names do go, and some of the mentioned would have gone without the page's words)
  assert.ok(droppedPlain > 20 && droppedMentioned > 5, `${droppedPlain} names left off with no page words, ${droppedMentioned} of them mentioned; ${keptMentioned} mentioned kept`);
});

test('before a name is left off it slides along its own leader, away from the point it names and the crowd (design lead, 14 Dec 2026)', () => {
  // (two names meet on clear paper; the second is hung on a leader from below, with room further up along it)
  const build = (): E => el('svg', { viewBox: '0 0 818 792', width: 818, height: 792 }, el('image', { x: 0, y: 0, width: 818, height: 792 }),
    el('g', { 'data-name': '300 300 140 17 13.6', 'data-anchor': '290 330' }, text(300, 308, 'Splenic vein 14 mmHg')),
    el('g', { 'data-name': '310 312 140 17 13.6', 'data-anchor': '380 420' }, text(310, 320, 'Gastric vein 9 mmHg')));
  const svg = build();
  layNames(asEl(svg), 120);
  const left = names(svg);
  assert.equal(left.length, 2, `both names stay (${left.map(said).join(' | ')})`);
  const [a, b] = left.map(laidAt) as [ReturnType<typeof laidAt>, ReturnType<typeof laidAt>];
  const air = 0.4 * Math.min(a.h, b.h);
  assert.ok(!(a.x < b.x + b.w + air && b.x < a.x + a.w + air && a.y < b.y + b.h + air && b.y < a.y + a.h + air), 'clear of each other by the names\' air');
  // (each still joined to its own point: a leader ends at the anchor of the one that moved off it)
  const moved = left.find((g) => g.getAttribute('transform') && /translate/.test(g.getAttribute('transform')!))!;
  assert.ok(moved, 'one of them moved');
});

test('a caption the page\'s words mention is kept where it had to leave its organ, with a leader to the point its label names (design lead, 14 Dec 2026)', () => {
  const cap = (x: number, y: number, s: string): E => el('g', { 'data-name': `${x} ${y - 7.5} ${s.length * 9} 15 12` }, text(x, y, s, 12, { 'letter-spacing': 2 }));
  const build = (): E => {
    const c = cap(400, 600, 'RIGHT ATRIUM');
    c.setAttribute('data-anchor', '454 600');
    return el('svg', { viewBox: '0 0 818 792', width: 818, height: 792, 'data-ink': inkOf(96, 40, (x) => x > 360 && x < 500) }, el('image', { x: 0, y: 0, width: 818, height: 792 }), c);
  };
  const plain = build();
  layNames(asEl(plain), 120);
  assert.equal(names(plain).length, 0, 'unmentioned, it is left off');
  const told = build();
  layNames(asEl(told), 120, undefined, undefined, 'Blood returns to the right atrium through the IVC.');
  assert.deepEqual(names(told).map(said), ['RIGHT ATRIUM']);
  const home = { x: 400 + 54, y: 600 };
  const lead = told.children.find((k) => k.tagName === 'line' && k.getAttribute('data-halo') == null
    && [1, 2].some((e) => Math.hypot(Number(k.getAttribute(`x${e}`)) - home.x, Number(k.getAttribute(`y${e}`)) - home.y) < 1));
  assert.ok(lead, 'a leader ends on the spot it named');
});

test('a name only moves on paper when its label says what point it names, and then its leader runs to that point; a name with no anchor stays where the app set it with its leader as drawn (design lead, 14 Dec 2026, Sites Fig. 6)', () => {
  // (random crowded figures through the notes' own two steps, as notes-pages runs them: columnAll then layNames; half the names carry their anchor, the rest none, as views did before
  // their captions wrote one; every name hangs on an app leader (with a dot or without) or none)
  let seed = 23;
  const rnd = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  let stayed = 0, moved = 0, drawn = 0;
  for (let f = 0; f < 30; f++) {
    const blobs = Array.from({ length: 6 }, () => ({ x: rnd() * 818, y: rnd() * 792, r: 60 + rnd() * 140 }));
    const ink = inkOf(96, 40, (x, y) => blobs.some((b) => Math.hypot(x - b.x, y - b.y) < b.r));
    const kids: E[] = [el('image', { x: 0, y: 0, width: 818, height: 792 })], appLines = new Map<E, string>();
    const n = 5 + Math.floor(rnd() * 8), anchorOf = new Map<string, { x: number; y: number }>();
    for (let i = 0; i < n; i++) {
      const a = { x: 80 + rnd() * 650, y: 60 + rnd() * 660 }, bx = Math.min(Math.round(a.x + 12), 700), by = Math.max(4, Math.round(a.y - 30 - rnd() * 40)), anchored = i % 2 === 0, words = `Vessel ${f}-${i} ${10 + i} mmHg`;
      if (i % 3 !== 2) {
        const ln = el('line', { x1: a.x, y1: a.y, x2: bx, y2: by + 8.5 });
        appLines.set(ln, words);
        kids.splice(1, 0, ln, ...(i % 3 === 0 ? [dot(a.x, a.y)] : []));
      }
      if (anchored) anchorOf.set(words, a);
      kids.push(el('g', { 'data-name': `${bx} ${by} 110 17 13.6`, ...(anchored ? { 'data-anchor': `${a.x} ${a.y}` } : {}) }, text(bx, by + 8, words)));
    }
    const svg = el('svg', { viewBox: '0 0 818 792', width: 818, height: 792, 'data-ink': ink }, ...kids);
    const fig = el('div', { class: 'fig-pic' }, svg), root = el('div', {}, fig);
    const at = new Map(names(svg).map((g) => [said(g), g.getAttribute('data-name')!] as const));
    // (where each leader runs: its paint is the paper's own, seen all the way, notes-names-safari.test.ts)
    const geo = (l: E): string => ['x1', 'y1', 'x2', 'y2'].map((a) => l.getAttribute(a)).join(' ');
    const before = new Map([...appLines.keys()].map((l) => [l, geo(l)] as const));
    columnAll(asEl(root));
    layNames(asEl(svg), 50 + rnd() * 70);
    const live = names(svg), whose = (w: string): E | undefined => live.find((g) => said(g) === w);
    for (const g of live) {
      const w = said(g), [bx, by, bw, bh] = at.get(w)!.split(' ').map(Number) as [number, number, number, number];
      const m = /translate\(([-\d.]+) ([-\d.]+)\) scale\(([\d.]+)\)/.exec(g.getAttribute('transform') ?? '');
      const cx = m ? Number(m[1]) : bx + bw / 2, cy = m ? Number(m[2]) : by + bh / 2, still = Math.abs(cx - (bx + bw / 2)) < 0.06 && Math.abs(cy - (by + bh / 2)) < 0.06;
      if (!anchorOf.has(w)) {
        assert.equal(g.getAttribute('data-col'), null, `figure ${f}: "${w}" has no anchor and goes to no column`);
        // (grown about its middle, or held inside the picture's edge by the growth alone: the grown name still covers the middle of where the app set it, and never stands off it)
        const k = m ? Number(m[3]) : 1, gw = bw * k, gh = bh * k, mx = bx + bw / 2, my = by + bh / 2;
        assert.ok(Math.abs(cx - mx) <= Math.max(0.06, (gw - bw) / 2 + 0.1) && Math.abs(cy - my) <= Math.max(0.06, (gh - bh) / 2 + 0.1),
          `figure ${f}: "${w}" has no anchor and stays where the app set it (${cx},${cy} from ${mx},${my}, k ${k})`);
        stayed++;
      } else if (!still || g.getAttribute('data-col') != null) moved++;
    }
    // (an app leader of a name with no anchor is as the app drew it, or gone with its name)
    for (const [ln, w] of appLines) {
      if (anchorOf.has(w)) continue;
      const kept = svg.children.includes(ln);
      if (kept && whose(w)) assert.equal(geo(ln), before.get(ln), `figure ${f}: the leader of "${w}" (no anchor) runs as the app drew it`);
    }
    // (every leader the paper drew or moved ends at the anchor of a name, and that name has one)
    const anchors = [...anchorOf.values()];
    for (const k of svg.children) {
      if (k.getAttribute('data-halo') != null || !['line', 'path'].includes(k.tagName)) continue;
      if (appLines.has(k) && geo(k) === before.get(k)) continue;
      const pts = k.tagName === 'line' ? [[Number(k.getAttribute('x1')), Number(k.getAttribute('y1'))], [Number(k.getAttribute('x2')), Number(k.getAttribute('y2'))]]
        : [...(k.getAttribute('d') ?? '').matchAll(/(-?[\d.]+)[ ,](-?[\d.]+)/g)].map((p) => [Number(p[1]), Number(p[2])]);
      const ends = [pts[0]!, pts[pts.length - 1]!];
      assert.ok(ends.some(([x, y]) => anchors.some((a) => Math.hypot(a.x - x!, a.y - y!) < 1)), `figure ${f}: a leader the paper drew (${JSON.stringify(ends)}) ends at a name's anchor`);
      drawn++;
    }
  }
  assert.ok(stayed > 60 && moved > 10 && drawn > 10, `${stayed} names with no anchor stayed, ${moved} with one moved, ${drawn} leaders drawn or moved by the paper`);
});

test('the notes print every name on the one type scale where the app set it: no name goes to a column or is grown; one that meets another slides at most two lines along its leader or is left off with its leader and dot (design lead, 14 and 15 Dec 2026)', () => {
  assert.equal(PRINT_STAY, true, 'the notes print with names staying put');
  // (random crowded figures through the notes' own two steps, as notes-pages runs them: columnAll then layNames, both staying put)
  let seed = 23;
  const rnd = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  let judged = 0, left = 0;
  for (let f = 0; f < 30; f++) {
    const blobs = Array.from({ length: 6 }, () => ({ x: rnd() * 818, y: rnd() * 792, r: 60 + rnd() * 140 }));
    const ink = inkOf(96, 40, (x, y) => blobs.some((b) => Math.hypot(x - b.x, y - b.y) < b.r));
    const kids: E[] = [el('image', { x: 0, y: 0, width: 818, height: 792 })];
    const n = 5 + Math.floor(rnd() * 8);
    for (let i = 0; i < n; i++) {
      const a = { x: 80 + rnd() * 650, y: 60 + rnd() * 660 }, bx = Math.round(a.x + 12), by = Math.round(a.y - 30 - rnd() * 40), anchored = i % 2 === 0;
      if (i % 3 !== 2) kids.splice(1, 0, el('line', { x1: a.x, y1: a.y, x2: bx, y2: by + 8.5 }), dot(a.x, a.y));
      kids.push(el('g', { 'data-name': `${bx} ${by} 110 17 13.6`, ...(anchored ? { 'data-anchor': `${a.x} ${a.y}` } : {}) }, text(bx, by + 8, `Vessel ${f}-${i} ${10 + i} mmHg`)));
    }
    const svg = el('svg', { viewBox: '0 0 818 792', width: 818, height: 792, 'data-ink': ink, 'data-wrap': '0', 'data-wrap-l': '0' }, ...kids);
    const fig = el('div', { class: 'fig-pic' }, svg), root = el('div', {}, fig);
    const at = new Map(names(svg).map((g) => [said(g), g.getAttribute('data-name')!] as const)), mm = 50 + rnd() * 70, unit = mm / 818;
    columnAll(asEl(root), PRINT_STAY);
    layNames(asEl(svg), mm, undefined, undefined, '', PRINT_STAY);
    const live = names(svg), boxes = live.map((g) => g.getAttribute('data-name')!.split(' ').map(Number) as [number, number, number, number, number]);
    left += n - live.length;
    live.forEach((g, i) => {
      assert.equal(g.getAttribute('data-col'), null, `figure ${f}: no name goes to a column`);
      assert.doesNotMatch(g.getAttribute('transform') ?? '', /scale/, `figure ${f}: no name is grown`);
      const [x, y, w, h, size] = boxes[i]!, [bx, by, bw, bh] = at.get(said(g))!.split(' ').map(Number) as [number, number, number, number];
      assert.ok(Math.abs((size * unit * 72) / 25.4 - PRINT_NAME_PT) < 0.05, `figure ${f}: "${said(g)}" prints at ${PRINT_NAME_PT} pt`);
      const off = Math.hypot(Math.max(0, x - bx - bw, bx - x - w), Math.max(0, y - by - bh, by - y - h));
      // (two lines for a name that met another; up to FAR_LINES for one the page mentions, which is never left off and never prints over another: owner, 15 Dec 2026, "every element")
      assert.ok(off <= Math.max(FAR_LINES, LEAVE_LINES) * 1.25 * size + 0.5, `figure ${f}: "${said(g)}" stands within ${LEAVE_LINES} lines of where the app set it (${off.toFixed(1)})`);
      for (let j = i + 1; j < live.length; j++) {
        const o = boxes[j]!;
        assert.ok(!(x < o[0] + o[2] && o[0] < x + w && y < o[1] + o[3] && o[1] < y + h), `figure ${f}: "${said(g)}" and "${said(live[j]!)}" do not meet`);
      }
      judged++;
    });
    // (every dot left on the figure is the end of a leader: a name left off took its own)
    const ls = svg.children.filter((k) => k.tagName === 'line' && k.getAttribute('data-halo') == null);
    for (const d of svg.children.filter((k) => k.tagName === 'rect' && k.getAttribute('rx') === '3')) {
      const cx = Number(d.getAttribute('x')) + 3.05, cy = Number(d.getAttribute('y')) + 3.05;
      assert.ok(ls.some((l) => [['x1', 'y1'], ['x2', 'y2']].some(([a, b]) => Math.hypot(Number(l.getAttribute(a!)) - cx, Number(l.getAttribute(b!)) - cy) < 1)), `figure ${f}: a dot left has its leader`);
    }
  }
  assert.ok(judged > 150, `${judged} names judged`);
  assert.ok(left > 0, `${left} names left off where they met`);
});

// A name wider than its picture is broken in two lines, never clipped (owner, 15 Dec 2026: "text clipping"; the same rule for every name of every figure).
test('a name wider than the room is broken in two lines at the run that leaves both shortest; one that fits, or that no break fits, is left', async () => {
  const { breakWide } = await import('../src/ui/deck/figures/grow.ts');
  // (TIPS Fig. 13: "LPV 19 mmHg" "+10 mmHg vs healthy" "flow reversed" in a figure 818 wide, the whole name 918 wide)
  const box = { x: 15.9, y: 436.3, w: 918.5, h: 48.9, f: 1 };
  const texts = [{ x: 15.9, y: 460, size: 39.2 }, { x: 330, y: 460, size: 39.2 }, { x: 700, y: 460, size: 39.2 }];
  const br = breakWide(box, texts, 800);
  assert.ok(br && br.at === 1 && br.box.w <= 800 && br.box.h > box.h, JSON.stringify(br));
  assert.equal(br!.x1, 330, 'the break that leaves the longer line shortest (604 against 669)');
  assert.equal(breakWide(box, texts, 650)?.at, 1);
  assert.equal(breakWide(box, texts, 600), null, 'no break leaves both lines within 600');
  assert.equal(breakWide(box, texts, 1000), null, 'a name that fits is left');
  assert.equal(breakWide(box, texts, 300), null, 'no break fits: left for the clamp');
  assert.equal(breakWide(box, [texts[0]!], 800), null, 'one run has nowhere to break');
  assert.equal(breakWide(box, [texts[0]!, { x: 330, y: 520, size: 39.2 }], 800), null, 'a name already on two lines is left');
});

test('a catheter\'s three names with no point of their own: grown to the print type they stay apart, and the HVPG reading stays beside its bracket (prehepatic and hvpg Fig. 4, 17 Dec)', () => {
  const nm = (x: number, y: number, word: string, val: string, w: number): E => el('g', { 'data-name': `${x} ${y} ${w} 26 12` },
    text(x, y + 15.5, word, 13.6), text(x + 48.7, y + 13, val, 20.8, { 'data-val': '' }), text(x + 61.2, y + 16, 'mmHg', 12));
  const bracket = el('path', { d: 'M423.2 596 L441 596 L441 636 M423.2 636 L441 636', fill: 'none', stroke: '#444', 'stroke-width': 1.5, transform: 'translate(0 0) matrix(1 0 0 1 0 0)' });
  const svg = el('svg', { viewBox: '0 0 818 792', width: 818, height: 792 }, el('image', { x: 0, y: 0, width: 818, height: 792 }), bracket,
    nm(293.2, 619.4, 'WHVP', '8', 116.5), nm(293.2, 579.6, 'FHVP', '6', 113.6), nm(449.2, 599.5, 'HVPG', '2', 118.1));
  layNames(asEl(svg), 90, undefined, undefined, '', PRINT_STAY);
  const box = (word: string): number[] => names(svg).find((g) => said(g).startsWith(word))!.getAttribute('data-name')!.split(' ').map(Number);
  const [wx, wy, ww, wh] = box('WHVP') as [number, number, number, number], [fx, fy, fw, fh] = box('FHVP') as [number, number, number, number], [hx, hy, , hh] = box('HVPG') as [number, number, number, number];
  assert.ok(fy + fh <= wy + 0.5 || wy + wh <= fy + 0.5, 'FHVP and WHVP do not share a line');
  assert.ok(Math.abs(wy - 619.4) < 40 && Math.abs(fy - 579.6) < 40, 'neither was sent lines away from where the app stood it');
  assert.ok(hx >= 441 && hx - 441 < 40, `HVPG stands just right of the bracket (${hx})`);
  assert.ok(Math.abs(hy + hh / 2 - 616) < hh, `and level with it (${hy})`);
  assert.ok(fx + fw <= hx + 1 && wx + ww <= hx + 1 + 20, 'the two names to its left end before it');
});
