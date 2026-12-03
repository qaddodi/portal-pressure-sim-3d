// A catheter's route is laid off the page (procedures/route-client.ts, route-worker.ts). Root cause, iPhone ?perf at 7ea7faee (3 Dec): the Carvedilol talk's first HVPG close-up laid the
// route on the page's thread inside the slide step (46 ms of it in node; the rounded corners alone are 16 to 660 ms a route in node, BATO and the PPG needle the longest).
// The page takes the worker's rounding only when it was laid from the same inputs, and then lays exactly the route it would have laid itself.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { ROUTE_KINDS } from '../src/scene/procedures/route.ts';
import { setSmoothJoins } from '../src/scene/vessels/join-mode.ts';

type R3 = typeof import('../src/scene/procedures/route3d.ts');
// (two copies of the module, each with its own kept routes: one is the worker, one the page)
const copy = (as: string): Promise<R3> => import(`../src/scene/procedures/route3d.ts?as=${as}`) as Promise<R3>;
const worker = await copy('worker'), page = await copy('page'), plain = await copy('plain');

const samples = (m: R3, kind: string): number[] => {
  const r = m.route3d(kind)!, out: number[] = [];
  for (let i = 0; i <= 60; i++) { const d = (r.route.total * i) / 60, p = r.point(d), c = r.centre(d), t = r.dir(d); out.push(p.x, p.y, p.z, c.x, c.y, c.z, t.x, t.y, t.z, r.lumen(d)); }
  return out;
};

test('every route the worker lays is taken by the page and lays the same route, to the bit; taking it costs a small share of laying it', () => {
  setSmoothJoins(true);
  let laid = 0, taken = 0;
  for (const kind of ROUTE_KINDS) {
    const a0 = performance.now(); assert.ok(worker.route3d(kind), kind); laid += performance.now() - a0;
    const b = worker.bentOf(kind)!; page.takeBent({ ...b, z: b.z.slice(), offX: b.offX.slice(), offY: b.offY.slice() });
  }
  for (const kind of ROUTE_KINDS) {
    const a0 = performance.now(); page.route3d(kind); taken += performance.now() - a0;
    assert.deepEqual(samples(page, kind), samples(plain, kind), `${kind}: the same route`);
  }
  assert.equal(page.bentStats.taken, ROUTE_KINDS.length, 'every route taken'); assert.equal(page.bentStats.laid, 0, 'none rounded on the page');
  console.log(`laid ${laid.toFixed(0)} ms, taken ${taken.toFixed(0)} ms (all ${ROUTE_KINDS.length} routes)`);
  assert.ok(taken < laid / 5, `taking (${taken.toFixed(0)} ms) is a small share of laying (${laid.toFixed(0)} ms)`);
});

test('a rounding laid from other inputs is not taken: the page lays its own', async () => {
  const m = await copy('other'), b = worker.bentOf('hvpg')!;
  m.takeBent({ ...b, digest: 'not-this', z: b.z.slice(), offX: b.offX.slice(), offY: b.offY.slice() });
  m.route3d('hvpg');
  assert.equal(m.bentStats.taken, 0); assert.equal(m.bentStats.laid, 1);
  assert.deepEqual(samples(m, 'hvpg'), samples(plain, 'hvpg'));
});
