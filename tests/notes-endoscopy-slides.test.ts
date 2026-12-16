// Every talk with endoscopy content prints the app's existing scope view, not only slides whose data card is the scope (src/ui/deck/figures/instruments.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadBuiltin } from '../src/decks/registry.ts';
import { scopeSlidesOf } from '../src/ui/deck/figures/instruments.ts';
import { scopeCaption, scopeOverlay, SCOPE_SIDE } from '../src/ui/tests/endo/print.ts';
import { scopeFrame } from '../src/ui/tests/endo/frame.ts';
import { paletteOf } from '../src/ui/charts/palette.ts';
import { paperPalette } from '../src/ui/charts/paper-ink.ts';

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

test('printed endoscopy scope draws active bleeding jet and blood pool when the varix is bleeding', () => {
  const pal = paperPalette(paletteOf('light'));
  const calm = scopeOverlay({ bleed: { active: false, site: 'VAR', total: 0 }, params: {} }, 1);
  const bleeding = scopeOverlay({ bleed: { active: true, site: 'VAR', total: 450 }, params: {}, metrics: { bleeding: { rate: 60 }, vitals: { hr: 108 } } }, 1);
  assert.equal(calm.jet, 0);
  assert.equal(bleeding.jet, 1, 'active VAR bleed enables jet');
  assert.ok(bleeding.pool > 0, `active bleed fills blood pool (${bleeding.pool})`);
  const calmFrame = scopeFrame({ over: calm }, SCOPE_SIDE, pal);
  const bleedFrame = scopeFrame({ over: bleeding }, SCOPE_SIDE, pal);
  assert.ok(bleedFrame.shapes.length > calmFrame.shapes.length + 10, `bleeding scope adds jet, rivulet and pool shapes (${bleedFrame.shapes.length} vs ${calmFrame.shapes.length})`);
  assert.match(scopeCaption({ present: true, grade: 'Large', redOn: true, bands: 0 }, true), /active variceal bleeding/);
});
