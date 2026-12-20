// Leftover (4 Dec 2026 bug hunt L-3): deleting the widget cards took two storage keys off the app, and only one was put in RETIRED_KEYS, so the Readings pins stayed on every
// device that had them. Older deletions (the Circuit's turn, the first-run hint, the anatomy editor) left theirs too. The rule, for every key and every future deletion: a key the
// app once wrote (tests/fixtures/storage-keys.json) is either still written by src or taken off devices at boot (settings.ts RETIRED_KEYS). Node only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const walk = (d: string, out: string[] = []): string[] => {
  for (const f of readdirSync(d, { withFileTypes: true })) {
    const p = `${d}/${f.name}`;
    if (f.isDirectory()) { if (p !== 'src/engine/hales') walk(p, out); } else if (/\.(ts|tsx|js|mjs)$/.test(f.name)) out.push(p);
  }
  return out;
};
const EVER: string[] = JSON.parse(readFileSync('tests/fixtures/storage-keys.json', 'utf8')).keys;

/** The keys src writes now: `${STORAGE_PREFIX}name` and 'pps3d.name', outside the retired list itself. */
function liveKeys(): Set<string> {
  const out = new Set<string>();
  for (const f of walk('src')) {
    let s = readFileSync(f, 'utf8');
    if (f === 'src/state/settings.ts') s = s.replace(/export const RETIRED_KEYS[\s\S]*?\]\.map\([^)]*\)[^;]*;/, '');
    for (const m of s.matchAll(/\$\{STORAGE_PREFIX\}([A-Za-z0-9._-]+)`|'pps3d\.([A-Za-z0-9._-]+)'/g)) out.add((m[1] ?? m[2])!);
  }
  return out;
}

test('every storage key the app once wrote is still written or is taken off devices at boot', async () => {
  (globalThis as { localStorage?: unknown }).localStorage ??= { getItem: () => null, setItem: () => undefined, removeItem: () => undefined };
  const { RETIRED_KEYS, STORAGE_PREFIX } = await import('../src/state/settings.ts');
  const live = liveKeys();
  assert.ok(live.has('settings.v1') && live.has('tests.v1'), 'the live keys are read from src');
  const retired = new Set(RETIRED_KEYS.map((k) => k.slice(STORAGE_PREFIX.length)));
  for (const k of EVER) assert.ok(live.has(k) || retired.has(k), `${STORAGE_PREFIX}${k} is no longer written and not in RETIRED_KEYS: a deleted feature's data stays on devices`);
  for (const k of live) assert.ok(EVER.includes(k), `${STORAGE_PREFIX}${k} is new: add it to tests/fixtures/storage-keys.json`);
  for (const k of retired) {
    assert.ok(EVER.includes(k), `${k} is retired but was never a key`);
    assert.ok(!live.has(k), `${STORAGE_PREFIX}${k} is retired and still written`);
  }
});

test('the retired keys are taken off at the first read, and live keys are left alone', async () => {
  const kept = new Map<string, string>([['pps3d.settings.v1', '{}'], ['pps3d.widgets.readings.v1', '[]'], ['pps3d.circuitRot', '1'], ['pps3d.editor.draft.v1', '{}']]);
  (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); }, removeItem: (k: string) => { kept.delete(k); } };
  await import(`../src/state/settings.ts?fresh=${Date.now()}`);
  assert.deepEqual([...kept.keys()], ['pps3d.settings.v1']);
});

test('the storage prefix carries the page folder, and unscoped keys move in once', async () => {
  const { scopeOf, prefixFor, adoptLegacyKeys } = await import('../src/state/storage-scope.ts');
  assert.equal(prefixFor('/'), 'pps3d.');
  assert.equal(prefixFor(undefined), 'pps3d.');
  assert.equal(prefixFor('/portal-pressure-sim-3d/preview/index.html'), 'pps3d@portal-pressure-sim-3d-preview.');
  assert.notEqual(prefixFor('/portal-pressure-sim-3d/'), prefixFor('/portal-pressure-sim-3d/preview/'));
  assert.equal(scopeOf('/Other Repo/'), 'other-repo');
  const m = new Map<string, string>([['pps3d.settings.v1', '{"a":1}'], ['pps3d.blood', 'x'], ['unrelated', 'y']]);
  const st = { get length() { return m.size; }, key: (i: number) => [...m.keys()][i] ?? null, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } };
  const p = prefixFor('/r/preview/');
  assert.equal(adoptLegacyKeys(st, p), 2);
  assert.deepEqual([...m.keys()].sort(), [`${p}blood`, `${p}settings.v1`, 'unrelated'].sort());
  assert.equal(adoptLegacyKeys(st, 'pps3d.'), 0);
});
