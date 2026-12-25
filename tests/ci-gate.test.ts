// new-feature: docs/ci-gate.md (the server-side quality gate, owner audit 20 Dec H1)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { parseWorkflow, type Yaml } from './workflow-yaml.ts';
import { ancestorsOf, bakeState, gateBase, gateResult, isComplete, knownRedLine, mergeShards, notRunLines, partialBanner, quarantineFiles, reconcileRecord, statusFor, summaryMarkdown, withBrowser, withRecord } from '../scripts/gate-result.mjs';
import { alwaysOnServer, chartRoots, parseShard, planId, serverFor, shardFiles } from '../scripts/gate-shard.mjs';

const ok = (o: object = {}) => gateResult({ ok: true, ran: 120, seconds: 200, checks: { typecheck: true, lint: true }, ...o });

test('a complete run is green, a failed one red, and a PARTIAL one amber (pending) so it never reads as green', () => {
  assert.equal(statusFor(ok()).state, 'success');
  assert.match(statusFor(ok()).description, /^complete: 120 test file/);
  const partial = ok({ notRun: { charts: ['tests/a.test.ts', 'tests/b.test.ts'] }, staleDecks: 40 });
  assert.equal(partial.partial, true);
  assert.equal(statusFor(partial).state, 'pending');
  assert.match(statusFor(partial).description, /^PARTIAL: 2 chart-data test file/);
  const bad = gateResult({ ok: false, failed: ['x.test.ts'], checks: { typecheck: true, lint: false } });
  assert.equal(statusFor(bad).state, 'failure');
  assert.match(statusFor(bad).description, /lint, x\.test\.ts/);
  assert.ok(statusFor(ok({ failed: Array.from({ length: 80 }, (_, i) => `t${i}`), ok: false })).description.length <= 140, 'GitHub keeps 140 characters');
});

test('only a complete green status counts for main: amber, red and a bare success do not', () => {
  assert.equal(isComplete(statusFor(ok())), true);
  assert.equal(isComplete(statusFor(ok({ notRun: { charts: ['a'] } }))), false);
  assert.equal(isComplete({ state: 'success', description: 'PARTIAL: ...' }), false);
  assert.equal(isComplete({ state: 'failure', description: 'complete' }), false);
  assert.equal(isComplete(null), false);
});

