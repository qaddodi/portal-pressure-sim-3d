// new-feature: docs/ci-gate.md (the Gate workflow's wiring; lands with gate.yml)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseWorkflow, type Yaml } from './workflow-yaml.ts';

type Obj = { [k: string]: Yaml };
const obj = (y: Yaml | undefined): Obj => { assert.ok(y !== undefined && typeof y === 'object' && !Array.isArray(y)); return y; };
const wf = (f: string) => parseWorkflow(readFileSync(`.github/workflows/${f}`, 'utf8'));

test('the Gate workflow runs on integration pushes, writes a status, and runs the gate script on a runner with the whole history', () => {
  const g = wf('gate.yml');
  const on = obj(g.on);
  assert.deepEqual(obj(on.push).branches, ['claude/project-thread-ge1swr']);
  assert.ok('workflow_dispatch' in on, 'it can be run by hand, which is how a PARTIAL run is completed');
  assert.equal(obj(g.permissions).statuses, 'write');
  const steps = obj(obj(g.jobs).gate).steps as Yaml[];
  const checkout = steps.map(obj).find((s) => String(s.uses).startsWith('actions/checkout@'))!;
  assert.equal(obj(checkout.with)['fetch-depth'], '0');
  assert.ok(steps.map(obj).some((s) => String(s.run).endsWith('ci-gate.mjs')), 'the one gate script');
  for (const s of steps.map(obj)) assert.ok(!/--no-verify|continue-on-error: true.*gate/.test(String(s.run ?? '')), 'nothing skips the gate');
});

test('main\'s build can read the gate status, and a finished bake runs the gate again so PARTIAL does not stay amber', () => {
  assert.equal(obj(wf('pages.yml').permissions).statuses, 'read');
  const bake = wf('bake.yml');
  const merge = (obj(obj(bake.jobs).merge).steps as Yaml[]).map(obj);
  assert.ok(merge.some((s) => String(s.run ?? '').includes('workflows/gate.yml/dispatches')), 'the merge job starts the gate');
});
