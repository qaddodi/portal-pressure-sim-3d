// "Detailed neighbours" (a Show switch laying a sharp copy of the lobule in every lobule within three rings) was removed on Mohammad's word (8 Dec 2026: "The detailed lobules is
// just too much, I think. Let's revert back to using these vague lobules."; docs/approved/lobule-units.md). It stays gone: no switch, no stored flag, no menu row, no link flag.
// What replaced it on 11 Dec is not that switch but the unit's soft focus (his pick C, "let's do it C for all": the unit in focus whole and sharp, the copies fading and blurring
// with their distance from its edge into the field; tests/lobule-copies.test.ts, tests/lobule-soft-focus-seen.test.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VIEW_ROWS, ROW_LABEL } from '../src/ui/shell/show-rows.ts';
import { FIGURE_DEFAULTS } from '../src/ui/shell/store.ts';
import { LAYER_SWITCHES } from '../src/ui/shell/figure-switch.ts';
import { FIGURE_FLAGS } from '../src/ui/debug/packet/state.ts';
import * as geometry from '../src/scene/lobule/geometry.ts';

test('no Detailed neighbours: no Show row, no stored switch, no figure switch, no link flag, no list of lobules a unit touches', () => {
  for (const [view, rows] of Object.entries(VIEW_ROWS)) assert.ok(!(rows as readonly string[]).includes('neighbours'), `${view} has no Detailed neighbours row`);
  assert.ok(!('neighbours' in ROW_LABEL), 'no row label');
  assert.ok(!('neighbours' in FIGURE_DEFAULTS), 'no stored switch');
  assert.ok(!(LAYER_SWITCHES as readonly string[]).includes('neighbours'), 'no figure switch');
  assert.ok(!FIGURE_FLAGS.includes('neighbours'), 'the share link carries no such flag');
  assert.ok(!('touchedLobules' in geometry), 'no list of lobules a unit touches');
});
