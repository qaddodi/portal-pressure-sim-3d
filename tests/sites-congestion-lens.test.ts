// Mohammad, 8 Dec: every Sites disease slide colours the figure with the Congestion lens, never the Pressure drop lens.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('Sites slides use congestion, not pressure drop', () => {
  const src = readFileSync(new URL('../src/decks/rw/copied/sites.ts', import.meta.url), 'utf8');
  assert.equal((src.match(/"lens": "drop"/g) ?? []).length, 0);
  assert.equal((src.match(/"lens": "heat"/g) ?? []).length, 7, 'healthy, pvt, presin, sin, postsin, post, cardiac');
});
