// The Layers menu starts as 2D's does (store.js: lobuleLayers { zones: false, lymph: true, bile: true }): the 3D build had Bile off, so the ductule, the canaliculi and the canals of Hering were missing until the owner found the switch.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FIGURE_DEFAULTS } from '../src/ui/shell/store.ts';
import { LobuleView } from '../src/scene/lobule/view.ts';
import { createShared } from '../src/scene/materials/cel.ts';

test('the three layers start as 2D\'s: zones off, lymph on, bile on (and the two stains, ours, off)', () => {
  assert.deepEqual({ zones: FIGURE_DEFAULTS.zones, lymph: FIGURE_DEFAULTS.lymph, bile: FIGURE_DEFAULTS.bile }, { zones: false, lymph: true, bile: true });
  assert.deepEqual({ ...new LobuleView(createShared()).currentLayers }, { zones: false, lymph: true, bile: true, trichrome: false, reticulin: false, hne: false, zonemarks: false, neighbours: false });
});
