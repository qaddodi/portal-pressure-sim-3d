// The pre-push gate's pure parts (scripts/gate-lib.mjs, scripts/bake-cache.mjs): the base it judges against, the quarantine file, the chart-data split, the progress line, the record's age, the new-failures diff.
// And the repository's own tests/quarantine.json: it must be valid, so a bad entry stops the gate for everyone at once rather than being read differently by each push.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FIXED_SECONDS, INTEGRATION, QUARANTINE_MAX_DAYS, SLOW_LEFT_SECONDS, fitBudget, foldTimings, newFailures, progressLine, readQuarantine, recordAge, resolveBase, splitByCharts } from '../scripts/gate-lib.mjs';
import { cacheDir, wanted } from '../scripts/bake-cache.mjs';
import { affectedBy, buildGraph } from '../scripts/import-graph.mjs';

const entry = (over: Record<string, unknown> = {}) => ({ owner: 'Fix red app tests', why: 'the wording edits of 12 Dec trip the repeats check', since: '2026-12-13', expires: '2026-12-20', ...over });
const q = (file: string, e: unknown, today = '2026-12-14') => readQuarantine({ [file]: e }, today, () => true);

test('the base is the integration branch; it is fetched when missing, and never replaced by main', () => {
  assert.deepEqual(resolveBase({ rev: (r: string) => r === `origin/${INTEGRATION}`, fetch: () => assert.fail('no fetch needed') }), { base: `origin/${INTEGRATION}`, problem: null });
  let fetched = 0, have = false;
  const got = resolveBase({ rev: (r: string) => (r === `origin/${INTEGRATION}` ? have : r === 'origin/main'), fetch: () => { fetched++; have = true; return true; } });
  assert.equal(got.base, `origin/${INTEGRATION}`); assert.equal(fetched, 1);
  const none = resolveBase({ rev: (r: string) => r === 'origin/main', fetch: () => false });
  assert.equal(none.base, null, 'origin/main exists but is not a base: it holds only a README');
  assert.match(none.problem!, /git fetch origin claude\/project-thread-ge1swr/);
  assert.match(none.problem!, /never falls back to origin\/main/);
});

test('--base names a ref, and a ref git does not have is a problem, not a silent switch to the default', () => {
  assert.equal(resolveBase({ want: 'abc', rev: (r: string) => r === 'abc', fetch: () => false }).base, 'abc');
  const bad = resolveBase({ want: 'nope', rev: () => false, fetch: () => assert.fail('must not fetch') as never });
  assert.equal(bad.base, null); assert.match(bad.problem!, /nope/);
});

test('a quarantine entry needs an owner, a reason, two days, and at most 14 days; an expired one is an ordinary test again', () => {
  assert.equal(q('tests/x.test.ts', entry()).active.size, 1);
  assert.deepEqual(q('tests/x.test.ts', entry(), '2026-12-21').expired, ['tests/x.test.ts']);
  assert.equal(q('tests/x.test.ts', entry({ expires: '2026-12-20' }), '2026-12-20').active.size, 1, 'the day it expires still counts');
  for (const [what, over] of [['owner', { owner: '' }], ['reason', { why: 'red' }], ['since', { since: 'soon' }], ['expires', { expires: undefined }], ['order', { expires: '2026-12-13' }], ['length', { expires: '2027-01-30' }], ['future since', { since: '2026-12-30', expires: '2027-01-02' }]] as const) {
    assert.equal(q('tests/x.test.ts', entry(over)).problems.length, 1, `${what}`);
  }
  assert.match(q('tests/x.test.ts', entry({ expires: '2027-01-30' })).problems[0], new RegExp(`at most ${QUARANTINE_MAX_DAYS}`));
  assert.equal(q('src/x.ts', entry()).problems.length, 1, 'only test files');
  assert.equal(readQuarantine({ 'tests/gone.test.ts': entry() }, '2026-12-14', () => false).problems.length, 1, 'a file that is gone is a problem: delete the entry');
  assert.equal(readQuarantine({ _note: 'x' }, '2026-12-14', () => true).problems.length, 0);
});

test('the repository\'s own tests/quarantine.json is valid, and every entry still names a test file', () => {
  const file = new URL('./quarantine.json', import.meta.url);
  assert.ok(existsSync(file), 'tests/quarantine.json exists (the gate and AGENTS.md name it)');
  const r = readQuarantine(JSON.parse(readFileSync(file, 'utf8')), new Date().toISOString().slice(0, 10), (f: string) => existsSync(new URL(`../${f}`, import.meta.url)));
  assert.deepEqual(r.problems, []);
});

