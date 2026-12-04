// An organ a slide outlines is named, whatever the Organ names switch says (4 Dec bug hunt M7: a talk about the spleen with the switch off outlined it and never named it), and an outlined organ
// with no organ name of its own (the caudate lobe) is named by a note mark (M8: Budd-Chiari 8). Every slide of every talk.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadDecks, slideFigure } from './helpers-slide-labels.ts';
import { copiedSlideOf } from '../src/scene/labels/deck-link.ts';
import { figurePlan } from '../src/ui/deck/figure-plan.ts';
import { STATIONS } from '../src/scene/labels/stations.ts';

const ORGAN_STATIONS = new Set(STATIONS.filter((s) => s.kind === 'organ').map((s) => s.id));

test('with Organ names off, every organ a slide outlines is still named', async () => {
  const missing: string[] = []; let n = 0;
  for (const [id, stops] of await loadDecks()) {
    for (let i = 0; i < stops.length; i++) {
      const s = stops[i]!;
      if (s.kind !== 'slide') continue;
      const c = copiedSlideOf(id, s.slide);
      if (!c) continue;
      const want = figurePlan(c).organs.map((o) => `organ:${o.id.split('-')[0]}`).filter((o) => ORGAN_STATIONS.has(o));
      if (!want.length) continue;
      const f = slideFigure(id, stops, i, 'mac', { organNames: false });
      if (!f || !f.ctl.active().length) continue;
      const listed = new Set(f.ctl.active().map((m) => m.id));
      // (where a station's reading says the same name, "Right atrium 3.5", the organ's own name is not said twice)
      const said = new Set(f.ctl.active().filter((m) => m.station.kind !== 'organ').map((m) => m.station.name.toLowerCase()));
      for (const o of want) { n++; const st = STATIONS.find((x) => x.id === o)!; if (!listed.has(o) && !said.has(st.name.toLowerCase())) missing.push(`${id}#${i} ${o}`); }
    }
  }
  assert.ok(n > 30, `${n}`);
  assert.deepEqual(missing, []);
});

test('every outlined organ with no organ name of its own is named by a mark', async () => {
  const missing: string[] = []; let n = 0;
  for (const [id, stops] of await loadDecks()) for (const s of stops) {
    if (s.kind !== 'slide') continue;
    const c = copiedSlideOf(id, s.slide);
    if (!c) continue;
    const p = figurePlan(c);
    for (const o of p.organs) {
      const organ = o.id === 'caudate-lobe' ? 'caudate' : o.id;
      if (ORGAN_STATIONS.has(`organ:${organ.split('-')[0]}`)) continue;
      n++;
      if (!p.marks.some((m) => m.organ === organ && m.label)) missing.push(`${id} ${s.slide.id} ${o.id}`);
    }
  }
  assert.ok(n >= 4, `${n}`);
  assert.deepEqual(missing, []);
});
