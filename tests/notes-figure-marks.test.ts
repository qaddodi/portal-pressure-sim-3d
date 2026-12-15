// Two slips of the printed figures' names (owner's audit of the Lecture notes, 14 Dec 2026, review D4; figures/svg.ts, figures/names-dom.ts), judged on the SVG itself, node only:
// - a name's leader follows the name whichever way the app drew it: the catheter stack's leaders and dots are paths (capture-dom.ts svgShape), and a name slid off the ink on paper
//   (the EUS-PPG's "HV 8", Fig. 4d of the NCPH talk) stood far from its point with no leader to it, because only lines and thin boxes were read as leaders;
// - a turned text (the probe's "5.6 kPa") is a name too: it is grown toward the print size like every name, not left at the screen's 12 px, about 2.5 pt on paper.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { columnAll, layNames } from '../src/ui/deck/figures/names-dom.ts';
import { figureSvg, nameGroups } from '../src/ui/deck/figures/svg.ts';
import { inkAttr } from '../src/ui/deck/figures/wrap.ts';
import type { Item } from '../src/ui/shell/figure-image.ts';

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
const PIC = { w: 818, h: 792 };
const inkOf = (on: (x: number, y: number) => boolean): string => {
  const cw = 160, ch = 40, grid = new Uint8Array(cw * ch);
  for (let r = 0; r < ch; r++) for (let c = 0; c < cw; c++) grid[r * cw + c] = on(((c + 0.5) * PIC.w) / cw, ((r + 0.5) * PIC.h) / ch) ? 1 : 0;
  return inkAttr(grid, cw, ch);
};
/** A leader and a dot as capture-dom.ts writes a stroked path and a filled circle, and svg.ts itemSvg prints them (translate to the stage's corner, then the screen's matrix). */
const pathLead = (x1: number, y1: number, x2: number, y2: number): E => el('path', { d: `M${x1} ${y1}L${x2} ${y2}`, transform: 'translate(0 0) matrix(1 0 0 1 0 0)', fill: 'none', stroke: '#2a7', 'stroke-width': 1.5, 'stroke-linecap': 'round' });
const pathDot = (x: number, y: number): E => el('path', { d: `M${x - 2.5} ${y}a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0`, transform: 'translate(0 0) matrix(1 0 0 1 0 0)', fill: '#2a7', stroke: '#fff', 'stroke-width': 1 });
const box = (g: E): { x: number; y: number; w: number; h: number } => {
  const [bx, by, w, h] = (g.getAttribute('data-name') ?? '').split(' ').map(Number) as [number, number, number, number];
  const m = /translate\(([-\d.]+) ([-\d.]+)\) scale\(([\d.]+)\)/.exec(g.getAttribute('transform') ?? '');
  const k = m ? Number(m[3]) : 1, cx = m ? Number(m[1]) : bx + w / 2, cy = m ? Number(m[2]) : by + h / 2;
  return { x: cx - (w * k) / 2, y: cy - (h * k) / 2, w: w * k, h: h * k };
};

test('a name slid off the ink keeps its leader when the app drew the leader and its dot as paths (the catheter stack\'s): the leader runs from the dot to the name where it stands now', () => {
  // (the name stands on a vessel 250 to 500 wide, its leader a path to a dot on a point below it at its left: on the type scale, 7 pt, it finds clear ground without standing on its dot)
  const ink = inkOf((x) => x > 250 && x < 500);
  const g = el('g', { 'data-name': '300 100 110 17 13.6', 'data-anchor': '100 300' }, text(300, 108, 'HV 8 mmHg'));
  const svg = el('svg', { viewBox: '0 0 818 792', width: 818, height: 792, 'data-ink': ink }, el('image', { x: 0, y: 0, width: 818, height: 792 }), pathLead(300, 108, 100, 300), pathDot(100, 300), g);
  layNames(asEl(svg), 100);
  const at = box(g);
  assert.ok(Math.abs(at.x + at.w / 2 - 355) > 20 || Math.abs(at.y + at.h / 2 - 108) > 20, 'the name was moved off the ink');
  const leads = svg.children.filter((k) => k.getAttribute('data-halo') == null && (k.tagName === 'line' || (k.tagName === 'path' && k.getAttribute('fill') === 'none')));
  assert.equal(leads.length, 1, 'one leader');
  const l = leads[0]!;
  assert.equal(l.tagName, 'line', 'redrawn as a line from the dot to the name');
  assert.deepEqual([Number(l.getAttribute('x1')), Number(l.getAttribute('y1'))], [100, 300], 'it starts on the dot');
  const x2 = Number(l.getAttribute('x2')), y2 = Number(l.getAttribute('y2'));
  assert.ok(x2 >= at.x - 0.6 && x2 <= at.x + at.w + 0.6 && y2 >= at.y - 0.6 && y2 <= at.y + at.h + 0.6, `it ends on the name's box (${x2}, ${y2}) in ${JSON.stringify(at)}`);
  assert.equal(l.getAttribute('stroke'), '#2a7', 'in the leader\'s own ink');
  assert.ok(Number(l.getAttribute('stroke-width')) >= 1.5, 'never thinner than the app drew it (seen on paper: notes-names-safari.test.ts)');
});

