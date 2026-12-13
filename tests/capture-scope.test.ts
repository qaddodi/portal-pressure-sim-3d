import { test } from 'node:test';
import assert from 'node:assert/strict';
import { requestedTalks } from '../src/ui/debug/audit/capture-scope.ts';

const order = ['hvpg', 'two-inflows', 'masld', 'bleed-72h'];
test('a small pick loads only its named talks once in canonical order', () => {
  const pick = new Set(['bleed-72h:3', 'two-inflows:8', 'two-inflows:7']);
  assert.deepEqual(requestedTalks(order, { pick }), ['two-inflows', 'bleed-72h']);
  assert.deepEqual(requestedTalks(order, { pick, only: 'two-inflows' }), ['two-inflows']);
  assert.deepEqual(requestedTalks(order, { pick, decks: new Set(['masld','bleed-72h']) }), ['bleed-72h']);
  assert.deepEqual(requestedTalks(order, { pick, only: 'hvpg' }), []);
  assert.deepEqual(requestedTalks(order, { pick: new Set() }), order);
  assert.deepEqual(requestedTalks(order, {}), order);
  assert.deepEqual(requestedTalks(order, { pick: new Set(['unknown:0']) }), []);
});
