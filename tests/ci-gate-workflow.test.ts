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
  assert.equal(obj(obj(obj(g.jobs).verdict).permissions).statuses, 'write');
  // (the runners that execute the tests can write nothing)
  assert.deepEqual(obj(obj(obj(g.jobs).gate).permissions), { contents: 'read' });
  assert.deepEqual(obj(g.permissions), { contents: 'read' });
  assert.deepEqual(g.concurrency, { group: 'gate-${{ github.ref_name }}', 'cancel-in-progress': 'false' }, 'a newer push waits: cancelling left no run that finished');
  const runs = (job: string) => (obj(obj(g.jobs)[job]).steps as Yaml[]).map(obj).map((s) => String(s.run ?? ''));
  const steps = obj(obj(g.jobs).gate).steps as Yaml[];
  const checkout = steps.map(obj).find((s) => String(s.uses).startsWith('actions/checkout@'))!;
  assert.equal(obj(checkout.with)['fetch-depth'], '0');
  assert.equal(obj(checkout.with).ref, '${{ needs.plan.outputs.head }}', 'every runner checks out the planned commit, not the moving branch');
  // (a runner the matrix has and the verdict does not read would be a share that could fail unseen)
  const gate = obj(obj(g.jobs).gate), shards = (obj(obj(gate.strategy).matrix).shard as Yaml[]).map(String);
  assert.deepEqual(shards, shards.map((_, i) => String(i + 1)));
  assert.deepEqual(Object.keys(obj(gate.outputs)), shards.map((i) => `r${i}`));
  assert.ok(runs('gate').some((r) => r.includes(`/${shards.length} `)), 'the split is into as many shares as there are runners');
  const read = (obj(obj(g.jobs).verdict).steps as Yaml[]).map(obj).find((s) => String(s.run ?? '').endsWith(`ci-gate.mjs verdict ${shards.length}`))!;
  assert.deepEqual(Object.keys(obj(read.env)).filter((k) => k.startsWith('GATE_R')), shards.map((i) => `GATE_R${i}`));
  assert.equal(obj(obj(g.jobs).verdict).if, '${{ !cancelled() }}', 'a failed share still gets a verdict');
  assert.ok(runs('plan').some((r) => r.endsWith('ci-gate.mjs plan')), 'one commit and base for every runner');
  assert.ok(runs('gate').some((r) => r.includes('ci-gate.mjs shard ')), 'the one gate script, a share on each runner');
  for (const s of steps.map(obj)) assert.ok(!/--no-verify|continue-on-error: true.*gate/.test(String(s.run ?? '')), 'nothing skips the gate');
  // (the gate ends itself inside its cap and names what was running; the runner's own limit only stops a hung one, so it stands at least ten minutes over the cap)
  assert.ok(Number(obj(obj(g.jobs).gate)['timeout-minutes']) * 60 >= CAP_SECONDS + 600, 'the workflow outlasts the gate\'s cap');
  // (the browser job runs both engines on the planned commit, and the verdict reads its result: a job that could fail unseen is no check)
  const browser = obj(obj(g.jobs).browser), walk = (browser.steps as Yaml[]).map(obj);
  assert.deepEqual(obj(obj(browser.strategy).matrix).browser, ['chromium', 'webkit']);
  assert.ok(walk.some((s) => String(s.run ?? '').includes('browser-check.mjs --browser ${{ matrix.browser }}')));
  assert.equal(obj(walk.find((s) => String(s.uses).startsWith('actions/checkout@'))!.with).ref, '${{ needs.plan.outputs.head }}');
  assert.ok((obj(obj(g.jobs).verdict).needs as Yaml[]).includes('browser'));
  assert.equal(obj(read.env).GATE_BROWSER, '${{ needs.browser.result }}');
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
