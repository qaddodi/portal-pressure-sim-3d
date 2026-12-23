// A talk that opens on a slide (a link, the audit's capture) is on that slide's own patient (12 Dec, HVPG talk slide 11: the first slide's patient, csph, was put in after the slide's own had
// been eased to, so the words read the live 11.2 and the ladder the slide's 3.2). Only the slide's own `model`, or the first slide's when the talk opens on its title or first slide, is put in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadBuiltin } from '../src/decks/registry.ts';
import { stopsOf } from '../src/ui/deck/presenter-machine.ts';
import { modelFor, modelAt, firstModel } from '../src/ui/talk/deck-model.ts';
import { ALL_TALKS } from './core-walk.ts';
import { loadSource, SOURCE_IDS } from '../src/decks/source.ts';
import { changes } from '../src/decks/hp/numbers.ts';
import { OWN_3D_SLIDES } from './own-slides.ts';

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

// NRH was put in before three PSVD slides with no patient of their own (18 Dec), so they read the NRH patient's spleen stiffness.
test('a slide added to a talk never hands its patient to the slides that stood there before it, in every talk', async () => {
  const added = new Set(OWN_3D_SLIDES), wrong: string[] = [];
  let kept = 0;
  for (const id of SOURCE_IDS) {
    let from: { id: string; preset?: string | null } | null = null;
    for (const s of (await loadSource(id, false)).slides) {
      if (changes(s)) { from = s; continue; }
      kept++;
      if (from?.preset && added.has(`${id}/${from.id}`) && !added.has(`${id}/${s.id}`)) wrong.push(`${id}/${s.id} stands on ${from.id} (${from.preset})`);
    }
  }
  assert.ok(kept > 100, `${kept} slides keep the patient before them`);
  assert.deepEqual(wrong, [], 'give each its own preset');
});

test('the PSVD score and endoscopy slides stand on the PSVD patient', async () => {
  const slides = (await loadSource('ncph', false)).slides;
  for (const id of ['path-psvdscope', 'path-psvdscore', 'psvd-care']) assert.equal(slides.find((s) => s.id === id)?.preset, 'psvd', id);
});
