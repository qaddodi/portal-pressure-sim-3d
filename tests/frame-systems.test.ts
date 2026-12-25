import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runSystems, stronger, changing, motionOf, type FrameSystem } from '../src/scene/frame-systems.ts';

// R6: the scene's frame is a list of systems. The runner runs ALL of them, in order, and times each by its id.
test('runSystems runs every system even when an earlier one is moving, keeps the strongest answer and times each by id', () => {
  const ran: string[] = []; let t = 0;
  const no = (): boolean => false;
  const sys: FrameSystem<{ n: number }>[] = [
    { id: 'a', sparesOrgans: no, step: () => { ran.push('a'); t += 5; return 'change'; } },
    { id: 'b', sparesOrgans: no, step: () => { ran.push('b'); t += 2; return 'rest'; } },
    { id: 'c', sparesOrgans: no, step: (c) => { ran.push('c'); c.n++; t += 1; return 'loop'; } },
  ];
  const totals: Record<string, number> = {}, ctx = { n: 0 }, movers: string[] = [];
  assert.equal(runSystems(sys, ctx, totals, () => t, movers), 'change');
  assert.deepEqual(ran, ['a', 'b', 'c']); assert.equal(ctx.n, 1);
  assert.deepEqual(movers, ['a', 'c'], 'a system at rest is no mover');
  assert.deepEqual(totals, { a: 5, b: 2, c: 1 });
  runSystems(sys, ctx, totals, () => t);
  assert.deepEqual(totals, { a: 10, b: 4, c: 2 });
  assert.equal(runSystems([{ id: 'x', sparesOrgans: no, step: () => 'rest' }], ctx, {}, () => 0), 'rest');
});

test('a system says how it moves: a loop never outranks a change, the finer loop sets the pace of the loops, and no boolean is an answer', () => {
  const order = ['rest', 'loop', 'fast-loop', 'change'] as const;
  for (const [i, a] of order.entries()) for (const [j, b] of order.entries()) assert.equal(stronger(a, b), order[Math.max(i, j)]);
  assert.equal(changing(true), 'change'); assert.equal(changing(false), 'rest');
  assert.equal(motionOf(true, true, 'loop'), 'loop'); assert.equal(motionOf(true, false, 'loop'), 'change'); assert.equal(motionOf(false, true, 'loop'), 'rest');
  // @ts-expect-error (a step that answers `true` would ask for the display's rate without saying so: it does not compile)
  const bad: FrameSystem<null> = { id: 'bad', sparesOrgans: () => false, step: () => true };
  assert.ok(bad);
});

test('importing scene/api.ts builds no scene; the first use of `cel` or `scene()` builds exactly one', async () => {
  const api = await import('../src/scene/api.ts');
  assert.equal(api.sceneBuilt(), false, 'nothing is constructed at import');
  const a = api.scene();
  assert.equal(api.sceneBuilt(), true);
  assert.equal(api.scene(), a, 'one scene');
  assert.equal(api.cel.rig, a.rig, 'the handle reads the same scene');
  assert.equal(typeof api.cel.update, 'function');
  a.dispose();
});

test('the frame order is pinned: the ids of the scene\'s systems, in the order they run', async () => {
  const { CelScene } = await import('../src/scene/scene.ts');
  const s = new CelScene();
  assert.deepEqual([...s.systemIds], ['camera', 'circuit', 'highlight', 'flow', 'lens', 'presence', 'shapes', 'skins', 'micro', 'procedures', 'disease', 'probes']);
  s.update(0); s.update(16);
  for (const id of s.systemIds) assert.ok(id in s.systemMs, `${id} is timed in systemMs`);
  s.dispose();
});
