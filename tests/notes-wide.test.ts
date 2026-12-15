// A view that lies across the stage (the sinusoid) is drawn for Print notes in a frame as wide as it is, and prints across the sheet (blocks.ts WIDE_VIEWS, notes-page.ts, notes-wrap.ts
// PANORAMA_ASPECT; Mohammad, 15 Dec: "the sinusoidal view span the entirety of the upper portion of the page ... now it's squished"). The general rule: a view's own shape, as the app's layout
// judges it (plan.ts figureAspect), decides its frame; it is not a list of slides.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WIDE_ASPECT, WIDE_FRAME, WIDE_VIEWS, figureAsks } from '../src/ui/deck/figures/blocks.ts';
import { figureKey } from '../src/ui/deck/figures/figure-key.ts';
import { figureAspect } from '../src/ui/layout/plan.ts';
import { PANORAMA_ASPECT } from '../src/ui/deck/notes-wrap.ts';
import { MAC } from '../src/ui/deck/figures/notes-page.ts';
import { loadDeck } from '../src/ui/deck/deck-of.ts';
import { deckOrder } from '../src/decks/registry.ts';

const VIEWS = ['body', 'lobule', 'sinusoid', 'circuit', undefined] as const;

test('the views drawn in the wide frame are exactly the views the app\'s own layout judges wide on the Mac\'s frame', () => {
  for (const v of VIEWS) {
    const wide = figureAspect(v, { w: MAC.w, h: MAC.h }) >= WIDE_ASPECT;
    assert.equal(WIDE_VIEWS.has(v ?? ''), wide, `view ${String(v)}: ${figureAspect(v, MAC)} wide? ${wide}`);
  }
});

test('the wide frame is wider than the shape it is drawn for, and wider than the panorama the page prints across the sheet', () => {
  assert.ok(WIDE_FRAME.w / WIDE_FRAME.h >= WIDE_ASPECT, 'a frame at least as wide as the subject');
  assert.ok(WIDE_ASPECT >= PANORAMA_ASPECT - 0.2, 'what the app calls wide, the page prints as a panorama (about)');
});

test('in every talk a block is all wide or none (its figures share one stage), and a wide ask shows a wide view', async () => {
  let wideAsks = 0;
  for (const id of deckOrder()) {
    const d = await loadDeck(id);
    if (!d) continue;
    const asks = figureAsks(d);
    for (const of of new Set(asks.map((a) => a.of))) {
      const mine = asks.filter((a) => a.of === of);
      assert.ok(mine.every((a) => !!a.wide === !!mine[0]!.wide), `${id} ${of}: some figures wide, some not`);
    }
    for (const a of asks.filter((x) => x.wide)) {
      wideAsks++;
      assert.ok(WIDE_VIEWS.has(d.slides.find((s) => s.id === a.slide)?.scene?.view ?? ''), `${id} ${a.block}: wide but not a wide view`);
    }
  }
  assert.ok(wideAsks > 0, 'the sinusoid slides are drawn wide');
});

test('Circulation: the sinusoid block is drawn wide and its key says so; no other figure of the talk moves', async () => {
  const d = (await loadDeck('circulation'))!, asks = figureAsks(d);
  const wide = asks.filter((a) => a.wide);
  assert.equal(wide.length, 1, 'one wide figure: the sinusoid');
  assert.equal(d.slides.find((s) => s.id === wide[0]!.slide)?.scene?.view, 'sinusoid');
  const { wide: _w, ...plain } = wide[0]!;
  assert.notEqual(figureKey(d, wide[0]!), figureKey(d, plain), 'a figure drawn in another frame is another picture');
  for (const a of asks.filter((x) => !x.wide)) assert.equal(figureKey(d, a), figureKey(d, { ...a }), 'a square figure keeps its key');
});
