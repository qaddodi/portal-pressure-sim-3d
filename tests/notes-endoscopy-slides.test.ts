// Every talk with endoscopy content prints the app's existing scope view, not only slides whose data card is the scope (src/ui/deck/figures/instruments.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadBuiltin } from '../src/decks/registry.ts';
import { scopeSlidesOf } from '../src/ui/deck/figures/instruments.ts';

test('endoscopy sections across talks print the scope view, including variceal-bleed and bleed-72h', async () => {
  const endo = scopeSlidesOf((await loadBuiltin('endoscopy'))!);
  assert.ok(endo.length >= 6, `all endoscopy slides carry a scope view (${endo.length})`);
  assert.ok(endo.every((x) => x.tool.kind === 'scope'));

  const vb = scopeSlidesOf((await loadBuiltin('variceal-bleed'))!);
  for (const id of ['tear', 'oct', 'band', 'controlled', 'rebleed']) {
    assert.ok(vb.some((x) => x.slide === id), `variceal-bleed includes scope view on ${id}`);
  }
  assert.ok(!vb.some((x) => x.slide === 'tips'), 'TIPS slide in variceal-bleed does not spuriously attach a scope view');

  const b72 = scopeSlidesOf((await loadBuiltin('bleed-72h'))!);
  assert.ok(b72.some((x) => x.slide === 'scope'), 'bleed-72h includes scope view on its endoscopy slide');

  const gv = scopeSlidesOf((await loadBuiltin('gastric-varices'))!);
  assert.ok(gv.some((x) => x.slide === 'bleed'), 'gastric-varices includes scope view on its bleed slide');
});
