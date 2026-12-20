// new-feature: docs/ci-gate.md (the server-side quality gate, owner audit 20 Dec H1)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseWorkflow, type Yaml } from './workflow-yaml.ts';
import { gateBase, gateResult, isComplete, knownRedLine, notRunLines, partialBanner, quarantineFiles, reconcileRecord, statusFor, summaryMarkdown } from '../scripts/gate-result.mjs';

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
  assert.match(b, /PARTIAL, NOT FULLY CHECKED: 1 test file\(s\).*43 deck\(s\)/);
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