test('what a run left out is named, with the PARTIAL verdict first in the summary', () => {
  const r = ok({ notRun: { charts: ['tests/c.test.ts'], deep: ['tests/d.test.ts'], budget: [] }, staleDecks: 3 });
  assert.equal(notRunLines(r).length, 2);
  const md = summaryMarkdown(r, null);
  assert.match(md, /^## Gate PARTIAL/);
  assert.match(md, /read the baked chart data, which is stale: tests\/c\.test\.ts/);
  assert.match(summaryMarkdown(ok(), null), /^## Gate complete/);
});

test('a PARTIAL run ends with a banner that says so; a complete run has none', () => {
  assert.equal(partialBanner(ok()), '');
  const b = partialBanner(ok({ notRun: { charts: ['tests/a.test.ts'] }, staleDecks: 43 }));
  assert.match(b, /PARTIAL, NOT FULLY CHECKED: 1 chart-data test file\(s\).*43 deck\(s\)/);
  assert.match(b, /--strict/);
});

test('the record of the last full run and the quarantine are one list: owned, re-run green, or unaccounted', () => {
  const record = { commit: '4ef0caed', failures: [{ file: 'tests/a.test.ts' }, { file: 'tests/b.test.ts' }, { file: 'tests/c.test.ts' }], rechecked: { at: 'ddd2dda', results: { 'tests/b.test.ts': 'pass', 'tests/d.test.ts': 'fail' } } };
  const r = reconcileRecord(record, new Set(['tests/a.test.ts']));
  assert.deepEqual(r.quarantined, ['tests/a.test.ts']);
  assert.deepEqual(r.fixed, ['tests/b.test.ts']);
  assert.deepEqual(r.unaccounted, ['tests/c.test.ts', 'tests/d.test.ts'], 'a red the record never named, found by a re-run, is not excused by the record');
  assert.deepEqual(reconcileRecord(null, new Set()).unaccounted, []);
});

test('the push is judged against the newest complete green commit before it, else what it replaced, else its parent', () => {
  const shas = ['c3', 'c2', 'c1'];
  assert.equal(gateBase({ shas, isGreen: (s: string) => s === 'c2' }), 'c2');
  assert.equal(gateBase({ shas, isGreen: () => false, before: 'b0' }), 'b0');
  assert.equal(gateBase({ shas, isGreen: () => false, before: '0000000000000000000000000000000000000000' }), 'c3');
  assert.equal(gateBase({ shas, isGreen: () => false, before: 'gone', has: () => false }), 'c3');
});

test('a quarantine entry can own the suite file a record names, a removed file is accounted for, and the gate says where the red stands', () => {
  const active = new Map([['tests/x.test.ts', { covers: ['tests/x-suite.ts'] }]]);
  const files = quarantineFiles(active);
  assert.deepEqual([...files], ['tests/x.test.ts', 'tests/x-suite.ts']);
  const r = reconcileRecord({ commit: 'abc', failures: [{ file: 'tests/x-suite.ts' }, { file: 'tests/gone.test.ts' }], rechecked: { at: 'def', results: { 'tests/gone.test.ts': 'removed' } } }, files);
  assert.deepEqual(r.unaccounted, []);
  assert.match(knownRedLine(r), /1 red file\(s\) quarantined, 1 re-run green, 0 nobody owns/);
  assert.equal(knownRedLine(reconcileRecord(null, files)), '');
});

const planned = Array.from({ length: 23 }, (_, i) => `t${String(i).padStart(2, '0')}.test.ts`);
const share = (index: number, o: object = {}) => {
  const files = shardFiles(planned, { index, count: 3 }, { seconds: (f: string) => (f === 't07.test.ts' ? 900 : 20), lane: new Set(['t07.test.ts']) });
  const checks = index === 1 ? { typecheck: true, lint: true } : {};
  return { ...ok({ ran: files.length, checks }), shard: { index, count: 3, plan: planId(planned), planned: planned.length, files }, ...o };
};

test('the shards cover the planned list once each, and a long serial file has a runner that takes little else', () => {
  const files = [1, 2, 3].map((i) => share(i).shard.files);
  assert.deepEqual(files.flat().sort(), planned);
  assert.ok(files.find((f) => f.includes('t07.test.ts'))!.length <= 2);
  assert.deepEqual(parseShard('2/4'), { index: 2, count: 4 });
  for (const bad of ['0/4', '5/4', '2', '']) assert.equal(parseShard(bad), null, bad);
});

test('the verdict is complete only when every shard ran its share and the checks: anything that did not report is red', () => {
  const whole = mergeShards([share(1), share(2), share(3)], 3);
  assert.equal(statusFor(whole).state, 'success');
  assert.match(statusFor(whole).description, /^complete: 23 test file/);
  assert.match(statusFor(mergeShards([share(1), null, share(3)], 3)).description, /shard 2 did not finish/);
  assert.match(statusFor(mergeShards([share(1), share(2, { shard: { ...share(2).shard, plan: 'other' } }), share(3)], 3)).description, /planned different/);
  assert.match(statusFor(mergeShards([share(1), share(2, { shard: { ...share(2).shard, files: [] } }), share(3)], 3)).description, /did not cover/);
  assert.match(statusFor(mergeShards([share(1, { checks: {} }), share(2), share(3)], 3)).description, /typecheck or the lint was not run/);
  assert.match(statusFor(mergeShards([share(1), share(2, { ok: false, failed: ['x.test.ts'] }), share(3)], 3)).description, /FAILED: x\.test\.ts/);
  assert.match(statusFor(mergeShards([share(1, { ok: false, checks: { typecheck: true, lint: false } }), share(2), share(3)], 3)).description, /FAILED: lint/);
  const stale = share(3, { partial: true, staleDecks: 4, notRun: { charts: ['c.test.ts'] } });
  assert.equal(statusFor(mergeShards([share(1), share(2), stale], 3)).state, 'pending');
});

test('every server run has the printed notes chart and name tests', () => {
  for (const t of ['notes-chart-labels.test.ts', 'notes-chart-names.test.ts', 'notes-names-safari.test.ts']) assert.ok(alwaysOnServer(t), t);
  assert.equal(alwaysOnServer('notes-words.test.ts'), false);
});

test('a runner with stale charts also holds the tests that read every talk\'s chain results', () => {
  assert.deepEqual(chartRoots(null), ['tests/baked-decks.ts']);
  assert.deepEqual(chartRoots({ index: 2, count: 8 }), ['tests/baked-decks.ts', 'tests/chain-results.ts']);
  for (const f of chartRoots({ index: 1, count: 8 })) assert.ok(readFileSync(f, 'utf8'), f);
});

test('the green commit a run is judged against is found through a merge, not only down the first parents', (t) => {
  const dir = mkdtempSync(`${tmpdir()}/gate-base-`);
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const git = (...a: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...a], { cwd: dir, encoding: 'utf8' }).trim();
  const commit = (m: string) => { git('commit', '-q', '--allow-empty', '-m', m); return git('rev-parse', 'HEAD'); };
  git('init', '-q', '-b', 'preview');
  const start = commit('start');
  git('checkout', '-q', '-b', 'merger');
  commit('a change on the merge thread');
  git('checkout', '-q', 'preview');
  const green = commit('the green tip of the preview');
  git('checkout', '-q', 'merger');
  git('merge', '-q', '--no-ff', '-m', 'take the preview in', 'preview');
  const shas = ancestorsOf(git, commit('the next batch'));
  assert.equal(gateBase({ shas, isGreen: (s: string) => s === green || s === start }), green);
});

test('the gate waits for a chart bake that is queued or running, and no longer for one that ended or never started', () => {
  assert.equal(bakeState([]), 'none');
  assert.equal(bakeState(undefined), 'none');
  assert.equal(bakeState([{ status: 'queued' }]), 'busy');
  assert.equal(bakeState([{ status: 'completed' }, { status: 'in_progress' }]), 'busy');
  assert.equal(bakeState([{ status: 'completed' }]), 'done');
});

test('a stopwatch warning is carried from a runner to the verdict and its summary, and does not turn a run red', () => {
  const share = (index: number, extra: object) => ({ ...ok(extra), shard: { index, count: 2, plan: 'p', planned: 2, files: [`f${index}`] } });
  const whole = mergeShards([share(1, { stopwatch: ['slow.test.ts: 21 ms of 15'] }), share(2, {})], 2);
  assert.deepEqual(whole.stopwatch, ['slow.test.ts: 21 ms of 15']);
  assert.equal(statusFor(whole).state, 'success');
  assert.match(summaryMarkdown(whole), /Stopwatch warnings[^]*slow\.test\.ts: 21 ms of 15/);
});

test('a server run has the printed notes layout when the change touches the words or the page maker, and not otherwise', () => {
  assert.ok(serverFor('notes-journal-letter.test.ts', ['src/decks/varices.ts']));
  assert.ok(serverFor('notes-journal-letter.test.ts', ['src/ui/deck/notes/page.ts']));
  assert.equal(serverFor('notes-journal-letter.test.ts', ['src/scene/organs/liver.ts']), false);
  assert.equal(serverFor('other.test.ts', ['src/decks/varices.ts']), false);
});

test('files a late run never started make it PARTIAL, not a green base for the next push', () => {
  const r = ok({ notRun: { late: ['tests/z.test.ts'] } });
  assert.equal(r.partial, true);
  assert.equal(statusFor(r).state, 'pending');
  assert.match(statusFor(r).description, /^PARTIAL: 1 test file\(s\) not started in time/);
  assert.equal(isComplete(statusFor(r)), false);
  assert.match(partialBanner(r), /Run the gate again/);
});

test('red in the last full run that nobody owns fails the gate; quarantined or re-run green does not', () => {
  const record = { failures: [{ file: 'tests/a.test.ts' }] };
  assert.equal(statusFor(withRecord(ok(), reconcileRecord(record, new Set()))).state, 'failure');
  assert.equal(statusFor(withRecord(ok(), reconcileRecord(record, new Set(['tests/a.test.ts'])))).state, 'success');
  assert.equal(statusFor(withRecord(ok(), null)).state, 'success');
});

test('the browser jobs must have succeeded: a failure, a cancel or no report at all is red', () => {
  assert.equal(statusFor(withBrowser(ok(), 'success')).state, 'success');
  for (const state of ['failure', 'cancelled', 'skipped', '']) assert.equal(statusFor(withBrowser(ok(), state)).state, 'failure', state || 'no report');
});
