// On an upright phone shorter than 800 px (capture 3c89c597, 440 x 736; his pick 9 Dec, "cut by screen height") three summary tables are cut one more time, so their legend does not stand past
// the card. Node only: the cut is made where the tall screens' cut is (decks/overlay.ts amendSplitPages), with the extra table.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPLIT_PAGES, SHORT_PHONE_PAGES, SHORT_PHONE_TITLES, SHORT_PHONE_H, amendSplitPages, splitExtra, splitPages, partId, partBaseOf } from '../src/decks/overlay.ts';
import { HP_LOADERS } from '../src/decks/hp/raw.ts';
import { AG_LOADERS } from '../src/decks/ag/raw.ts';
import { RW_LOADERS } from '../src/decks/rw/copied/index.ts';
import { expandTalksIn } from '../src/decks/talk-links.ts';
import type { CopiedDeck } from '../src/decks/hp/types.ts';

const uncut = async (id: string) => expandTalksIn(await (({ ...AG_LOADERS, ...HP_LOADERS, ...RW_LOADERS } as Record<string, () => Promise<unknown>>)[id]!() as Promise<CopiedDeck>));
const short = { ...SPLIT_PAGES, ...SHORT_PHONE_PAGES };

test('a tall screen keeps today\'s cuts; the short phone adds exactly the extra five, none of them a slide the tall cut already cuts', () => {
  assert.equal(SHORT_PHONE_H, 800);
  assert.deepEqual(splitPages(), SPLIT_PAGES, 'no window in node: the tall table');
  for (const k of Object.keys(SHORT_PHONE_PAGES)) assert.equal(SPLIT_PAGES[k], undefined, `${k} is cut only on a short phone`);
  assert.equal(splitExtra('albumin', short) - splitExtra('albumin', SPLIT_PAGES), 1);
  assert.equal(splitExtra('treatment', short) - splitExtra('treatment', SPLIT_PAGES), 1);
  assert.equal(splitExtra('tips-candidacy', short) - splitExtra('tips-candidacy', SPLIT_PAGES), 1);
  assert.equal(splitExtra('ncph', short) - splitExtra('ncph', SPLIT_PAGES), 1);
  assert.equal(splitExtra('pregnancy', short) - splitExtra('pregnancy', SPLIT_PAGES), 1);
  assert.equal(Object.keys(SHORT_PHONE_PAGES).length, 5);
});

test('each extra cut shows every row once across its two slides, keeps the words on both, gives the later part its own title, and leaves the tall screens\' slides alone', async () => {
  for (const [key, n] of Object.entries(SHORT_PHONE_PAGES)) {
    const deckId = key.slice(0, key.indexOf('/')), id = key.slice(key.indexOf('/') + 1);
    const tall = amendSplitPages(await uncut(deckId), SPLIT_PAGES), cut = amendSplitPages(await uncut(deckId), short);
    assert.equal(cut.slides.length, tall.slides.length + n - 1, key);
    const was = tall.slides.find((s) => s.id === id)! as Record<string, any>;   // eslint-disable-line @typescript-eslint/no-explicit-any
    assert.equal(was.window, undefined, `${key}: whole on a tall screen`);
    const parts = Array.from({ length: n }, (_, i) => cut.slides.find((s) => s.id === partId(id, i))! as Record<string, any>);   // eslint-disable-line @typescript-eslint/no-explicit-any
    if (Array.isArray(was.of)) {
      // a summary table: every row once across the parts, the words on both
      const rows = (was.of as unknown[]).length, seen = parts.flatMap((p) => Array.from({ length: p.window[1] - p.window[0] }, (_, k) => p.window[0] + k));
      assert.deepEqual(seen, Array.from({ length: rows }, (_, i) => i), `${key}: every row on one slide`);
      for (const p of parts) assert.equal(p.line, was.line, `${key}: the words stand on both`);
      assert.deepEqual(parts[1]!.caveat ?? parts[0]!.caveat, was.caveat);
    } else {
      // a words slide: every sentence once across the parts, in order; the foot (cite, compare, ask) only on the last
      assert.equal(parts.map((p) => p.line).join(' '), was.line, `${key}: every sentence on one slide, in order`);
      for (const p of parts) assert.ok(p.line.length > 0, `${key}: no part is left with no words`);
      for (const k of ['cite', 'compare', 'ask']) {
        if (was[k] === undefined) continue;
        assert.equal(parts[0]![k], undefined, `${key}: ${k} waits for the last part`);
        assert.deepEqual(parts[n - 1]![k], was[k], `${key}: ${k} on the last part`);
      }
      for (const p of parts) assert.deepEqual(p.tool, was.tool, `${key}: the data card stands on both`);
    }
    assert.equal(parts[0]!.title, was.title);
    assert.equal(parts[1]!.title, SHORT_PHONE_TITLES[`${deckId}/${partId(id, 1)}`]);
    assert.notEqual(parts[1]!.title, was.title);
    assert.equal(partBaseOf(deckId, partId(id, 1)), null, 'a tall screen does not know the part');
  }
  assert.deepEqual(Object.keys(SHORT_PHONE_TITLES).sort(), Object.keys(SHORT_PHONE_PAGES).map((k) => `${k}-2`).sort());
});
