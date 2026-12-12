// A talk that opens on a slide (a link, the audit's capture) is on that slide's own patient (12 Dec, HVPG talk slide 11: the first slide's patient, csph, was put in after the slide's own had
// been eased to, so the words read the live 11.2 and the ladder the slide's 3.2). Only the slide's own `model`, or the first slide's when the talk opens on its title or first slide, is put in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadBuiltin } from '../src/decks/registry.ts';
import { stopsOf } from '../src/ui/deck/presenter-machine.ts';
import { modelFor, modelAt, firstModel } from '../src/ui/talk/deck-model.ts';
import { ALL_TALKS } from './core-walk.ts';

test('opening a talk on any stop puts in only what that stop owns, in every talk', async () => {
  let checked = 0, withModel = 0;
  for (const id of ALL_TALKS) {
    const deck = await loadBuiltin(id);
    assert.ok(deck, id);
    const stops = stopsOf(deck!), first = stops.findIndex((s) => s.kind === 'slide');
    if (stops.some((s) => s.kind === 'slide' && s.slide.model)) withModel++;
    stops.forEach((_, stop) => {
      const pos = { stop, beat: 0 }, m = modelFor(stops, pos, null);
      const own = modelAt(stops, pos);
      if (own) assert.equal(m, own, `${id} stop ${stop}`);
      else if (stop <= first) assert.equal(m, firstModel(stops), `${id} stop ${stop}`);
      else assert.equal(m, null, `${id} stop ${stop} opens on a slide with no patient of its own and must not take the first slide's`);
      // (once a patient is in, a slide with none of its own puts nothing in)
      if (!own) assert.equal(modelFor(stops, pos, firstModel(stops) ?? { preset: 'x' }), null, `${id} stop ${stop}`);
      checked++;
    });
  }
  assert.ok(checked > 400 && withModel >= 1, `${checked} stops, ${withModel} talks with a model`);
});

test('the HVPG talk opened on a later slide with no patient of its own is not put on the csph patient', async () => {
  const deck = (await loadBuiltin('hvpg'))!;
  const stops = stopsOf(deck);
  assert.equal(firstModel(stops)?.preset, 'csph');
  for (const id of ['eus-ladder', 'how-ppg', 'ppg', 'heart', 'bc', 'plane', 'summary']) {
    const stop = stops.findIndex((s) => s.kind === 'slide' && s.slide.id === id);
    assert.ok(stop > 0, id);
    assert.equal(modelFor(stops, { stop, beat: 0 }, null), null, id);
  }
  assert.equal(modelFor(stops, { stop: 0, beat: 0 }, null)?.preset, 'csph');
  assert.equal(modelFor(stops, { stop: 1, beat: 0 }, null)?.preset, 'csph');
});
