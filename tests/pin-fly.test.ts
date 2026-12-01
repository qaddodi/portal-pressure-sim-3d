// Pin flies to its place (Opus card review, rec 82, 1 Dec 2026): a gallery card's Pin and a reading's pin take the drop's path, a still gliding from where it was pressed to
// the place it lands in, and the card or tile landing there under it with no rise of its own. Every way into the column from the gallery goes this way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { flyFrames, pinAim } from '../src/ui/widgets/column-glide.ts';

const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('the still flies from the box it lifted off to the box it lands in, scaled by their widths', () => {
  const [a, b] = flyFrames({ left: 1800.4, top: 220, width: 440, height: 300 }, { left: 24, top: 96.6, width: 440, height: 300 });
  assert.equal(a!.transform, 'translate(1800px, 220px) scale(1)');
  assert.equal(b!.transform, 'translate(24px, 97px) scale(1)');
  const [, c] = flyFrames({ left: 0, top: 0, width: 140, height: 90 }, { left: 10, top: 10, width: 138.6, height: 90 });
  assert.equal(c!.transform, 'translate(10px, 10px) scale(0.99)');
  const [, d] = flyFrames({ left: 0, top: 0, width: 0, height: 0 }, { left: 5, top: 5, width: 10, height: 10 });
  assert.equal(d!.transform, 'translate(5px, 5px) scale(1)', 'a box with no width never scales the still to infinity');
});

test('Pin lands under the last card standing, or with no room swaps the lowest standing card, never a card waiting off the column', () => {
  assert.equal(pinAim(0, Infinity, true), 0, 'an empty column: the top');
  assert.equal(pinAim(2, Infinity, true), 2, 'room: under the two');
  assert.equal(pinAim(4, 2, true), 2, 'two stand and two wait off: under the two that stand, so the card pinned is seen');
  assert.equal(pinAim(2, Infinity, false), 1, 'no room: swaps the lowest');
  assert.equal(pinAim(4, 2, false), 1, 'no room, two waiting: swaps the lowest that stands');
  assert.equal(pinAim(1, 0, false), 0);
});

test("every pin from the gallery flies (cards and readings), and what lands under a still does not rise in again", () => {
  const ui = src('src/ui/widgets/WidgetsUi.tsx'), rd = src('src/ui/widgets/ReadingsUi.tsx'), css = src('src/ui/widgets/widgets.css'), glass = src('src/ui/glass.css');
  // the gallery card's Pin is the fly; no gallery path pins straight into the column any more
  assert.match(ui, /onAct=\{\(\) => \(pinned\.includes\(id\) \? unpin\(id\) : flyPin\(id\)\)\}/);
  assert.doesNotMatch(ui, /pin\(id, undefined, fitsIn\(id\)\)/, 'the old straight pin, which put the card across the screen with its rise');
  // the fly opens the column's slot as a drop does and lands through the same landing
  const fly = ui.slice(ui.indexOf('const flyPin'), ui.indexOf('// (a gallery card\'s drag ends'));
  assert.match(fly, /setDrag\(\{ id, from: 'gallery', at, fits, h: box\.height \}\)/, 'the slot opens for it');
  assert.match(fly, /flyStill\(s, box, readBox\(target\), D_SURFACE, EASE_MOVE/);
  assert.match(fly, /setLanded\(id\); pin\(id, at, fits\); landOn\(id, s\)/);
  assert.match(fly, /reducedNow\(\)/, 'Reduce Motion: no flight');
  assert.match(ui, /setLanded\(id\); pin\(id, at, fits\); if \(s\) \{ still = null; landOn\(id, s\); \}/, 'a drop lands the same way');
  assert.match(ui, /\$\{landed === id \? ' landed' : ''\}/);
  // the reading's pin flies too
  assert.match(rd, /onClick=\{\(e\) => \(on \? toggle\(k, max\) : flyReading\(k, e\.currentTarget, max\)\)\}/);
  assert.match(rd, /landing === k && !gone \? ' landing' : ''/);
  // the landing has no rise; the flying tile wears the pinned tile's glass
  assert.match(css, /\.wg-col > \.wg-card\.landed:not\(\.leaving\), \.wg-rt\.pinned\.landed:not\(\.leaving\) \{ animation: none; \}/);
  assert.match(css, /\.wg-rt\.pinned\.landing \{ visibility: hidden; \}/);
  assert.equal(glass.split('.wg-col .wg-rt.pinned > .pz-tile, .wg-fly .wg-rt > .pz-tile').length - 1, glass.split('.wg-col .wg-rt.pinned > .pz-tile').length - 1, 'every glass list carries the flying tile');
});

test('the still stands over its place until the card there has drawn, and the cap is past the card lock, so the card always shows first', async () => {
  const { whenDrawn, LAND_MAX_MS } = await import('../src/ui/widgets/column-glide.ts');
  const { LOCK_WAIT_MS } = await import('../src/ui/widgets/card-lock.ts');
  assert.ok(LAND_MAX_MS > LOCK_WAIT_MS, `the still's wait ${LAND_MAX_MS} ms outlasts the card lock's ${LOCK_WAIT_MS} ms`);
  // a card as the column holds it: absent, then present and waiting (data-wait), then drawn
  const attrs = new Set<string>(['data-wait']);
  let present = false, looks: (() => void) | null = null, capFn: (() => void) | null = null, capMs = 0, gone = 0;
  const card = { hasAttribute: (a: string) => attrs.has(a) } as unknown as HTMLElement;
  whenDrawn(() => (present ? card : null), (look) => { looks = look; return () => { looks = null; }; }, LAND_MAX_MS, () => { gone++; },
    (fn, ms) => { capFn = fn; capMs = ms; return () => { capFn = null; }; });
  assert.equal(capMs, LAND_MAX_MS);
  assert.equal(gone, 0, 'the card is not in the column yet: the still stays');
  present = true; looks!();
  assert.equal(gone, 0, 'the card is in, still drawing (unseen): the still stays');
  attrs.delete('data-wait'); looks!();
  assert.equal(gone, 1, 'drawn: the still goes in the same change, before the paint');
  assert.equal(looks, null, 'it stops watching'); assert.equal(capFn, null, 'its cap is cancelled');
  // already drawn when it lands: the still goes at once, nothing watched
  let g2 = 0;
  whenDrawn(() => card, () => { throw new Error('never watches'); }, LAND_MAX_MS, () => { g2++; }, () => () => undefined);
  assert.equal(g2, 1);
});

test("a reading's tile is shown in the same frame its still goes", () => {
  const rd = src('src/ui/widgets/ReadingsUi.tsx');
  assert.match(rd, /flushSync\(\(\) => useReadings\.setState\(\{ landing: null \}\)\);\s*s\.remove\(\);/);
});
