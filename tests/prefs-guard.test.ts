import { test } from 'node:test';
import assert from 'node:assert/strict';

// Audit 10 Dec, 7.1: From readings' prefs.setItem (readings/dom2d.ts) was the one storage write with no guard, so Safari Private Browsing or a full store threw out of
// "save this patient". Now it is caught like getItem and removeItem beside it.
test('a store that refuses a write does not throw out of prefs.setItem', async () => {
  const g = globalThis as Record<string, unknown>;
  g.localStorage = { getItem: () => null, removeItem: () => undefined, setItem: () => { throw Object.assign(new Error('quota'), { name: 'QuotaExceededError' }); } };
  const { prefs } = await import('../src/ui/readings/dom2d.ts');
  const warn = console.warn; console.warn = () => undefined;
  try { assert.doesNotThrow(() => prefs.setItem('pps.fr.saved', '{}')); } finally { console.warn = warn; delete g.localStorage; }
});
