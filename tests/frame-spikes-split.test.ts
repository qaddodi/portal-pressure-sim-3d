// iPhone ?perf at 058a1e1d, Sinusoid view: an 87 ms label step (the placement's setup ran whole before its first yield) and 61 to 96 ms pauses in the camera phase (about 1 MB of garbage a frame:
// the Kupffer cell's arms were built again, in new arrays, every frame). These pin the roots: the setup is steps, and a builder made again writes over its own arrays and builds the same mesh.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { MeshBuilder, ellipsoid, tube } from '../src/scene/micro3d/cel3d.ts';
import { vesselLines, vesselLinesSteps } from '../src/scene/labels/vessel-lines.ts';
import { solveSteps } from '../src/scene/labels/solver.ts';

test('a builder made again builds exactly what a new one builds, even when the shape got smaller or larger', () => {
  const path = (k: number): [number, number, number][] => { const p: [number, number, number][] = []; for (let i = 0; i <= k; i++) p.push([i, Math.sin(i + k), 0.1 * i]); return p; };
  const make = (b: MeshBuilder, k: number): void => { ellipsoid(b, 1, 2, 3, 3, 2, 1, 0.2, undefined, 12, 6, true); tube(b, path(k), (i) => 0.5 - 0.02 * i, undefined, 8, true); ellipsoid(b, 0, 0, 0, 1, 1, 1, 0, [0.1, 0.2, 0.3], 8, 4); };
  const again = new MeshBuilder();
  for (const k of [8, 8, 5, 9, 9, 3]) {
    const fresh = new MeshBuilder(); make(fresh, k);
    make(again.reset(), k);
    const a = fresh.build(), b = again.build();
    for (const name of ['position', 'normal', 'color']) assert.deepEqual([...(b.getAttribute(name)?.array ?? [])], [...(a.getAttribute(name)?.array ?? [])], `${name} at ${k}`);
    assert.deepEqual([...b.getIndex()!.array], [...a.getIndex()!.array], `index at ${k}`);
    assert.equal(again.count, fresh.count);
  }
});

test('a builder made again does not grow new arrays: the same ones are written over', () => {
  const b = new MeshBuilder(), path: [number, number, number][] = [[0, 0, 0], [1, 0, 0], [2, 1, 0]];
  const run = (): void => { b.reset(); ellipsoid(b, 0, 0, 0, 1, 1, 1, 0, undefined, 10, 6); tube(b, path, () => 0.2, undefined, 8, true); b.build(); };
  run(); const [p, n, i] = [b.p, b.n, b.idx]; const len = [p.length, n.length, i.length];
  for (let k = 0; k < 5; k++) run();
  assert.ok(b.p === p && b.n === n && b.idx === i);
  assert.deepEqual([b.p.length, b.n.length, b.idx.length], len);
});

test('the placement\'s setup is steps: the vessel lines one per course, the grid in a step of its own', () => {
  const project = (p: Vector3): { x: number; y: number } => ({ x: 300 + p.x * 200, y: 300 + p.y * 200 });
  const job = vesselLinesSteps(project); let steps = 0, r = job.next();
  while (!r.done) { steps++; r = job.next(); }
  assert.ok(steps > 10, `${steps} steps`);
  assert.deepEqual(r.value, vesselLines(project));
  // the solver's first step ends before the grid is made, its second after it: one step never holds the setup and the grid together
  const lines: [number, number, number, number][] = []; for (let i = 0; i < 5000; i++) lines.push([i % 400, (i * 7) % 600, (i % 400) + 5, ((i * 7) % 600) + 3]);
  const s = solveSteps({ items: [], view: { x0: 0, y0: 0, x1: 440, y1: 894 }, blockers: [], lines });
  let n = 0; for (let r2 = s.next(); !r2.done; r2 = s.next()) n++;
  assert.ok(n >= 2, `${n} steps for an empty solve`);
});