test('tests that read the baked chart data are found through the import graph, and split from the rest', () => {
  const files = ['tests/baked-decks.ts', 'tests/helper.ts', 'tests/a.test.ts', 'tests/b.test.ts', 'tests/c.test.ts'];
  const text: Record<string, string> = { 'tests/helper.ts': "import { ensureChartsBaked } from './baked-decks.ts';", 'tests/a.test.ts': "import './helper.ts';", 'tests/b.test.ts': "import './baked-decks.ts';", 'tests/c.test.ts': "import './other.ts';" };
  const needs = new Set([...affectedBy(buildGraph(files, (f: string) => text[f] ?? ''), ['tests/baked-decks.ts']).keys()].filter((f: string) => f.endsWith('.test.ts')).map((f: string) => f.replace(/^tests\//, '')));
  assert.deepEqual([...needs].sort(), ['a.test.ts', 'b.test.ts']);
  assert.deepEqual(splitByCharts(['a.test.ts', 'c.test.ts'], needs), { plain: ['c.test.ts'], charts: ['a.test.ts'] });
});

test('the progress line says how far, how long, what runs, and what failed', () => {
  assert.equal(progressLine({ done: 7, total: 120, running: ['a.test.ts', 'b.test.ts'], seconds: 31.4, failed: 0 }), 'pre-push:   7/120 tests done after 31 s; running: a.test.ts, b.test.ts');
  assert.match(progressLine({ done: 1, total: 9, running: ['a', 'b', 'c', 'd', 'e'], seconds: 5, failed: 2 }), /2 FAILED; running: a, b, c, \+2$/);
});

test('an old or missing nightly record is an alarm; a fresh one is only a line', () => {
  const now = Date.parse('2026-12-13T12:00:00Z');
  assert.equal(recordAge([], now).alarm, true);
  assert.equal(recordAge([{ date: '2026-12-09T10:51:17.004Z', result: 'red', failing: 26, commit: '81e7106e' }], now).alarm, true);
  const mixed = recordAge([{ date: '2026-12-13T02:00:00.000Z', result: 'green', failing: 0, commit: 'new' }, { date: '2026-11-29T10:00:00.000Z', result: 'red', failing: 13, commit: 'old' }], now);
  assert.equal(mixed.alarm, false, 'the newest row counts, whichever end of the file it is at (the record keeps newest first)');
  const fresh = recordAge([{ date: '2026-12-13T02:00:00.000Z', result: 'green', failing: 0, commit: 'abc' }], now);
  assert.equal(fresh.alarm, false); assert.match(fresh.text, /0\.4 days old/);
  assert.match(recordAge([{ date: '2026-12-09T10:51:17.004Z', result: 'red', failing: 26, commit: '81e7106e' }], now).text, /ALARM.*4\.0 days/);
});

test('new failures: only what was not red before and is not quarantined; fixed and still-red are counted apart', () => {
  const f = (file: string, name: string) => ({ file, name });
  const before = [f('tests/a.test.ts', 'one'), f('tests/b.test.ts', 'two')];
  const now = [f('tests/a.test.ts', 'one'), f('tests/c.test.ts', 'three'), f('tests/q.test.ts', 'four')];
  const d = newFailures(now, before, new Set(['tests/q.test.ts']));
  assert.deepEqual(d.added, [f('tests/c.test.ts', 'three')]);
  assert.deepEqual(d.fixed, [f('tests/b.test.ts', 'two')]);
  assert.deepEqual(d.still, [f('tests/a.test.ts', 'one'), f('tests/q.test.ts', 'four')]);
});

test('the shared chart cache holds only this engine\'s files, and a cache folder is named by the variable or the project folder', () => {
  assert.deepEqual(wanted(['charts-k1-a.json', 'charts-k2-a.json', 'notes-n1-a.json', 'charts-k1-a.json.part', 'README'], ['charts-k1-', 'notes-n1-']), ['charts-k1-a.json', 'notes-n1-a.json']);
  assert.equal(cacheDir({ PPS_BAKE_CACHE: '/x/y' }, () => false), '/x/y/');
  assert.equal(cacheDir({}, () => false), null);
  assert.equal(cacheDir({}, (p: unknown) => p === '/mnt/project-files/'), '/mnt/project-files/bake-cache/');
});

test('an empty cache restores nothing and a missing one is no cache', async () => {
  const { restore } = await import('../scripts/bake-cache.mjs');
  assert.equal(await restore(mkdtempSync(join(tmpdir(), 'bake-cache-'))), 0);
  assert.equal(await restore(null), 0);
});

test('the budget keeps what the change touched, then what names it, then the fast tree-wide tests, and names every file it leaves out', () => {
  const sec: Record<string, number> = { 'mine.test.ts': 80, 'near.test.ts': 10, 'wide1.test.ts': 10, 'wide2.test.ts': 10, 'slow.test.ts': SLOW_LEFT_SECONDS + 1, 'deep.test.ts': 10 };
  const priority = new Map([['mine.test.ts', 0], ['near.test.ts', 1], ['wide1.test.ts', 2], ['wide2.test.ts', 2], ['slow.test.ts', 2], ['deep.test.ts', 4]]);
  const cores = 4, capacity = (200 - FIXED_SECONDS) * (cores - 1) * 0.8;
  assert.equal(capacity, 336);
  const r = fitBudget(priority, (f: string) => sec[f] ?? 5, { cores, budget: 200 });
  assert.deepEqual(r.run, ['mine.test.ts', 'near.test.ts', 'wide1.test.ts', 'wide2.test.ts', 'deep.test.ts']);
  assert.deepEqual(r.left, [{ file: 'slow.test.ts', why: 'slow', seconds: SLOW_LEFT_SECONDS + 1 }]);
  const tight = fitBudget(priority, (f: string) => sec[f] ?? 5, { cores: 2, budget: 100 });
  assert.deepEqual(tight.run.slice(0, 2), ['mine.test.ts', 'near.test.ts'], 'the touched test file and the tests that name a changed file run whatever they cost');
  assert.ok(tight.left.some((l: { why: string }) => l.why === 'budget'), 'what does not fit is named as past the budget');
  assert.equal(fitBudget(priority, (f: string) => sec[f] ?? 5, { cores, budget: 200, deep: true }).left.length, 0, '--deep runs everything');
});

test('remembered timings move halfway to the new seconds, so one loaded run does not decide', () => {
  assert.deepEqual(foldTimings({ 'a.test.ts': 10 }, { 'a.test.ts': 20, 'b.test.ts': 3.04 }), { 'a.test.ts': 15, 'b.test.ts': 3 });
});
