// new-feature: docs/ci-gate.md (what main's build reads from the server gate; lands with gate.yml)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { codeTree, isNote, recordProblem } from '../scripts/gate-record.mjs';

test('the code hash ignores notes and tests-status.json and nothing else', () => {
  const tree = (extra: string[]) => ['100644 blob aaa\tsrc/a.ts', '100644 blob bbb\tpackage.json', ...extra].join('\n');
  assert.equal(codeTree(tree([])), codeTree(tree(['100644 blob 111\tdocs/handoff/x.md', '100644 blob 222\ttests-status.json', '100644 blob 333\tHANDOFF.md'])));
  assert.notEqual(codeTree(tree([])), codeTree(tree(['100644 blob 444\ttests/x.test.ts'])));
  assert.equal(isNote('docs/a.md'), true); assert.equal(isNote('src/docs/a.md'), false);
});

test('main ships only with a complete green gate on its code, and an unreadable record is a refusal, never a pass', async () => {
  const green = { state: 'success', description: 'complete: 5 test file(s), typecheck and lint ok' };
  const same = ['h', 'i1', 'i2'];
  assert.equal(await recordProblem({ head: 'h', same, statusOf: async (s: string) => (s === 'i1' ? green : null) }), '', 'an integration commit with the same code carries it');
  assert.match(await recordProblem({ head: 'h', same, statusOf: async () => null }), /never judged HEAD/);
  assert.match(await recordProblem({ head: 'h', same, statusOf: async () => ({ state: 'pending', description: 'PARTIAL: 3 chart-data test file(s) not run' }) }), /no complete green server gate.*PARTIAL/);
  assert.match(await recordProblem({ head: 'h', same, statusOf: async () => ({ state: 'failure', description: 'FAILED: lint' }) }), /no complete green server gate/);
  assert.match(await recordProblem({ head: 'h', same, statusOf: async () => { throw new Error('GitHub answered 502'); } }), /could not be read.*502/);
});
