// The Layers menu starts as store.js lobuleLayers (zones off, lymph on, bile on): the 3D build had Bile off, so the ductule, canaliculi and canals of Hering were missing until the owner found it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FIGURE_DEFAULTS } from '../src/ui/shell/store.ts';
import { LobuleView } from '../src/scene/lobule/view.ts';
import { createShared } from '../src/scene/materials/cel.ts';

test('the three layers start as the original\'s: zones off, lymph on, bile on (and the two stains, ours, off)', () => {
  assert.deepEqual({ zones: FIGURE_DEFAULTS.zones, lymph: FIGURE_DEFAULTS.lymph, bile: FIGURE_DEFAULTS.bile }, { zones: false, lymph: true, bile: true });
  assert.deepEqual({ ...new LobuleView(createShared()).currentLayers }, { zones: false, lymph: true, bile: true, trichrome: false, reticulin: false, hne: false, zonemarks: false });
});
