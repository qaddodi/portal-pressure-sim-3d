// BRTO slide 7 (1 Dec, "Glitch"): with the procedure at 4/4 the card stood 52 px tall (its header) with a 273 px chart inside, clipped for good, and on slide 8 its chart box was 0.
// Root: a landed card's step change is a fresh measure that takes the lock again; taken while the chart had not drawn (a chart mounted afresh is 0 px until its first frame), it locked the card without its picture.
// The fresh measure now waits for the picture, for every card that holds a chart: the rule is pure and held across the reducer's whole life here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { waitsForCharts, boxOf, BOX_START } from '../src/ui/cards/box-lock.ts';

test('a shown card does not take a fresh lock while a picture in it has not drawn', () => {
  assert.equal(waitsForCharts(true, true, 1), true);
  assert.equal(waitsForCharts(true, true, 3), true);
});

test('every other measure goes on as before: first landing, observer passes, a card with every picture drawn', () => {
  assert.equal(waitsForCharts(true, false, 2), false, 'a card not yet let in measures freely: the layer waits for its pictures itself');
  assert.equal(waitsForCharts(false, true, 2), false, 'an observer measure is only a note');
  assert.equal(waitsForCharts(true, true, 0), false, 'all drawn: the fresh lock is taken');
});

test('a whole slide: landed at 222, the step re-measures with the chart missing (header 52): the lock stays 222, then the drawn chart takes it at its true height', () => {
  let s = boxOf(BOX_START, { t: 'measure', key: 'k|1', h: 222, fresh: true, shown: false }).state;
  s = boxOf(s, { t: 'show', key: 'k|1' }).state;
  // the step: fresh pass with the chart not drawn: skipped by the rule, so no measure reaches the reducer
  assert.equal(waitsForCharts(true, true, 1), true);
  assert.equal(s.h, 222);
  // the chart draws: the same pass again, now allowed, at the card's real height
  const out = boxOf(s, { t: 'measure', key: 'k|2', h: 240, fresh: true, shown: true });
  assert.equal(out.state.h, 240);
  assert.equal(out.report, true);
});

test('while that pass is waiting, a later measure waits too: the header alone is never taken as the card, nor as growth', () => {
  // Back a slide in Ten years (25 Dec): the card was let in before its chart drew, so it had no box yet; the next observer measure (the header, 44 px) then counted as growth
  const s = boxOf(BOX_START, { t: 'show', key: 'k|1' }).state;
  assert.equal(boxOf(s, { t: 'measure', key: 'k|1', h: 44, fresh: false, shown: true }).grew, 44, 'what the reducer would make of it');
  assert.equal(waitsForCharts(false, true, 1, true), true, 'so it never reaches the reducer');
  assert.equal(waitsForCharts(false, true, 0, true), false, 'the chart drawn: the card is measured');
});

import { outgrownOf, rekeyed } from '../src/ui/cards/box-lock.ts';
import { UI } from '../src/ui/strings.generated.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { dataKeys } from '../src/ui/cards/keep.ts';
import { stopsOf } from '../src/ui/deck/presenter-machine.ts';
import { eventGraphOf } from '../src/ui/charts/evgraph/model.ts';
import { copiedOf } from '../src/decks/hp/deck.ts';

test('a card that outgrows its lock is replaced twice a slide, and then takes the taller height itself: it never stands clipped for good', () => {
  let m: Record<string, number> = {};
  const seen: boolean[] = [];
  for (let i = 0; i < 5; i++) { const o = outgrownOf(m, 'tool:stent', 2); seen.push(o.replaced); m = o.next; }
  assert.deepEqual(seen, [true, true, false, false, false]);
  assert.deepEqual(rekeyed({ a: 2 }, 'a~2', 2), { a: 2 }, 'a replaced key counts against its base');
});

test('every slide, in every deck, that draws a procedure graph has a procedure to draw it from, on the slide that owns its card', async () => {
  let graphs = 0;
  for (const d of UI.decks as readonly { id: string }[]) {
    const deck = (await loadBuiltin(d.id))!, stops = stopsOf(deck), at = dataKeys(deck, stops);
    stops.forEach((st, i) => {
      if (st.kind !== 'slide' || !at[i]) return;
      // (the slide the card is drawn for: its own, or the one it was carried from)
      const owner = stops[at[i]!.from];
      if (!owner || owner.kind !== 'slide') return;
      const f = (copiedOf(d.id)?.slides.find((x) => x.id === owner.slide.id) ?? owner.slide) as unknown as { tool?: { kind?: string } };
      if (f.tool?.kind !== 'evgraph') return;
      graphs++;
      assert.ok(eventGraphOf(f as never), `${d.id}/${owner.slide.id} (shown on ${st.slide.id}): its graph has a procedure to draw from`);
    });
  }
  assert.ok(graphs > 5, `${graphs} graph slides checked`);
});

import { partBaseOf, SPLIT_PAGES } from '../src/decks/overlay.ts';

test('a later part names the slide it stands on, so the graph draws that slide\'s run; no other slide does', () => {
  assert.equal(partBaseOf('gastric-varices', 'brto-2'), 'brto');
  assert.equal(partBaseOf('gastric-varices', 'brto'), null);
  assert.equal(partBaseOf('gastric-varices', 'bato-2'), null, 'bato is not cut');
  for (const k of Object.keys(SPLIT_PAGES)) { const [d, id] = [k.slice(0, k.indexOf('/')), k.slice(k.indexOf('/') + 1)]; assert.equal(partBaseOf(d, `${id}-2`), id, k); }
});
