// The patient bank (src/ui/talk/model-bank.ts): a patient is made once, from memory after, from storage on the next run, and one make at a time for one key.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBank, bankKey, stable, type BankEntry, type BankStore } from '../src/ui/talk/model-bank.ts';

const entry = (n: number): BankEntry => ({ own: { snap: { n }, params: { a: n } }, end: { snap: { n: n + 1 }, params: { a: n + 1 } } });

test('the key is the same whatever order the changes were typed in, and differs by engine, preset and changes', () => {
  assert.equal(stable({ b: 1, a: { d: 2, c: 3 } }), stable({ a: { c: 3, d: 2 }, b: 1 }));
  assert.notEqual(bankKey('e1', 'p', { a: 1 }), bankKey('e2', 'p', { a: 1 }));
  assert.notEqual(bankKey('e1', 'p', { a: 1 }), bankKey('e1', 'q', { a: 1 }));
  assert.notEqual(bankKey('e1', 'p', { a: 1 }), bankKey('e1', 'p', null));
});

test('a patient is made once; asking again, even at once, is the same make', async () => {
  let made = 0;
  const bank = createBank(() => 'e', async () => { made++; await new Promise((r) => setTimeout(r, 5)); return entry(made); });
  const [a, b] = await Promise.all([bank.get('p', { x: 1 }), bank.get('p', { x: 1 })]);
  assert.equal(made, 1); assert.equal(a.e, b.e);
  const c = await bank.get('p', { x: 1 });
  assert.equal(c.from, 'memory'); assert.equal(made, 1);
  await bank.get('p', { x: 2 }); assert.equal(made, 2);
});

test('the next run finds it in storage and makes nothing', async () => {
  const disk = new Map<string, BankEntry>();
  const store: BankStore = { get: async (k) => disk.get(k), put: async (k, e) => { disk.set(k, e); } };
  const first = createBank(() => 'e', async () => entry(1), store);
  assert.equal((await first.get('p', null)).from, 'made');
  await new Promise((r) => setTimeout(r, 0));
  let made = 0;
  const second = createBank(() => 'e', async () => { made++; return entry(9); }, store);
  const got = await second.get('p', null);
  assert.equal(got.from, 'disk'); assert.equal(made, 0); assert.deepEqual(got.e, entry(1));
});

test('a store that fails never stops the patient being made', async () => {
  const store: BankStore = { get: async () => { throw new Error('x'); }, put: async () => { throw new Error('y'); } };
  const bank = createBank(() => 'e', async () => entry(3), store);
  assert.equal((await bank.get('p', null)).from, 'made');
});
