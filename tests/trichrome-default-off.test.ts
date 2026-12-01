// The Trichrome stain is off by default (Mohammad, 1 Dec 2026), for new visits and for visits that saved it on before this: only a choice made since is kept.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); } };
const { FIGURE_DEFAULTS, loadFigure, useShell } = await import('../src/ui/shell/store.ts');
const { STORAGE_PREFIX } = await import('../src/state/settings.ts');
const KEY = `${STORAGE_PREFIX}figure.v1`;

test('the default is off, and so is a fresh visit', () => {
  assert.equal(FIGURE_DEFAULTS.trichrome, false);
  store.clear();
  assert.equal(loadFigure().trichrome, false);
});

test('a stain saved on before the change comes back off; the other layers keep their saved values', () => {
  store.set(KEY, JSON.stringify({ labelLevel: 'all', zones: true, lymph: false, bile: true, trichrome: true }));
  const f = loadFigure();
  assert.equal(f.trichrome, false);
  assert.equal(f.zones, true); assert.equal(f.lymph, false); assert.equal(f.labelLevel, 'all');
});

test('a choice made since is kept: turned on, it is saved on and loads on', () => {
  store.clear();
  useShell.getState().setFigure({ trichrome: true });
  assert.equal(JSON.parse(store.get(KEY)!).trichrome, true);
  assert.equal(loadFigure().trichrome, true);
  useShell.getState().setFigure({ trichrome: false });
  assert.equal(loadFigure().trichrome, false);
});
