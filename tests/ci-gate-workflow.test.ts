// new-feature: docs/ci-gate.md (the Gate workflow's wiring; lands with gate.yml)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseWorkflow, type Yaml } from './workflow-yaml.ts';
import { CAP_SECONDS } from '../scripts/gate-result.mjs';

type Obj = { [k: string]: Yaml };
const obj = (y: Yaml | undefined): Obj => { assert.ok(y !== undefined && typeof y === 'object' && !Array.isArray(y)); return y; };
const wf = (f: string) => parseWorkflow(readFileSync(`.github/workflows/${f}`, 'utf8'));

test('the Gate workflow runs on integration pushes, writes a status, and runs the gate script on a runner with the whole history', () => {
  const g = wf('gate.yml');
  const on = obj(g.on);
  assert.deepEqual(obj(on.push).branches, ['claude/project-thread-ge1swr']);
  assert.ok('workflow_dispatch' in on, 'it can be run by hand, which is how a PARTIAL run is completed');
  assert.equal(obj(g.permissions).statuses, 'write');
  assert.deepEqual(g.concurrency, { group: 'gate', 'cancel-in-progress': 'false' }, 'a newer push waits: cancelling left no run that finished');
  const steps = obj(obj(g.jobs).gate).steps as Yaml[];
  const checkout = steps.map(obj).find((s) => String(s.uses).startsWith('actions/checkout@'))!;
  assert.equal(obj(checkout.with)['fetch-depth'], '0');
  assert.ok(steps.map(obj).some((s) => String(s.run).endsWith('ci-gate.mjs')), 'the one gate script');
  for (const s of steps.map(obj)) assert.ok(!/--no-verify|continue-on-error: true.*gate/.test(String(s.run ?? '')), 'nothing skips the gate');
  // (the gate ends itself inside its cap and names what was running; the runner's own limit only stops a hung one, so it stands at least ten minutes over the cap)
  assert.ok(Number(obj(obj(g.jobs).gate)['timeout-minutes']) * 60 >= CAP_SECONDS + 600, 'the workflow outlasts the gate\'s cap');
});

test('main\'s build can read the gate status, and a finished bake runs the gate again so PARTIAL does not stay amber', () => {
  assert.equal(obj(wf('pages.yml').permissions).statuses, 'read');
  const bake = wf('bake.yml');
  const merge = (obj(obj(bake.jobs).merge).steps as Yaml[]).map(obj);
  assert.ok(merge.some((s) => String(s.run ?? '').includes('workflows/gate.yml/dispatches')), 'the merge job starts the gate');
});

test('the gate restores the bake caches from the very paths the deploy and the bake save them under (a cache is found by its path), so a finished bake is seen and a run is not PARTIAL for ever', () => {
  const caches = (name: string) => (obj(obj(wf(name).jobs)[name === 'gate.yml' ? 'gate' : 'deploy']).steps as Yaml[]).map(obj)
    .filter((s) => String(s.uses).startsWith('actions/cache/restore@')).map((s) => [String(obj(s.with).key).split('-')[0], String(obj(s.with).path)] as const);
  const first = (l: (readonly [string, string])[]) => new Map(l.filter(([k], i) => l.findIndex(([j]) => j === k) === i));
  const gate = first(caches('gate.yml')), deploy = first(caches('pages.yml'));
  for (const kind of ['enginebakes', 'bakes', 'modules']) assert.equal(gate.get(kind), deploy.get(kind), `${kind}: the gate and the deploy name one path`);
});
