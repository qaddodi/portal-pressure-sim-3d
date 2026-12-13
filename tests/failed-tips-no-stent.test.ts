// A choice that says a TIPS cannot be placed must not draw a stent (recs H9, 13 Dec): the figure shows the failed attempt, not a placed 8 mm stent.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSource, SOURCE_IDS } from '../src/decks/source.ts';

type Variant = { label?: string; title?: string; line?: string; params?: { tips?: { on?: boolean } } };
const says = (v: Variant) => /\bTIPS cannot\b|none can be used/i.test(`${v.title ?? ''} ${v.line ?? ''}`);

test('a compare choice that says no TIPS can go draws no TIPS stent', async () => {
  let seen = 0;
  for (const id of SOURCE_IDS) {
    for (const s of (await loadSource(id)).slides) {
      const compare = (s as { compare?: Variant[] }).compare ?? [];
      for (const v of compare.filter(says)) {
        seen++;
        assert.notEqual(v.params?.tips?.on, true, `${id}/${s.id} "${v.label}" says no TIPS can go but turns the stent on`);
      }
    }
  }
  assert.ok(seen >= 2, `expected the two failed-TIPS choices (Budd-Chiari shunt, TIPS complete dips), saw ${seen}`);
});
