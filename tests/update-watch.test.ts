// A new deploy reaches an open tab (owner, 22 Nov: a tab kept an old build through the service worker and he tested stale code): the page learns of a newer build by itself (build-info.txt, and the worker's signal),
// says so on the pill and in a sticky note, and never moves onto it by itself (owner, 1 Dec).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createUpdater, parseBuildCommit, newerBuild, mayAsk, type UpdaterEnv } from '../src/pwa/update.ts';
import { useUpdate } from '../src/pwa/update-state.ts';
import { updateText, buildLabel } from '../src/ui/shell/build-pill.ts';
import { buildSw } from '../scripts/pwa.mjs';

const INFO = (c: string) => `version 1.0.0-beta.1\nbranch claude/project-thread-ge1swr\ncommit ${c}\nbuilt 2026-11-22T00:00:00.000Z\nchecks ok\n`;

/** A fake page: a clock the test moves by hand, timers, and the page's state. */
function world(o: Partial<{ mine: string; info: string | null }> = {}) {
  const log: string[] = []; const st = { info: o.info === undefined ? INFO('bbbbbbbb') : o.info };
  const env: UpdaterEnv = { mine: o.mine ?? 'aaaaaaaa', fetchInfo: async () => st.info, offer: () => { log.push('offer'); } };
  return { env, st, log };
}

test('build-info.txt names the build; a different commit is a newer build, the same one or an unreadable one is not', () => {
  assert.equal(parseBuildCommit(INFO('abc12345')), 'abc12345');
  assert.equal(parseBuildCommit('no commit here'), '');
  assert.equal(newerBuild('aaaaaaaa', INFO('bbbbbbbb')), 'bbbbbbbb');
  assert.equal(newerBuild('aaaaaaaa', INFO('aaaaaaaa')), null);
  assert.equal(newerBuild('', INFO('bbbbbbbb')), null, 'a local run has no commit to compare');
  assert.equal(newerBuild('aaaaaaaa', ''), null);
});

test('no newer build, an unreadable build-info or an offline check leaves the tab alone, and the check is asked again', async () => {
  useUpdate.setState({ commit: null });
  const same = world({ info: INFO('aaaaaaaa') }); const a = createUpdater(same.env); await a.check();
  assert.equal(a.pending, false); assert.equal(useUpdate.getState().commit, null);
  const bad = world({ info: null }); const b = createUpdater(bad.env); await b.check(); assert.equal(b.pending, false);
  const off = world(); off.env.fetchInfo = async () => { throw new Error('offline'); }; const c = createUpdater(off.env); await c.check(); assert.equal(c.pending, false);
  off.env.fetchInfo = async () => INFO('bbbbbbbb'); await c.check(); assert.equal(c.pending, true, 'asked again when back online');
});

test('the worker\'s signal (commit unknown) does the same, once, however often it is repeated', () => {
  useUpdate.setState({ commit: null });
  const w = world(); const u = createUpdater(w.env);
  u.found(''); u.found(''); u.found('cccccccc');
  assert.deepEqual(w.log, ['offer']); assert.equal(useUpdate.getState().commit, '');
});

test('the pill always names the build this page RUNS, also when a newer one is out; the update state is its own words and colour', () => {
  assert.equal(updateText('abc12345', null), 'PREVIEW · abc12345');
  for (const newer of ['', 'def67890']) assert.match(updateText('abc12345', newer), /NEW BUILD · TAP TO UPDATE · on abc12345/);
  assert.equal(buildLabel('claude/x@abc12345'), 'abc12345');
  const pill = readFileSync('src/ui/shell/BuildPill.tsx', 'utf8');
  assert.match(pill, /updateText\(label, newer\)/); assert.match(pill, /VITE_BUILD/);
  assert.match(pill, /pillColor\(newer\)/);
  assert.match(readFileSync('src/App.tsx', 'utf8'), /VITE_CHANNEL === 'preview' && <BuildPill \/>/);
});

test('the wiring: the worker\'s takeover tells the updater, the page asks the host itself, and build-info.txt is never served by the worker', async () => {
  const reg = readFileSync('src/pwa/register.ts', 'utf8');
  assert.match(reg, /startUpdateWatch\(\(\) => offerReload\(\)\)/); assert.match(reg, /watching\.found\(''\)/);
  assert.match(reg, /\}, true\);/, 'the note is sticky: one that fades is one he misses');
  const up = readFileSync('src/pwa/update.ts', 'utf8');
  assert.match(up, /build-info\.txt'[^\n]*cache: 'no-store'/);
  assert.match(up, /visibilitychange[\s\S]*addEventListener\('pageshow', ask\); addEventListener\('online', ask\)/);
  // the worker leaves build-info.txt to the network (it is neither held nor under assets/)
  const sw = buildSw({ build: 'x', files: ['index.html'], boot: ['index.html'], later: [] });
  const on: Record<string, (e: unknown) => void> = {};
  new Function('self', 'caches', 'fetch', 'setTimeout', sw)({ registration: { scope: 'https://x.test/app/' }, addEventListener: (t: string, f: (e: unknown) => void) => { on[t] = f; } }, {}, async () => undefined, setTimeout);
  let answered = false;
  on.fetch!({ request: { method: 'GET', url: 'https://x.test/app/build-info.txt', mode: 'cors' }, respondWith: () => { answered = true; }, waitUntil() {} });
  assert.equal(answered, false);
});



test('a newer build is told once (pill + note) and nothing else happens: no reload, no fade', async () => {
  useUpdate.setState({ commit: null });
  const w = world(); const u = createUpdater(w.env);
  await u.check();
  assert.equal(u.pending, true); assert.equal(useUpdate.getState().commit, 'bbbbbbbb'); assert.deepEqual(w.log, ['offer']);
  await u.check(); u.found('cccccccc'); assert.deepEqual(w.log, ['offer']);
});

test('the build check waits while a talk runs or the tab is behind (audit 10 Dec, 1.3.3)', () => {
  assert.equal(mayAsk(false, false), true);
  assert.equal(mayAsk(false, true), false, 'in a talk');
  assert.equal(mayAsk(true, false), false, 'behind');
});
