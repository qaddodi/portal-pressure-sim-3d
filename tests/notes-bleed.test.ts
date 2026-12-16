// A figure that bleeds (notes-wrap.ts bleedOf, names-dom.ts cutRoom, notes-pages.ts bledCut): a plate figure that says where it draws runs BLEED_MAX_MM past the type area at its outer side,
// through the margin and off the paper, as a magazine sets it; only the drawing bleeds, its names are kept inside the type area (owner, 15 Dec 2026: "perfect letter magazine style looks w huge
// figures that bleed outside the paper when needed"; "the page has no safe margins anymore, for text I mean").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BLEED_MAX_MM, bleedOf, freeEdge } from '../src/ui/deck/notes-wrap.ts';
import { cutRoom, NO_CUT, within } from '../src/ui/deck/figures/names-dom.ts';
import { bledCut } from '../src/ui/deck/notes-pages.ts';
import { inkAttr } from '../src/ui/deck/figures/wrap.ts';

interface Fake { tagName: string; children: Fake[]; parentElement: Fake | null; className: string; classList: { contains(c: string): boolean }; getAttribute(n: string): string | null }
const node = (tag: string, attrs: Record<string, string>, ...children: Fake[]): Fake => {
  const cls = (attrs.class ?? '').split(' ').filter(Boolean);
  const n: Fake = { tagName: tag.toUpperCase(), children, parentElement: null, className: attrs.class ?? '', classList: { contains: (c) => cls.includes(c) }, getAttribute: (k) => attrs[k] ?? null };
  children.forEach((c) => { c.parentElement = n; });
  return n;
};
/** An svg 100 wide whose strong ink covers the columns `from` to `to` (of 10) and which has names at the given x extents. */
function figure(from: number, to: number, names: [number, number][] = []): Element {
  const grid = new Uint8Array(100);
  for (let y = 0; y < 10; y++) for (let x = from; x <= to; x++) grid[y * 10 + x] = 1;
  return node('svg', { viewBox: '0 0 100 100', 'data-ink': inkAttr(grid, 10, 10) }, ...names.map(([x, w]) => node('g', { 'data-name': `${x} 10 ${w} 5 4` }))) as unknown as Element;
}

test('the free edge is what its ink and its names leave', () => {
  assert.ok(Math.abs(freeEdge(figure(2, 7), 'l') - 0.2) < 1e-9);
  assert.ok(freeEdge(figure(2, 7, [[80, 18]]), 'r') < 0.05);
  assert.ok(freeEdge(figure(2, 7, [[1, 10]]), 'l') < 0.05);
});

test('a figure that does not say where it draws never bleeds', () => {
  assert.equal(freeEdge(undefined, 'l'), -1);
  assert.equal(freeEdge(node('svg', { viewBox: '0 0 100 100' }) as unknown as Element, 'r'), -1);
  assert.equal(bleedOf(-1, 100), 0);
  assert.equal(bleedOf(0.2, 0), 0);
});

test('every plate figure that says where it draws bleeds the whole way, labelled edge or not: its names are moved in, never the bleed held back', () => {
  for (const free of [0, 0.02, 0.2, 0.5]) for (const w0 of [50, 90, 125]) assert.equal(bleedOf(free, w0), BLEED_MAX_MM);
});

test('the bled strip is taken off the names\' room at the bled side, so every name stands in the type area', () => {
  const room = { x0: 2, y0: 2, x1: 98, y1: 98 }, unit = 0.5;
  assert.deepEqual(cutRoom(room, NO_CUT, unit), room);
  const l = cutRoom(room, { l: 10, r: 0 }, unit), r = cutRoom(room, { l: 0, r: 10 }, unit);
  assert.equal(l.x0, 2 + 10 / unit); assert.equal(l.x1, 98);
  assert.equal(r.x1, 98 - 10 / unit); assert.equal(r.x0, 2);
  // (a name in the bled strip is outside the room, so clearNames moves it in)
  assert.equal(within({ x: 5, y: 10, w: 10, h: 4, f: 4 }, l), false);
  assert.equal(within({ x: 30, y: 10, w: 10, h: 4, f: 4 }, l), true);
});

test('a plate at the right bleeds right, any other plate left, and a figure out of a plate not at all', () => {
  const body = (atR: boolean, bl: string | null): Element => {
    const b = node('div', { class: 'plate-body', ...(bl ? { 'data-bleed': bl } : {}) });
    node('section', { class: `slide plate${atR ? ' at-r' : ''}` }, b);
    return b as unknown as Element;
  };
  assert.deepEqual(bledCut(body(false, '22.00')), { l: 22, r: 0 });
  assert.deepEqual(bledCut(body(true, '22.00')), { l: 0, r: 22 });
  assert.deepEqual(bledCut(body(false, null)), NO_CUT);
  assert.deepEqual(bledCut(null), NO_CUT);
  assert.deepEqual(bledCut(node('div', { class: 'top', 'data-bleed': '22' }) as unknown as Element), NO_CUT);
  // (a column figure grown past its outer column says its side itself)
  assert.deepEqual(bledCut(node('figure', { class: 'fig', 'data-bleed': '12', 'data-bleed-side': 'r' }) as unknown as Element), { l: 0, r: 12 });
  assert.deepEqual(bledCut(node('figure', { class: 'fig', 'data-bleed': '12', 'data-bleed-side': 'l' }) as unknown as Element), { l: 12, r: 0 });
});

test('a bled figure\'s caption, key and legend are set in from the bled side, so text keeps the type area', async () => {
  const { CSS: css } = await import('../src/ui/deck/handout.ts');
  assert.match(css, /plate-body\[data-bleed\] \.fig > :not\(\.fig-pic\) \{ margin-left: var\(--bl\); \}/);
  assert.match(css, /plate\.at-r \.plate-body\[data-bleed\] \.fig > :not\(\.fig-pic\) \{ margin-left: 0; margin-right: var\(--bl\); \}/);
});
