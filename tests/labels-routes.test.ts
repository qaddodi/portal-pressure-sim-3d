// Every collateral route and surgical shunt the Anatomy draws is named at the All level, by the one table the Circuit's lanes read (4 Dec bug hunt M2: the Anatomy drew 12 routes and named none).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROUTE_STATIONS } from '../src/scene/labels/stations.ts';
import { LANE_CAPTIONS } from '../src/scene/circuit/data.copied.ts';
import { MAPPED } from '../src/scene/vessels/network.ts';
import { LabelController, NO_STATE, type LabelDeps } from '../src/scene/labels/controller.ts';
import { NO_EXTRAS } from '../src/scene/labels/readings.ts';

test('every drawn collateral route and shunt has its Circuit name (stents and the two variceal stations aside)', () => {
  const own = new Set(['C1a', 'C2', 'TIPS', 'DIPS']);
  const routes = MAPPED.filter((v) => (v.kind === 'collateral' || v.kind === 'shunt') && !own.has(v.id) && v.id in LANE_CAPTIONS);
  assert.ok(routes.length >= 12, `${routes.length}`);
  for (const v of routes) {
    const s = ROUTE_STATIONS.find((x) => x.vessel === v.id);
    assert.ok(s, v.id);
    assert.equal(s!.name, LANE_CAPTIONS[v.id]);
  }
});

const ctlAt = (level: 'key' | 'all') => {
  const deps = {
    now: () => 0, project: () => ({ x: 100, y: 100 }), cameraMoving: () => false, free: () => ({ x0: 0, y0: 0, x1: 800, y1: 600 }), view: () => ({ x0: 0, y0: 0, x1: 800, y1: 600 }),
    vp: () => ({ w: 1440, h: 900, safe: { top: 0, right: 0, bottom: 0, left: 0 } }), reversed: () => false, words: () => null, blockers: () => [], measure: (t: string, size: number) => t.length * size * 0.56,
    pressure: () => 5, reading: () => null, cathere: () => 0, drawn: () => true, level: () => level, extras: () => NO_EXTRAS,
  } as unknown as LabelDeps;
  const c = new LabelController(deps);
  c.setState({ ...NO_STATE, presenting: false, organNames: false });
  return c;
};

test('the All level lists every drawn route by name; the Key level none', () => {
  const all = new Set(ctlAt('all').active().map((m) => m.id)), key = new Set(ctlAt('key').active().map((m) => m.id));
  for (const s of ROUTE_STATIONS) { assert.ok(all.has(s.id), s.id); assert.ok(!key.has(s.id), s.id); }
});