test('a name left off takes its path leader and its path dot with it: no dot is printed that no name points from', () => {
  const g = el('g', { 'data-name': '300 100 200 17 13.6' }, text(300, 108, 'Right atrium 0.0 mmHg above healthy'));
  const keep = el('g', { 'data-name': '300 400 80 17 13.6' }, text(300, 408, 'IVC 5.4'));
  const svg = el('svg', { viewBox: '0 0 818 792', width: 818, height: 792 }, el('image', { x: 0, y: 0, width: 818, height: 792 }),
    pathLead(300, 108, 100, 108), pathDot(100, 108), pathLead(300, 408, 100, 408), pathDot(100, 408), g, keep);
  columnAll(asEl(el('div', {}, el('div', { class: 'fig-pic' }, svg))));
  assert.equal(svg.children.filter((k) => k.getAttribute('data-name') != null).length, 1, 'the name that reads no rise is left off');
  assert.equal(svg.children.filter((k) => k.tagName === 'path').length, 2, 'one leader and one dot are left, the surviving name\'s');
  assert.ok(svg.children.filter((k) => k.tagName === 'path').every((k) => /408|407|410/.test(k.getAttribute('d') ?? '')));
});

test('a path that is no leader is never taken for one: a brace and a curve stay as they are, whichever name moves', () => {
  const ink = inkOf((x) => x > 250 && x < 500);
  const g = el('g', { 'data-name': '300 100 110 17 13.6', 'data-anchor': '620 300' }, text(300, 108, 'HV 8 mmHg'));
  const brace = el('path', { d: 'M20 20H30V80H20M30 50H40', transform: 'translate(0 0) matrix(1 0 0 1 0 0)', fill: 'none', stroke: '#555', 'stroke-width': 1 });
  const arc = el('path', { d: 'M300 108C250 108 150 108 100 108', transform: 'translate(0 0) matrix(1 0 0 1 0 0)', fill: 'none', stroke: '#555', 'stroke-width': 1 });
  const svg = el('svg', { viewBox: '0 0 818 792', width: 818, height: 792, 'data-ink': ink }, el('image', { x: 0, y: 0, width: 818, height: 792 }), brace, arc, pathDot(100, 108), g);
  layNames(asEl(svg), 100);
  assert.ok(svg.children.includes(brace) && svg.children.includes(arc), 'both paths are kept as drawn');
  assert.ok(!svg.children.some((k) => k.tagName === 'line' && Math.abs(Number(k.getAttribute('x1')) - 100) < 1), 'no leader was drawn from the dot: neither path is its leader');
});

const turnedText = (over: Partial<Extract<Item, { k: 'text' }>> = {}): Item => ({
  k: 'text', text: '5.6 kPa', x: 400, y: 300, w: 44, font: 'normal 600 12px Inter, sans-serif', fill: '#333', halo: 'rgb(255, 255, 255)', haloW: 3, spacing: 0, rot: -Math.PI / 2, alpha: 1, ...over,
});

test('a turned text is a name: boxed by the space its turn takes, joined only to texts turned the same way, never to a ground or an upright name', () => {
  const at = { x: 0, y: 0 };
  const items: Item[] = [
    turnedText(),
    turnedText({ text: 'kPa', x: 400, y: 316, w: 24 }),
    { k: 'text', text: 'Spleen', x: 410, y: 300, w: 40, font: 'normal 600 12px Inter', fill: '#333', halo: '', haloW: 0, spacing: 0, rot: 0, alpha: 1 },
    { k: 'box', x: 405, y: 290, w: 30, h: 8, r: 0, fill: '#eee', bw: 0, bc: '', alpha: 1 },
  ];
  const gs = nameGroups(items, at);
  const probe = gs.find((g) => g.of.includes(0))!;
  assert.deepEqual(probe.of, [0, 1], 'the two turned texts are one name');
  assert.ok(probe.box.h > probe.box.w, 'a text turned a quarter takes its length up and down');
  assert.equal(probe.box.f, 12);
  assert.deepEqual(gs.find((g) => g.of.includes(2))!.of, [2, 3], 'the upright text keeps its ground and takes no turned text');
  const svg = figureSvg({ stage: { x: 0, y: 0, w: 818, h: 792 }, picture: 'data:,', items: [turnedText()], label: 'x' });
  assert.match(svg, /<g data-name="[^"]+"><text [^>]*transform="rotate\(-90 422 300\)"/, 'it prints inside a name group, still turned');
});

test('a turned name is grown toward the print size like every name: the probe\'s kPa no longer prints at the screen\'s 2.5 pt', () => {
  // (a 12 px reading on a figure printed 60 mm wide is 12 x 60 / 818 mm = 2.5 pt)
  const t = text(422, 300, '5.6 kPa', 12, { transform: 'rotate(-90 444 300)', 'font-weight': 600 });
  const g = el('g', { 'data-name': '416 278 15 44 12' }, t);
  const svg = el('svg', { viewBox: '0 0 818 792', width: 818, height: 792, 'data-ink': inkOf(() => false) }, el('image', { x: 0, y: 0, width: 818, height: 792 }), g);
  layNames(asEl(svg), 60);
  const m = /scale\(([\d.]+)\)/.exec(g.getAttribute('transform') ?? '');
  assert.ok(m, 'it was grown');
  const pt = (12 * Number(m![1]) * (60 / 818)) / (25.4 / 72);
  assert.ok(pt >= 6.5, `it prints at ${pt.toFixed(1)} pt, no less than 6.5`);
  assert.equal(t.getAttribute('transform'), 'rotate(-90 444 300)', 'its own turn is untouched: the group grows it about its middle');
  assert.equal(t.getAttribute('x'), '422', 'and it is not set again by its x and y');
});
