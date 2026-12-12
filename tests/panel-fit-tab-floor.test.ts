// Audit 12 Dec (440 x 736 phone): Sites 11 stood 80 px past its card, and every tabbed panel's fit was dead for the same reason.
// A centred panel fits by zooming its `.dk-in` (`.pz-panel > *`) down to the zoom that brings its SMALLEST lettering to 12 px (card-fit.ts floorOf). The card's corner name tab is inside that `.dk-in`
// (2D's `.pz-panel > .pz-tabname { zoom: 1 }` names a child of the panel, which it is not here), and its own lettering is exactly 12 px, so it was the smallest lettering of every tabbed panel and the floor
// was 1: the fit loop in CardFrame never ran, whatever the room, and the card stood clipped. Now the tab is counter-zoomed to 12 px at any fit and does not judge the floor.
// Node only: the page is stood in for by plain objects, the CSS is read as text.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { smallestPx, NOT_ZOOMED } from '../src/ui/cards/text-floor.ts';
import { floorOf, FLOOR_PX } from '../src/ui/cards/card-fit.ts';

const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const css = (p: string) => src(p).replace(/\/\*[\s\S]*?\*\//g, '');

/** A card of text runs: each has the classes of the element that holds it, and its font size. `closest` answers the selector list the way the page does (classes only). */
function card(runs: { cls: string[]; px: number; text?: string }[]) {
  const parents = runs.map((r) => ({ r, closest: (sel: string) => (sel.split(',').map((s) => s.trim()).some((s) => s.startsWith('.') && r.cls.includes(s.slice(1))) ? {} : null) }));
  let i = -1;
  const walker = { nextNode: () => (++i < parents.length ? { textContent: parents[i]!.r.text ?? 'words', parentElement: parents[i] } : null) };
  (globalThis as unknown as { NodeFilter: { SHOW_TEXT: number } }).NodeFilter = { SHOW_TEXT: 4 };
  (globalThis as unknown as { getComputedStyle: (e: { r: { px: number } }) => { fontSize: string } }).getComputedStyle = (e) => ({ fontSize: `${e.r.px}px` });
  return { ownerDocument: { createTreeWalker: () => walker } } as unknown as Element;
}

test('a phone\'s Sites 11 panel: the tab\'s 12 px no longer pins the floor at 1, the ladders\' own 13.8 px sets it', () => {
  const sites = [
    { cls: ['pz-tabname'], px: 12, text: 'SITES AND CAUSES' },
    { cls: ['pz-h'], px: 24 }, { cls: ['pz-line'], px: 17.7 },
    { cls: ['pz-kick'], px: 13.8 }, { cls: ['pz-cell-t'], px: 13.8 }, { cls: ['pz-gpill'], px: 13.8 },
  ];
  const smallest = smallestPx(card(sites));
  assert.equal(smallest, 13.8, 'the tab is left out: the fit does not scale it');
  assert.ok(floorOf(smallest) < 1, 'so the panel may fit');
  assert.ok(floorOf(smallest) * smallest >= FLOOR_PX - 0.02, 'and never past 12 px on the screen');
  assert.equal(floorOf(12), 1, 'what the tab used to make of it: no fit at all');
});

test('lettering the fit does scale still judges the floor; a hidden label and the tab judge nothing', () => {
  assert.equal(smallestPx(card([{ cls: ['pz-tabname'], px: 12 }, { cls: ['pz-line'], px: 12 }, { cls: ['pz-h'], px: 20 }])), 12, 'a 12 px table head still holds the floor at 1');
  assert.equal(smallestPx(card([{ cls: ['sr-only'], px: 1 }, { cls: ['pz-tabname'], px: 12 }, { cls: ['pz-line'], px: 16 }])), 16);
  assert.equal(smallestPx(card([{ cls: ['pz-tabname'], px: 12 }])), Infinity, 'a card with only a tab has no lettering to judge by');
  assert.match(NOT_ZOOMED, /\.pz-tabname/);
});

test('the tab is counter-zoomed in the stylesheet: inside a fitted card it is 12 px on the screen', () => {
  const deck = css('src/ui/deck-ui.css');
  const rule = /\.dk-card \.pz-tabname\s*\{([^{}]*)\}/.exec(deck)?.[1] ?? '';
  assert.match(rule, /zoom:\s*calc\(1\s*\/\s*var\(--pz-fit,\s*1\)\)/, 'the tab undoes the card\'s fit');
  // the fit zooms the tab's ancestor (a panel's `.dk-in`) or the tab itself (a words card's `.pz-text > *`), once: the same variable, so the two cancel
  assert.match(css('src/ui/styles/app-05-presenter-cards.css'), /\.pz-text > \*, \.pz-data > \*, \.pz-panel > \* \{ zoom: var\(--pz-fit, 1\); \}/);
  assert.match(src('src/ui/cards/CardFrame.tsx'), /const smallest = smallestPx\(card\);/, 'the panel fit judges its floor by the page\'s smallest lettering');
});
