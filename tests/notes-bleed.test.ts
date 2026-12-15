// A figure that bleeds (notes-wrap.ts bleedOf, freeEdge): it runs past the type area at its outer side only as far as what it says (its strong ink and its names) stays BLEED_SAFE_MM
// from the paper's edge, so a labelled or inked edge is never cropped, and a figure that does not say where it draws never bleeds (owner, 15 Dec 2026: "a figure side bleed off the page like in
// a magazine, assuming that side doesn't have labels and doesn't convey a point").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BLEED_MAX_MM, BLEED_SAFE_MM, bleedOf, freeEdge } from '../src/ui/deck/notes-wrap.ts';
import { inkAttr } from '../src/ui/deck/figures/wrap.ts';

interface Fake { tagName: string; children: Fake[]; getAttribute(n: string): string | null }
const node = (tag: string, attrs: Record<string, string>, ...children: Fake[]): Fake => ({ tagName: tag.toUpperCase(), children, getAttribute: (n) => attrs[n] ?? null });
/** An svg 100 wide whose strong ink covers the columns `from` to `to` (of 10) and which has names at the given x extents. */
function figure(from: number, to: number, names: [number, number][] = []): Element {
  const grid = new Uint8Array(100);
  for (let y = 0; y < 10; y++) for (let x = from; x <= to; x++) grid[y * 10 + x] = 1;
  return node('svg', { viewBox: '0 0 100 100', 'data-ink': inkAttr(grid, 10, 10) }, ...names.map(([x, w]) => node('g', { 'data-name': `${x} 10 ${w} 5 4` }))) as unknown as Element;
}

test('the free edge is what its ink and its names leave: nothing that says something lies in it', () => {
  assert.ok(Math.abs(freeEdge(figure(2, 7), 'l') - 0.2) < 1e-9);
  assert.ok(Math.abs(freeEdge(figure(2, 7), 'r') - 0.2) < 1e-9);
  // (a name at the right edge, grown as far as names grow, takes the right edge's room; the left is the ink's)
  assert.ok(freeEdge(figure(2, 7, [[80, 18]]), 'r') < 0.05);
  assert.ok(Math.abs(freeEdge(figure(2, 7, [[80, 18]]), 'l') - 0.2) < 1e-9);
  // (a name at the left edge)
  assert.ok(freeEdge(figure(2, 7, [[1, 10]]), 'l') < 0.05);
});

test('a figure that does not say where it draws never bleeds', () => {
  assert.equal(freeEdge(undefined, 'l'), -1);
  assert.equal(freeEdge(node('svg', { viewBox: '0 0 100 100' }) as unknown as Element, 'r'), -1);
  assert.equal(bleedOf(-1, 100, 15), 0);
});

test('whatever the figure, its width and the margin, what it says stays BLEED_SAFE_MM from the paper\'s edge and the bleed stays under its cap', () => {
  for (const pad of [2, 8, 15]) for (const w0 of [50, 90, 125]) for (let free = 0; free <= 0.5; free += 0.02) {
    const b = bleedOf(free, w0, pad);
    assert.ok(b >= 0 && b <= BLEED_MAX_MM + 1e-9, `bleed ${b}`);
    if (b <= 0) continue;
    // (the box is w0 + b wide; what the figure says ends free of it from the box's outer edge, which lies b past the type area, which lies pad from the paper's edge)
    const clear = pad - b + free * (w0 + b);
    assert.ok(clear >= BLEED_SAFE_MM - 1e-6, `pad ${pad}, width ${w0}, free ${free}: its content ${clear.toFixed(2)} mm from the paper's edge`);
  }
});

test('a labelled edge gets only what the margin leaves; a clear edge may go past the margin', () => {
  assert.ok(Math.abs(bleedOf(0, 100, 15) - (15 - BLEED_SAFE_MM)) < 1e-9);
  assert.ok(bleedOf(0.2, 100, 15) > 15 - BLEED_SAFE_MM);
  // (a sheet whose margin is no wider than the safe zone leaves a labelled figure where it is)
  assert.equal(bleedOf(0, 100, 2), 0);
});

// Text never bleeds (owner, 15 Dec 2026: "the page has no safe margins anymore, for text I mean"; a figure may bleed "as long as it's a non dominant part", labels stay inside).
test('a figure\'s names never run into the margin: the bleed stops where its names do, whatever its ink', () => {
  // (ink alone leaves 20% free at the left; a name at 4..14 leaves 4%: the names' share is the bound)
  const fig = figure(2, 7, [[4, 10]]);
  const all = freeEdge(fig, 'l'), names = freeEdge(fig, 'l', 'names');
  assert.ok(names <= all + 1e-9 && names < 0.2);
  for (const pad of [8, 15]) for (const w0 of [50, 90, 125]) {
    const b = bleedOf(all, w0, pad, names), W = w0 + b;
    // the bled part of the box is the margin the names clear: names x-start (share of W) is at least the bleed
    assert.ok(names * W >= b - 1e-9, `pad ${pad} w0 ${w0}: bleed ${b.toFixed(2)} mm, names clear ${(names * W).toFixed(2)} mm`);
  }
  // a figure with no names has no names to protect: the ink's rule alone
  assert.equal(freeEdge(figure(2, 7), 'l', 'names'), 1);
  assert.equal(bleedOf(0.2, 100, 15, 1), bleedOf(0.2, 100, 15));
});

test('a bled figure\'s caption, key and legend are set in from the bled side, so text keeps the type area', async () => {
  const { CSS: css } = await import('../src/ui/deck/handout.ts');
  assert.match(css, /plate-body\[data-bleed\] \.fig > :not\(\.fig-pic\) \{ margin-left: var\(--bl\); \}/);
  assert.match(css, /plate\.at-r \.plate-body\[data-bleed\] \.fig > :not\(\.fig-pic\) \{ margin-left: 0; margin-right: var\(--bl\); \}/);
});
