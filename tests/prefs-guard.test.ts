import { test } from 'node:test';
import assert from 'node:assert/strict';

// prefs.setItem (readings/readings-dom.ts) throws when storage refuses, and that is the contract: the From readings store catches it and keeps the saved patient in memory for the page's
// life. The 10 Dec audit (7.1) called it unguarded; a guard there (pushed in ef8800a55, reverted the same day) swallowed the throw, so in Safari Private Browsing a saved patient was
// lost at once. This pins the behaviour a person sees: refused storage, the patient is still in the list.
test('storage that refuses a write: the saved patient stays in the list for the page\'s life', async () => {
  const g = globalThis as Record<string, unknown>;
  g.localStorage = { getItem: () => null, removeItem: () => undefined, setItem: () => { throw Object.assign(new Error('quota'), { name: 'QuotaExceededError' }); } };
  const { prefs } = await import('../src/ui/readings/readings-dom.ts');
  assert.throws(() => prefs.setItem('pps.x', '1'), /quota/, 'prefs.setItem tells its caller');
  const store = await import('../src/ui/readings/kit/yours-store.js');
  const { FAMILY } = await import('../src/engine/hales/portal/inverse-families.js');
  const fam = Object.values(FAMILY)[0] as { id: string; axes: string[] };
  const warn = console.warn; console.warn = () => undefined;
  try {
    const { rec, list } = store.saveYours(fam.id, Object.fromEntries(fam.axes.map((k) => [k, 0.5])), {});
    assert.ok(rec, 'a record was made');
    assert.equal(list[0].id, rec.id); assert.equal(store.readYours()[0].id, rec.id, 'read back from memory');
  } finally { console.warn = warn; delete g.localStorage; }
});
