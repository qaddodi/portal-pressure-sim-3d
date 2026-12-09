// Where resistance 10 (capture 6466cbe6, iPhone 440 x 836; his "do all 5 yes", 9 Dec): the figure under the profile chart was a 100 px thumbnail with eight organ names stacked 6 px apart,
// though the slide teaches where the pressure falls, liver to right atrium. A slide may say which organs the figure names (`organNames`, hp/types.ts); the others stay unnamed even with Organ names on.
// One rule for every deck: the ids are real organ stations, labelsAt carries them as `organ:` ids, the controller lets only those through, and a slide that says nothing names every organ as before.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { UI } from '../src/ui/strings.generated.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { stopsOf } from '../src/ui/deck/presenter-machine.ts';
import { labelsAt, copiedSlideOf } from '../src/scene/labels/deck-link.ts';
import { STATIONS } from '../src/scene/labels/stations.ts';

const organIds = new Set(STATIONS.filter((s) => s.kind === 'organ').map((s) => s.id));

test('a slide with organNames carries exactly those organ stations to the labels; every id is a real organ; a slide without names every organ as before', async () => {
  let withList = 0, without = 0;
  for (const { id } of UI.decks) {
    const d = (await loadBuiltin(id))!, stops = stopsOf(d);
    stops.forEach((st, i) => {
      if (st.kind !== 'slide') return;
      const own = copiedSlideOf(id, st.slide)?.organNames;
      const l = labelsAt(stops, { stop: i, beat: 0 }, id);
      if (own) {
        withList++;
        assert.ok(own.length > 0, `${id}/${st.slide.id}: a list names at least one organ`);
        for (const o of own) assert.ok(organIds.has(`organ:${o}`), `${id}/${st.slide.id}: "${o}" is an organ station`);
        assert.deepEqual([...(l.organOnly ?? [])].sort(), own.map((o) => `organ:${o}`).sort(), `${id}/${st.slide.id}`);
      } else { without++; assert.ok(!l.organOnly, `${id}/${st.slide.id}: no list, every organ`); }
    });
  }
  assert.ok(withList >= 1, 'Where resistance "causes" has its list');
  assert.ok(without > 100);
});

test('the controller names an organ only when Organ names is on and the slide lists it (or the slide itself names it)', () => {
  const src = readFileSync('src/scene/labels/controller.ts', 'utf8');
  assert.ok(src.includes("(st.organNames && (!st.organOnly || st.organOnly.has(s.id))) || (st.presenting && st.shown.has(s.id))"));
  const layer = readFileSync('src/scene/labels/LabelLayer.tsx', 'utf8');
  assert.equal((layer.match(/organNames, organOnly/g) ?? []).length, 3, 'read once, handed to the figure and to its twin');
});
