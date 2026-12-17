// The first-visit zones chart of a slide with no case of its own draws the rule only: its model patient was the healthy preset, a dot in the plot's top-left corner that printed beside
// another slide's case as if it were hers (notes review 17 Dec 2026, Stiffness Fig. 9). A slide that has a case keeps its dot.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadBuiltin } from '../src/decks/registry.ts';
import { printsOf } from '../src/ui/cards/picture-prints.ts';
import { ZONES, zonesFrame } from '../src/ui/charts/criteria/zones.ts';
import { ctxOf } from './charts-helpers.ts';

test('a zones chart on a slide with no patient of its own says patient: false, prints no LSM or platelets, and a patient still draws its dot', async () => {
  const d = (await loadBuiltin('stiffness'))!;
  let looked = 0;
  for (const s of d.slides) {
    const t = s.tool as unknown as { kind?: string; zones?: string; patient?: boolean } | undefined;
    if (t?.kind !== 'criteria' || !t.zones) continue;
    looked++;
    const hasCase = !!(s as unknown as { vignette?: string }).vignette;
    if (!hasCase) {
      assert.equal(t.patient, false, `${s.id}: no case, so no patient dot`);
      assert.ok(!printsOf(s as never).some((k) => k === 'lsm' || k === 'plt'), `${s.id}: the card prints no LSM or platelets`);
    }
  }
  assert.ok(looked >= 1, 'the talk has a zones chart to judge');
  const dots = (p: { lsm: number; plt: number } | null) => zonesFrame(ZONES['first-visit']!, ctxOf('light', 330), 'z', p).shapes.filter((x) => x.k === 'circle').length;
  assert.equal(dots(null), 0);
  assert.equal(dots({ lsm: 21, plt: 155 }), 1);
});
