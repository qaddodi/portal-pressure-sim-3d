// A card that pages is one height on every page (Mohammad, 25 Nov: a card never changes size on screen; Carvedilol 10 on an iPhone: page 2 of 2 was a line longer and the card grew 30 px on the turn).
// The layer walks the pages out of sight before the card lands (CardLayer `surveying`) and gives the plan the tallest. The walk's two rules are pure (pages.ts); the wiring is pinned from the source.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nextToMeasure, tallestPage } from '../src/ui/cards/pages.ts';
import { judge, pageStands, shownAt, UNSIZED, walkedPage, withSizing, type Sizings } from '../src/ui/cards/sizing.ts';

const layer = readFileSync(new URL('../src/ui/cards/CardLayer.tsx', import.meta.url), 'utf8');

test('the walk visits every page once, in order, and ends', () => {
  assert.equal(nextToMeasure(undefined, 1), undefined, 'a card of one page has nothing to walk');
  assert.equal(nextToMeasure(undefined, 3), 0);
  assert.equal(nextToMeasure([298], 3), 1);
  assert.equal(nextToMeasure([298, 328], 3), 2);
  assert.equal(nextToMeasure([298, 328, 300], 3), undefined);
  assert.equal(nextToMeasure([undefined, 300], 2), 0);
});

test('every page takes the tallest page\'s height (298 then 328: both 328)', () => {
  assert.equal(tallestPage([298, 328], 2), 328);
  assert.equal(tallestPage([298], 2), 298, 'a partial walk is the floor so far');
  assert.equal(tallestPage(undefined, 2), 0);
  assert.equal(tallestPage([300, 400], 1), 0, 'a card of one page is its own height');
});

test('the layer walks before it lands, gives the plan the tallest, and holds the cards while it walks', () => {
  assert.match(layer, /live: liveWords\.current === partsBase, late: late === pagesKey/);
  assert.match(layer, /h: wordsH > 0 \? Math\.max\(wordsH, pageMax\) : 0/);
  // a card on screen is never walked under the reader's eyes, and the walk gives up with the cards' own give-up
  assert.match(layer, /useEffect\(\(\) => \{ if \(go && view\) liveWords\.current = partsBase; \}\);/);
  assert.match(layer, /giveUpAfter\(setLate, pagesKey, NET_MS\)/);
});

test('the walk holds the cards page by page, keeps a height only when it stands, and never runs under the reader\'s eyes or past the give-up', () => {
  const show = { cap: 2, page: 1, live: false, late: false, ladOn: false, keeps: false, alone: true } as const;
  let all: Sizings = withSizing({}, 'k', { pages: 2 });
  const fits = { sig: 's', data: undefined, wordsId: 'title', dataId: undefined, visual: undefined, plan: { overflow: [], maxH: { words: 900, data: 0 } } };
  for (const [page, h] of [[0, 298], [1, 328]] as const) {
    const now = shownAt(all.k!, show), words = { h, open: 0, sig: 's', f: true };
    assert.equal(now.at, page, 'the page being measured is the one drawn');
    assert.equal(judge(all.k!, now, { ...show, ...fits, words }).growing, 'page walk');
    assert.equal(pageStands(now, words, 's', 40), false, 'its height is still moving');
    assert.equal(pageStands(now, { ...words, sig: 'older' }, 's', 0), false);
    assert.equal(pageStands(now, { ...words, f: false }, 's', 0), false);
    assert.equal(pageStands(now, words, 's', 0), true);
    all = walkedPage(all, 'k', 2, page, h);
    assert.equal(walkedPage(all, 'k', 2, page, h), all, 'the same height again asks for no render');
  }
  const done = shownAt(all.k!, show);
  assert.deepEqual([done.walking, done.at, done.pageMax], [false, 1, 328]);
  for (const off of [{ live: true }, { late: true }]) assert.equal(shownAt({ ...UNSIZED, pages: 2 }, { ...show, ...off }).walking, false);
});
